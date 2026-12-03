import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dry Run",
  description: "Paste a DSA solution and watch it run step by step on a whiteboard of tiles and arrows.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
