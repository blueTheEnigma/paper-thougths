import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import authConfig from "./auth.config";
import { Database } from "./lib/db";

const JWT_DB_SYNC_INTERVAL_MS = 60 * 1000; // Refresh user fields from DB at most once per 60s

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET,
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
        },
      },
    }),
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password are required.");
        }

        if (typeof credentials.password !== "string" || credentials.password.length > 128) {
          throw new Error("Invalid credentials.");
        }

        const email = String(credentials.email).trim().toLowerCase();

        const dbUser = await Database.queryOne(
          `SELECT id, email, full_name, lk_id, onboarded, password_hash
           FROM users
           WHERE LOWER(email) = $1`,
          [email]
        );

        if (!dbUser) {
          throw new Error("No user found with this email.");
        }

        if (!dbUser.password_hash) {
          throw new Error("MIGRATION_REQUIRED");
        }

        const isValid = await bcrypt.compare(credentials.password, dbUser.password_hash);
        if (!isValid) {
          throw new Error("Invalid password.");
        }

        return {
          id: dbUser.id.toString(),
          email: dbUser.email,
          name: dbUser.full_name,
          lkid: dbUser.lk_id,
          onboarded: dbUser.onboarded,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    ...authConfig.callbacks,

    async signIn({ user, account }) {
      if (account?.provider === "google") {
        if (!user.email) return false;

        const cleanEmail = user.email.trim().toLowerCase();
        let dbUser = await Database.queryOne(
          `SELECT id, email, full_name, lk_id, onboarded
           FROM users
           WHERE LOWER(email) = $1`,
          [cleanEmail]
        );

        if (!dbUser) {
          dbUser = await Database.transaction(async (client) => {
            const userRes = await client.query(
              `INSERT INTO users (email, full_name, onboarded)
               VALUES ($1, $2, FALSE)
               RETURNING id`,
              [cleanEmail, user.name || "Anonymous"]
            );

            const newUserId = userRes.rows[0].id;
            const year = new Date().getFullYear();
            const lkId = `LK-${year}-${1000 + newUserId}`;

            const updatedRes = await client.query(
              `UPDATE users
               SET lk_id = $1
               WHERE id = $2
               RETURNING id, email, full_name, lk_id, onboarded`,
              [lkId, newUserId]
            );

            return updatedRes.rows[0];
          });
        }

        user.id = dbUser.id.toString();
        user.email = dbUser.email;
        user.name = dbUser.full_name;
        user.lkid = dbUser.lk_id;
        user.onboarded = dbUser.onboarded;
      }
      return true;
    },

    async jwt({ token, user, trigger }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.lkid = user.lkid;
        token.onboarded = user.onboarded;
        token.syncedAt = Date.now();
        return token;
      }

      const shouldRefresh =
        trigger === "update" ||
        !token.syncedAt ||
        Date.now() - token.syncedAt > JWT_DB_SYNC_INTERVAL_MS;

      if (shouldRefresh && token.id) {
        const numericId = parseInt(token.id, 10);
        if (!isNaN(numericId)) {
          try {
            const dbUser = await Database.queryOne(
              `SELECT id, email, full_name, lk_id, onboarded
               FROM users
               WHERE id = $1`,
              [numericId]
            );
            if (dbUser) {
              token.email = dbUser.email;
              token.name = dbUser.full_name;
              token.lkid = dbUser.lk_id;
              token.onboarded = dbUser.onboarded;
              token.syncedAt = Date.now();
            }
          } catch (err) {
            console.error("Error refreshing user data in JWT callback:", err);
          }
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (token) {
        session.user = session.user || {};
        session.user.id = token.id;
        session.user.email = token.email;
        session.user.name = token.name;
        session.user.lkid = token.lkid;
        session.user.onboarded = token.onboarded;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET,
});
