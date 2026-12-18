import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "jacxiLabs — AI systems, built for work.",
  description: "Explore jacxiLabs services in agentic AI, automation, custom AI infrastructure, intelligent workflows, AI-powered applications, and multimodal systems. View product status for AI Bridge and JX-VGPU.",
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
      <body>{children}</body>
    </html>
  );
}
