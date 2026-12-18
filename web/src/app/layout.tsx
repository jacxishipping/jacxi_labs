import type { Metadata, Viewport } from "next";
import { ThemeInit } from "@/components/ThemeInit";
import "./globals.css";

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
    <html lang="en">
      <body>
        <ThemeInit />
        {children}
      </body>
    </html>
  );
}
