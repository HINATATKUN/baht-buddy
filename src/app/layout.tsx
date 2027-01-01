import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "baht-buddy",
  description: "อะไรดีคิมก็ว่าดี — เพื่อนคู่กระเป๋า คุมงบทุกวัน เก็บเงินถึงเป้า",
  icons: {
    apple: "/apple-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "baht-buddy",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#F79489",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body className="min-h-screen bg-background text-foreground antialiased">
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
