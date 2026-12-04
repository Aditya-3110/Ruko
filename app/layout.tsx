import type { Metadata, Viewport } from "next";
import {
  Host_Grotesk,
  JetBrains_Mono,
  Noto_Sans_Devanagari,
} from "next/font/google";
import "./globals.css";

const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-host",
  display: "swap",
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-devanagari",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-mono",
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
      data-type="software"
      className={`${hostGrotesk.variable} ${notoSansDevanagari.variable} ${jetbrainsMono.variable}`}
    >
      <body
        className="min-h-dvh overflow-x-hidden bg-[#F7F9F8] text-[#0E1716] antialiased md:bg-[#EBF0EE]"
        style={{
          fontFamily:
            "var(--font-host), var(--font-devanagari), system-ui, -apple-system, sans-serif",
        }}
      >
        <div className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col overflow-x-hidden bg-[#F7F9F8] md:border-x md:border-[#06525C]/12 md:shadow-[0_24px_60px_rgba(6,82,92,0.08)]">
          {children}
        </div>
      </body>
    </html>
  );
}
