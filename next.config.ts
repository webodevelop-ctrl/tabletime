import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Only the Docker image needs it: `npm start` doesn't support it.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
};

export default nextConfig;
