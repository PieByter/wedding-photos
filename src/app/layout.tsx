import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { site } from "@/config/site";
import "./globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${site.bride} & ${site.groom} · ${site.galleryTitle}`,
    template: `%s · ${site.bride} & ${site.groom}`,
  },
  description: site.tagline,
  applicationName: `${site.bride} & ${site.groom}`,
  appleWebApp: {
    capable: true,
    title: `${site.bride} & ${site.groom}`,
    statusBarStyle: "default",
  },
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    title: `${site.bride} & ${site.groom}`,
    description: site.tagline,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#faf6ef",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      className={`${display.variable} ${sans.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
