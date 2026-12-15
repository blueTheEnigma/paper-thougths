import Google from "next-auth/providers/google";

// Public API prefixes allowed for all methods (each handler enforces its own auth/secrets)
const PUBLIC_API_PREFIXES = [
  '/api/auth',
  '/api/cron',
  '/api/whatsapp',
  '/api/orders/payment-verify',
  '/api/newsletter/subscribe',
  '/api/crossing',
  '/api/lookup',
  '/api/anthology',
  '/api/submissions/gallery',
  '/api/patron',
  '/api/analytics/dwell',
  '/api/read',
  '/api/image',
  '/api/unsubscribe',
];

// Public READ-ONLY (GET) API prefixes powering public sanctuary pages (mutations require auth)
const PUBLIC_GET_API_PREFIXES = [
  '/api/gatherings',
  '/api/book-of-the-month',
  '/api/pitches',
  '/api/archetype',
  '/api/members/search',
];

function isPublicApiRequest(pathname, method) {
  if (PUBLIC_API_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return true;
  }
  if (method === "GET") {
    if (PUBLIC_GET_API_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
      return true;
    }
    // Public reading of manuscript comments on /village/gallery and /read/[id]
    if (/^\/api\/submissions\/\d+\/comments\/?$/.test(pathname)) {
      return true;
    }
  }
  // Allow public guest check-in POST on /checkin (handler validates gathering & gate code)
  if (method === "POST" && /^\/api\/gatherings\/\d+\/checkin\/?$/.test(pathname)) {
    return true;
  }
  return false;
}

export default {
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  pages: {
    signIn: "/sign-in",
    error: "/sign-in",
  },
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = request.nextUrl;
      const method = request.method || "GET";

      const isProtectedPage =
        pathname.startsWith("/dashboard") ||
        pathname.startsWith("/round-table") ||
        pathname.startsWith("/admin");

      if (isProtectedPage && !isLoggedIn) {
        return false; // Redirects to /sign-in?callbackUrl=...
      }

      if (pathname.startsWith("/api/") && !isPublicApiRequest(pathname, method) && !isLoggedIn) {
        return Response.json({ success: false, error: "Unauthorized" }, { status: 401 });
      }

      return true;
    },
  },
};
