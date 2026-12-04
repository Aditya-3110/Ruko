import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";

const hankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hanken",
  display: "swap",
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ruko — Scam Protection | रुको",
  description:
    "Voice-first scam protection for seniors. Check suspicious calls, messages, or links before you act.",
  openGraph: {
    title: "Ruko — Scam Protection | रुको",
    description:
      "Voice-first scam protection for seniors. Check suspicious calls, messages, or links before you act.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Ruko — Scam Protection | रुको",
    description:
      "Voice-first scam protection for seniors. Check suspicious calls, messages, or links before you act.",
  },
  other: {
    "page-type": "service",
    "site-kind": "other",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0d7480",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-type="service"
      data-radius="soft"
      className={`${hankenGrotesk.variable} ${notoSansDevanagari.variable}`}
    >
      <body
        className="min-h-dvh overflow-x-hidden bg-[#f7f9fa] text-[#1f3038] antialiased md:bg-[#ecf0f2]"
        style={{
          fontFamily: "var(--font-text)",
        }}
      >
        <div className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col overflow-x-hidden bg-[#f7f9fa] md:border-x md:border-[#1f3038]/10 md:shadow-[0_24px_60px_rgba(31,48,56,0.08)]">
          {children}
        </div>
      </body>
    </html>
  );
}
