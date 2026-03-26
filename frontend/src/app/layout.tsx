import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "OrgMap - AI-Powered Org Chart Builder",
  description: "Automatically build organizational reporting trees from public data sources",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <Providers>
          <div className="min-h-screen bg-background">
            <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
              <div className="container flex h-14 items-center">
                <div className="flex items-center gap-2">
                  <svg className="h-6 w-6 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="7" r="3" />
                    <circle cx="5" cy="17" r="3" />
                    <circle cx="19" cy="17" r="3" />
                    <line x1="12" y1="10" x2="5" y2="14" />
                    <line x1="12" y1="10" x2="19" y2="14" />
                  </svg>
                  <span className="font-bold text-lg">OrgMap</span>
                </div>
              </div>
            </header>
            <main>{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
