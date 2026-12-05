import Google from "next-auth/providers/google";

export default {
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET,
    })
  ],
  pages: {
    signIn: "/sign-in",
    error: "/sign-in",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;

      const isProtectedRoute = nextUrl.pathname.startsWith('/dashboard') || nextUrl.pathname.startsWith('/round-table');
      const isApiProtectedRoute = nextUrl.pathname.startsWith('/api/') &&
                                  !nextUrl.pathname.startsWith('/api/auth') &&
                                  !nextUrl.pathname.startsWith('/api/cron') &&
                                  !nextUrl.pathname.startsWith('/api/whatsapp') &&
                                  !nextUrl.pathname.startsWith('/api/orders/payment-verify') &&
                                  !nextUrl.pathname.startsWith('/api/newsletter/subscribe') &&
                                  !nextUrl.pathname.startsWith('/api/crossing') &&
                                  !nextUrl.pathname.startsWith('/api/lookup') &&
                                  !nextUrl.pathname.startsWith('/api/anthology') &&
                                  !nextUrl.pathname.startsWith('/api/submissions/gallery') &&
                                  !nextUrl.pathname.startsWith('/api/patron') &&
                                  !nextUrl.pathname.startsWith('/api/analytics/dwell') &&
                                  !nextUrl.pathname.startsWith('/api/read') &&
                                  !nextUrl.pathname.startsWith('/api/image');

      if (isProtectedRoute && !isLoggedIn) {
        return false; // Redirects to sign-in page
      }

      if (isApiProtectedRoute && !isLoggedIn) {
        return Response.json({ success: false, error: "Unauthorized" }, { status: 401 });
      }

      return true;
    }
  }
};
