import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // next dev не має створювати чи змінювати службові файли в корені репозиторію.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
