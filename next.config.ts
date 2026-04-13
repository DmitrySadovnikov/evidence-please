import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["sharp", "pdfjs-dist", "canvas", "bullmq"],
};

export default nextConfig;
