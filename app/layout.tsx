import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProviderWrapper } from "./components/theme-provider-wrapper";
import { Providers } from "./components/providers";
import { AppShell } from "./components/app-shell";
import { getThemeInitScript } from "@/lib/themes";
import { version } from "../package.json";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Timeboxing Planner",
  description: "Daily timeboxing planner for organizing your day",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: getThemeInitScript(),
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Providers>
          <ThemeProviderWrapper>
            <AppShell>
              {children}
              <footer className="text-center text-muted-foreground text-sm py-4">
                v{version}
              </footer>
            </AppShell>
          </ThemeProviderWrapper>
        </Providers>
      </body>
    </html>
  );
}
