import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep release output separate from `.next`, which may be owned by a live
  // development preview while the repository verification gate is running.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
