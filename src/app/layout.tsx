import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

export const metadata = { title: "baht-buddy" };
export const viewport = { viewportFit: "cover" };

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
