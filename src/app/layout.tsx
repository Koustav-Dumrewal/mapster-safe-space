import type { Metadata } from "next";
import { MAPSTER_SEO } from "@/tools/mapster/metadata";
import "./globals.css";

export const metadata: Metadata = {
  title: MAPSTER_SEO.title,
  description: MAPSTER_SEO.description,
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
