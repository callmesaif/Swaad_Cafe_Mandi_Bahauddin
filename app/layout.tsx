import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Swaad Cafe | Taste Beyond Expectations — Mandi Bahauddin",
  description: "Explore Swaad Cafe's desi breakfast, BBQ, wraps and burgers in Munshi Mohalla Chowk, Mandi Bahauddin. Call or WhatsApp 0311-1153101.",
  applicationName: "Swaad Cafe",
  themeColor: "#0d0d0d",
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon-32x32.png",
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  openGraph: {
    title: "Swaad Cafe — Taste Beyond Expectations",
    description: "Good food, great moments. Visit Swaad Cafe in Mandi Bahauddin.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
