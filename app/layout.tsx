/*
layout.tsx
*/

import type { Metadata } from "next";
import { MeteorIntro } from "./components/meteor-intro";
import "./globals.css";

export const metadata: Metadata = {
  title: "Eric Liu | Software Engineer & Developer",
  description:
    "Eric Zitai Liu is a Computer Science student at McMaster University building real-time systems, multiplayer games, and decision tools.",
  metadataBase: new URL("https://ericzitailiu.com"),
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    title: "Eric Liu | Software Engineer & Developer",
    description: "Real-time systems, and tools people can trust.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400..800&family=JetBrains+Mono:wght@400..600&family=Playfair+Display:ital,wght@1,400..600&display=swap"
        />
      </head>
      <body>
        <MeteorIntro>{children}</MeteorIntro>
      </body>
    </html>
  );
}
