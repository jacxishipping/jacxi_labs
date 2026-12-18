import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter } from "next/font/google";
import { ThemeInit } from "@/components/ThemeInit";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  display: "swap",
});

const siteDescription = "Explore jacxiLabs services in agentic AI, automation, custom AI infrastructure, intelligent workflows, AI-powered applications, and multimodal systems. View product status for AI Bridge and JX-VGPU.";

export const metadata: Metadata = {
  metadataBase: new URL("https://jacxilabs.vercel.app"),
  title: "jacxiLabs — AI systems, built for work.",
  description: siteDescription,
  openGraph: {
    title: "jacxiLabs — AI systems, built for work.",
    description: siteDescription,
    url: "/",
    siteName: "jacxiLabs",
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "jacxiLabs Porcelain Observatory homepage" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "jacxiLabs — AI systems, built for work.",
    description: siteDescription,
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#f2f1ec",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${instrumentSerif.variable}`}>
      <body>
        <ThemeInit />
        {children}
      </body>
    </html>
  );
}
