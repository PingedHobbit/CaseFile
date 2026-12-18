import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono, Special_Elite } from "next/font/google";
import "./globals.css";

const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });
const type = Special_Elite({ subsets: ["latin"], weight: "400", variable: "--font-type" });

export const metadata: Metadata = {
  title: "Case File: a daily mystery",
  description: "One small mystery a day. Four leads. Name the culprit.",
  openGraph: {
    title: "Case File",
    description: "One small mystery a day. Four leads. Name the culprit.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#1b1815",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${sans.variable} ${mono.variable} ${type.variable}`}>
      <body className="min-h-screen font-sans text-paper antialiased">{children}</body>
    </html>
  );
}
