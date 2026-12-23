import type React from "react"
import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import { Toaster } from "@/components/ui/toaster"
import "./globals.css"

const dmSans = localFont({
  src: "./fonts/dm-sans.woff2",
  weight: "100 1000",
  display: "swap",
  variable: "--font-dm-sans",
})

export const metadata: Metadata = {
  title: "Mileage Tracker Pro",
  description: "Track your business mileage and expenses",
  applicationName: "Mileage Tracker Pro",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Mileage Tracker Pro",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/road-mark.svg", type: "image/svg+xml", sizes: "any" },
      {
        url: "/road-mark-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/road-mark-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: "/road-mark-180.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
    shortcut: ["/road-mark.svg"],
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en-GB" className={dmSans.variable}>
      <body className="font-sans">
        {children}
        <Toaster />
      </body>
    </html>
  )
}
