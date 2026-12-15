
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ServiceWorkerRegistration from "./ServiceWorkerRegistration";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://vacant-rentals-web.vercel.app"),

  title: {
    default: "VACANT RENTALS | Find Your Next Home",
    template: "%s | VACANT RENTALS",
  },

  description:
    "Discover vacant rental houses across Kenya. Explore available homes, compare rental prices and connect with property owners through VACANT RENTALS.",

  applicationName: "VACANT RENTALS",

  keywords: [
    "vacant houses in Kenya",
    "houses for rent in Kenya",
    "rental houses",
    "bedsitters",
    "apartments for rent",
    "Nairobi rentals",
    "Kenya property rentals",
    "VACANT RENTALS",
  ],

  manifest: "/manifest.webmanifest",

  icons: {
    icon: [
      { url: "/favicon.ico" },
      {
        url: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },

  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "VACANT RENTALS",
  },

  formatDetection: {
    telephone: false,
  },

  openGraph: {
    title: "VACANT RENTALS | Find Your Next Home",
    description:
      "Discover available rental homes across Kenya. Search, compare and find a space that fits your life.",
    siteName: "VACANT RENTALS",
    type: "website",
    locale: "en_KE",
    url: "https://vacant-rentals-web.vercel.app",
  },

  twitter: {
    card: "summary_large_image",
    title: "VACANT RENTALS | Find Your Next Home",
    description: "Discover vacant rental houses across Kenya.",
  },

  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#102D23",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#F7F9F7] font-sans text-[#14251F]">
        <ServiceWorkerRegistration />
        {children}
      </body>
    </html>
  );
}
