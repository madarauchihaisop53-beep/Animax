import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Cinzel, Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { TvNavProvider } from "@/components/layout/TvNavProvider";
import { PrivacyProvider } from "@/components/privacy/PrivacyProvider";
import { IntroOverlay, MotionProvider } from "@/components/anim";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  preload: false,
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

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: "600",
  variable: "--font-cinzel",
  display: "swap",
});

/**
 * Pre-paint motion gate. Runs during HTML parse, before first paint:
 *  - js-motion: JS is alive, so choreography may pre-hide its targets (no flash
 *    of settled content). Removed automatically if animation setup fails.
 *  - animax-intro: the cinematic intro should cover the first paint (not shown
 *    under prefers-reduced-motion or when already seen this session).
 */
const PREPAINT_MOTION = `(function(){try{var d=document.documentElement;d.classList.add('js-motion');var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;var seen=false;try{seen=!!sessionStorage.getItem('animax:intro-seen');}catch(e){}if(!rm&&!seen){d.classList.add('animax-intro');}}catch(e){}})();`;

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
    <html lang="en" className={`${inter.variable} ${bebas.variable} ${space.variable} ${cinzel.variable}`}>
      <head>
        <link rel="preconnect" href="https://image.tmdb.org" />
        <link rel="dns-prefetch" href="https://megaplay.buzz" />
      </head>
      <body className="grain bg-ink text-white font-sans antialiased selection:bg-accent/40">
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_MOTION }} />
        <PrivacyProvider>
          <TvNavProvider>
            <MotionProvider />
            <IntroOverlay />
            <div className="relative flex min-h-screen w-full flex-col">
              <SiteHeader />
              <main className="relative z-10 flex-1">{children}</main>
              <Footer />
              <MobileTabBar />
            </div>
          </TvNavProvider>
        </PrivacyProvider>
      </body>
    </html>
  );
}
