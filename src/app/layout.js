import { Playfair_Display, DM_Sans, Lora } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { SessionProvider } from 'next-auth/react';
import "./globals.css";
import Navigation from "../components/Navigation";
import Footer from "../components/Footer";
import ServiceWorkerRegister from "../components/ServiceWorkerRegister";
import SmartInstallPrompt from "../components/onboarding/SmartInstallPrompt";
import QuoteHighlightListener from "../components/quotes/QuoteHighlightListener";
import DwellTimeTracker from "../components/analytics/DwellTimeTracker";
import SeasonalExperience from "../components/seasonal/SeasonalExperience";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  style: ["italic", "normal"]
});

export const metadata = {
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Paper Thoughts',
  },
  title: {
    default: "Paper Thoughts - The Literary Clubhouse",
    template: "%s | Paper Thoughts"
  },
  description: "An opinionated reading community spanning Zaria, Kaduna, and Abuja. We read heavily, debate fiercely, and never use PDFs.",
  keywords: ["Literary Clubhouse", "Book Club Nigeria", "Zaria", "Kaduna", "Abuja", "Reading Community", "Paper Thoughts"],
  openGraph: {
    title: "Paper Thoughts - The Literary Clubhouse",
    description: "We came for the books. We stayed for the chaos. Join the Archive.",
    url: "https://www.paperthoughts.org",
    siteName: "Paper Thoughts",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Paper Thoughts Literary Clubhouse"
      }
    ],
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Paper Thoughts - The Literary Clubhouse",
    description: "An opinionated reading community spanning Zaria, Kaduna, and Abuja.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport = {
  themeColor: "#4A0E0E",
};

export default function RootLayout({ children }) {
  return (
    <SessionProvider>
      <html lang="en">
        <body
          suppressHydrationWarning
          className={`${playfair.variable} ${dmSans.variable} ${lora.variable} font-sans antialiased bg-cream text-ink min-h-screen flex flex-col pb-20 lg:pb-0`}
        >
          <ServiceWorkerRegister />
          <Navigation />
          <div className="flex-1 w-full pt-20 pb-8 md:pt-32">
            {children}
          </div>
          <SmartInstallPrompt />
          <SeasonalExperience />
          <QuoteHighlightListener />
          <DwellTimeTracker />
          <Footer />
          <Analytics />
        </body>
      </html>
    </SessionProvider>
  );
}

