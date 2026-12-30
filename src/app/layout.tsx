import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: "PortOS by Maivand Rahmani",
  description: "PortOS, a portfolio by Maivand Rahmani: an operating system in the browser. The current one is maivand.dev.",
  authors: [{ name: "Maivand Rahmani", url: "https://maivand.dev" }],
  creator: "Maivand Rahmani",
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full font-sans text-foreground">{children}</body>
    </html>
  );
}
