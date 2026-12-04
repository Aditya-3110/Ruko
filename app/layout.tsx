import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ruko — Scam Protection | रुको",
  description:
    "Voice-first scam protection for seniors. Check suspicious calls, messages, or links before you act.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoSansDevanagari.variable}`}
    >
      <body
        className="min-h-dvh bg-[#F7F8FA] text-[#0F172A] antialiased"
        style={{
          fontFamily:
            "var(--font-inter), var(--font-devanagari), system-ui, -apple-system, sans-serif",
        }}
      >
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-[#F7F8FA] md:border-x md:border-[#E2E8F0]">
          {children}
        </div>
      </body>
    </html>
  );
}
