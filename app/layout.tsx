import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { IBM_Plex_Sans, IBM_Plex_Mono, Special_Elite } from "next/font/google";
import "./globals.css";

const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });
const type = Special_Elite({ subsets: ["latin"], weight: "400", variable: "--font-type" });

const description = "One small mystery a day. Four leads. Name the culprit.";

// Link previews need full image addresses. Taking the host from the request
// means the tunnel's hostname doesn't have to be configured anywhere.
export function generateMetadata(): Metadata {
  const h = headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto")?.split(",")[0] === "https" ? "https" : "http";
  return {
    metadataBase: URL.canParse(`${proto}://${host}`) ? new URL(`${proto}://${host}`) : null,
    title: "Case File: a daily mystery",
    description,
    manifest: "/manifest.json",
    icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" },
    appleWebApp: { capable: true, title: "Case File", statusBarStyle: "black" },
    openGraph: { title: "Case File", description, type: "website", images: "/og.png" },
    twitter: { card: "summary_large_image" },
  };
}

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
