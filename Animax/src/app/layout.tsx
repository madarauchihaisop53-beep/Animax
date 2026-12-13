import type { Metadata, Viewport } from "next";
import { Inter, Bebas_Neue } from "next/font/google";
import "./globals.css";
import { TvNavProvider } from "@/components/layout/TvNavProvider";
import { PrivacyProvider } from "@/components/privacy/PrivacyProvider";
import { Header } from "@/components/layout/Header";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { Footer } from "@/components/layout/Footer";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const bebas = Bebas_Neue({
  variable: "--font-bebas",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s — ${SITE_NAME}`,
  },
  description:
    "Animax is a personal anime streaming site: discover series with rich catalog data and play them through the MegaPlay embedded player. Optimized for Smart TVs, phones, tablets and desktops.",
  applicationName: SITE_NAME,
  keywords: ["streaming", "movies", "tv shows", "smart tv", "cinema", "personal"],
};

export const viewport: Viewport = {
  themeColor: "#08080a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${bebas.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-ink text-zinc-100">
        <TvNavProvider>
          <PrivacyProvider>
            <Header />
            <main id="main" className="flex-1">
              {children}
            </main>
            <Footer />
            <MobileTabBar />
          </PrivacyProvider>
        </TvNavProvider>
      </body>
    </html>
  );
}
