import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { APP_LOGO_SRC } from "@/lib/brand";
import { AppProviders } from "@/components/app/providers";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NUML ASMP",
  description: "Academic scheduling and management for NUML department administrators.",
  icons: {
    icon: APP_LOGO_SRC,
    shortcut: APP_LOGO_SRC,
    apple: APP_LOGO_SRC,
  },
  openGraph: {
    images: [{ url: APP_LOGO_SRC, alt: "NUML ASMP" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-background font-sans text-foreground">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
