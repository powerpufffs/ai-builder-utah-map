import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Libre_Franklin } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Providers } from "./providers";

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-plex-sans",
  weight: ["400", "500", "600", "700"],
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-plex-mono",
  weight: ["400", "500", "600"],
});

const libreFranklin = Libre_Franklin({
  subsets: ["latin"],
  variable: "--font-libre-franklin",
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
  title: "Startup State Map",
  description:
    "A shareable Utah startup ecosystem map for founders, investors, and public-sector ecosystem builders.",
  applicationName: "Startup State",
  appleWebApp: {
    capable: true,
    title: "Startup State",
  },
  robots: {
    follow: true,
    index: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const shouldEnableReactScan =
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_REACT_SCAN === "true";

  return (
    <html
      lang="en"
      className={`${plexSans.variable} ${plexMono.variable} ${libreFranklin.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {shouldEnableReactScan ? (
          <Script
            src="https://unpkg.com/react-scan/dist/auto.global.js"
            crossOrigin="anonymous"
            strategy="beforeInteractive"
          />
        ) : null}
      </head>
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
