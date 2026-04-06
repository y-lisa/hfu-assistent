import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["crawlee", "playwright", "playwright-core"],
};

export default nextConfig;
