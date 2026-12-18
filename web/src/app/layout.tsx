import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JXIA — Official 3D Mascot | JacxiLabs",
  description:
    "JXIA is the minimalist ceramic 3D mascot for JacxiLabs, powered by a single shared WebGL context with smooth state transitions, eye tracking, and accessible fallbacks.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8FAFC] text-[#0F172A] antialiased">
        {children}
      </body>
    </html>
  );
}
