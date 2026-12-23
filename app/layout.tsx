import type { Metadata } from "next";
import "./globals.css";
import { Mona_Sans } from "next/font/google";
import { cn } from "@/lib/utils";

const monaSans = Mona_Sans({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: "Chez Lina",
  description: "French bistro in Paris",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={cn("font-sans", monaSans.variable)}>
      <body>{children}</body>
    </html>
  );
}
