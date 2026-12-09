import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { BottomNav } from "@/components/bottom-nav";
import { SearchHotkey } from "@/components/search-hotkey";
import { VEHICLE } from "@/data/vehicle";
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
  title: {
    default: `${VEHICLE.shortName} Manual`,
    template: `%s · ${VEHICLE.shortName}`,
  },
  description: `VIN-matched interactive owner's manual for ${VEHICLE.displayName} (${VEHICLE.vin}).`,
  robots: { index: false, follow: false },
  applicationName: "F-150 Manual",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: VEHICLE.shortName,
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0c0e10",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground">
        <div className="pb-nav mx-auto min-h-full w-full max-w-lg">{children}</div>
        <BottomNav />
        <SearchHotkey />
      </body>
    </html>
  );
}
