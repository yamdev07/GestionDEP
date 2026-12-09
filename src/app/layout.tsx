import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { ConfirmProvider } from "@/components/confirm-dialog";
import { RouteProgress } from "@/components/route-progress";

const appSans = Manrope({
  variable: "--font-app-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "MonBudget",
  description: "Suivez vos entrées et dépenses en quelques clics.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.png",
    shortcut: "/icon.png",
    apple: "/icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "MonBudget",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#6e56cf",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={`${appSans.variable} h-full antialiased`}>
      <body className="min-h-full">
        <RouteProgress />
        <ConfirmProvider>{children}</ConfirmProvider>
      </body>
    </html>
  );
}
