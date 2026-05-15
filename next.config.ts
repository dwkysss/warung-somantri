import withPWAInit from "@ducanh2912/next-pwa";
import type { NextConfig } from "next";

const withPWA = withPWAInit({
  dest: "public",
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === "development", // Nonaktifkan PWA di mode dev agar tidak mengganggu proses debug
});

const nextConfig: NextConfig = {
  // Konfigurasi Next.js lainnya bisa Anda tambahkan di dalam sini nanti
};

export default withPWA(nextConfig);
