import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["crawlee", "playwright", "playwright-core", "pdf-parse", "pdfjs-dist"],
};

export default nextConfig;
