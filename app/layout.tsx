import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import BottomNav from "./components/BottomNav";

const inter = Inter({ subsets: ["latin"] });

export const viewport: Viewport = {
  themeColor: "#0f172a",
};

export const metadata: Metadata = {
  title: "Warung Somantri",
  description: "Pencatatan kasbon dan barang warung",
  manifest: "/manifest.json", // <-- Ini yang memanggil file PWA tadi
  themeColor: "#2563eb", // <-- Warna background atas (status bar) di HP
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Warung Somantri",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className={`${inter.className} bg-slate-50 text-slate-900`}>
        {/* Wrapper pembatas ukuran agar terlihat seperti HP di layar besar */}
        <main className="max-w-md mx-auto min-h-screen bg-white shadow-sm pb-20 relative">
          {children}
          <BottomNav />
        </main>
      </body>
    </html>
  );
}
