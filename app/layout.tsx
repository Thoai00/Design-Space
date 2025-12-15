// app/layout.tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Design Your Space", // Updated title for better SEO
  description: "Experiment freely with walls, floors, and furniture—no commitment, just pure design.", // Updated description
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        // FIX: Adding suppressHydrationWarning to ignore attributes injected by browser extensions (like 'bis_register' or '__processed...')
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}