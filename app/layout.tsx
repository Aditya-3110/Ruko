import type { Metadata, Viewport } from "next";
import "./globals.css";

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
    <html lang="en">
      <body className="min-h-screen bg-white text-slate-950 antialiased">
        <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-white">
          {children}
        </div>
      </body>
    </html>
  );
}
