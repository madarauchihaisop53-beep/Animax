import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PrivacyProvider } from "@/components/privacy/PrivacyProvider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const bebas = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bebas",
  display: "swap",
});

const space = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ANIMAX — Anime Streaming, Refined",
    template: "%s | ANIMAX",
  },
  description:
    "A cinematic anime streaming experience: series, seasons, episodes and anime movies — fast, gorgeous, no account required.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${bebas.variable} ${space.variable}`}>
      <body className="grain bg-ink text-white font-sans antialiased selection:bg-accent/40">
        <PrivacyProvider>
          <div className="relative flex min-h-screen w-full flex-col">
            <SiteHeader />
            <main className="relative z-10 flex-1">{children}</main>
            <Footer />
          </div>
        </PrivacyProvider>
      </body>
    </html>
  );
}
