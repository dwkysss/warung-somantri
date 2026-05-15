import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import BottomNav from "./components/BottomNav";

const inter = Inter({ subsets: ["latin"] });

// 1. Aturan Baru Next.js: themeColor dipisah ke Viewport
export const viewport: Viewport = {
  themeColor: "#2563eb", // Warna biru (sesuaikan jadi #0f172a jika ingin warna gelap)
};

export const metadata: Metadata = {
  title: "Warung Somantri",
  description: "Pencatatan kasbon dan barang warung",
  manifest: "/manifest.json", // Memanggil file PWA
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
      <head>
        {/* Ikon khusus untuk pengguna iPhone/iOS */}
        <link rel="apple-touch-icon" href="/icon-192.png" />
      </head>
      <body className={`${inter.className} bg-slate-50 text-slate-900`}>
        {/* Wrapper pembatas ukuran agar terlihat seperti HP di layar besar */}
        <main className="max-w-md mx-auto min-h-screen bg-white shadow-sm pb-20 relative">
          {children}
          <BottomNav />
        </main>

        {/* 2. SCRIPT PEMANGGIL SERVICE WORKER (Pancingan agar tombol Install muncul di Android) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(function(registration) {
                    console.log('ServiceWorker sukses didaftarkan');
                  }, function(err) {
                    console.log('ServiceWorker gagal: ', err);
                  });
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
