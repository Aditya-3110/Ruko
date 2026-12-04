import type { Metadata, Viewport } from "next";
import { Mukta } from "next/font/google";
import "./globals.css";

const mukta = Mukta({
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-mukta",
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
    <html lang="en" className={mukta.variable}>
      <body
        className="min-h-dvh overflow-x-hidden bg-[#FFF8EC] text-[#14231F] antialiased"
        style={{
          fontFamily: "var(--font-mukta), system-ui, -apple-system, sans-serif",
        }}
      >
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-x-hidden bg-[#FFF8EC] md:border-x md:border-[#0F5C5A]/15">
          {children}
        </div>
      </body>
    </html>
  );
}
