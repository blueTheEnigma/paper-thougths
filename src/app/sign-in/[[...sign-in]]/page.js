"use client";

import { useState, useEffect, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { FcGoogle } from "react-icons/fc";

function SignInForm() {
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  const callbackUrl = searchParams.get("callbackUrl") || searchParams.get("redirect_url") || "/dashboard";
  const authError = searchParams.get("error");

  useEffect(() => {
    if (authError) {
      if (authError === "CredentialsSignin") {
        setError("Invalid email or password. If you signed up with Google previously, use Continue with Google or Forgot Password.");
      } else if (authError === "OAuthAccountNotLinked") {
        setError("This email is already associated with another login method.");
      } else if (authError === "CallbackRouteError") {
        setError("Authentication failed. Please verify your credentials.");
      } else {
        setError("An error occurred during authentication.");
      }
    }
  }, [authError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password: password,
        redirect: false,
        callbackUrl,
      });

      if (res?.error) {
        if (res.error.includes("MIGRATION_REQUIRED") || res.error.includes("password setup")) {
          setError("SYSTEM UPGRADE: Please set up a new credentials password for your account.");
        } else if (res.error === "CredentialsSignin") {
          setError("Invalid email or password. If you previously used Google or haven't set a password yet, use Continue with Google or click Forgot? below.");
        } else {
          setError(res.error || "Invalid email or password.");
        }
        setLoading(false);
      } else {
        window.location.href = callbackUrl;
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    setGoogleLoading(true);
    signIn("google", { callbackUrl });
  };

  return (
    <main className="min-h-screen bg-cream flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-white border border-ink/10 rounded-2xl p-8 shadow-sm">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="font-playfair text-3xl font-bold text-ink mb-2">Paper Thoughts</h1>
          <p className="font-sans text-sm text-ink/60">Log in to enter the Clubhouse</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg leading-relaxed">
            {error.startsWith("SYSTEM UPGRADE") ? (
              <div>
                <p className="font-semibold mb-2">Password Setup Required</p>
                <p className="mb-3 text-red-700">Set up a credentials password to log in with your email address.</p>
                <Link
                  href={`/auth/reset-password?email=${encodeURIComponent(email)}`}
                  className="inline-block bg-[#4A0E0E] hover:bg-[#3d0b0b] text-white px-4 py-2 rounded font-semibold text-xs transition"
                >
                  Set Up Password Now
                </Link>
              </div>
            ) : (
              error
            )}
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink/75 uppercase tracking-wider mb-2">
              Email Address
            </label>
            <input
              type="email"
              required
              placeholder="e.g. name@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-[#FAF8F5] border border-ink/15 rounded-lg text-ink focus:outline-none focus:ring-1 focus:ring-[#4A0E0E] text-sm"
              disabled={loading || googleLoading}
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-xs font-semibold text-ink/75 uppercase tracking-wider">
                Password
              </label>
              <Link
                href={email ? `/auth/reset-password?email=${encodeURIComponent(email)}` : "/auth/reset-password"}
                className="text-xs font-semibold text-[#4A0E0E] hover:underline"
              >
                Forgot?
              </Link>
            </div>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-[#FAF8F5] border border-ink/15 rounded-lg text-ink focus:outline-none focus:ring-1 focus:ring-[#4A0E0E] text-sm"
              disabled={loading || googleLoading}
            />
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full py-3 bg-[#4A0E0E] hover:bg-[#3d0b0b] text-white font-semibold text-sm rounded-lg shadow transition duration-200 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-8 text-center">
          <hr className="border-ink/10" />
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-4 text-xs font-semibold text-ink/40 uppercase tracking-wider">
            or
          </span>
        </div>

        {/* Social Sign In */}
        <button
          onClick={handleGoogleSignIn}
          disabled={loading || googleLoading}
          className="w-full flex items-center justify-center gap-3 py-3 border border-ink/15 hover:bg-cream/20 text-ink font-semibold text-sm rounded-lg shadow-sm transition duration-200 disabled:opacity-50"
        >
          <FcGoogle size={20} />
          {googleLoading ? "Connecting..." : "Continue with Google"}
        </button>

        {/* Signup Prompt */}
        <p className="mt-8 text-center text-xs text-ink/60">
          Don&apos;t have an account?{" "}
          <Link href={`/sign-up?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="font-semibold text-[#4A0E0E] hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-cream flex items-center justify-center px-4 py-16">
          <div className="text-center p-8 text-ink/60 font-sans">
            Loading sign-in form...
          </div>
        </main>
      }
    >
      <SignInForm />
    </Suspense>
  );
}
