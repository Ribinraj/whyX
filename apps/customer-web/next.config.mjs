import path from "node:path";
import { fileURLToPath } from "node:url";

const appDirectory = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep release output separate from `.next`, which may be owned by a live
  // development preview while the repository verification gate is running.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  reactStrictMode: true,
  outputFileTracingRoot: path.join(appDirectory, "../.."),
  images: {
    formats: ["image/avif", "image/webp"]
  }
};

export default nextConfig;
