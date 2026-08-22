import path from "node:path";
import { AlphaTabWebPackPlugin } from "@coderline/alphatab-webpack";

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack(config, { isServer }) {
    if (!isServer) {
      config.plugins.push(
        new AlphaTabWebPackPlugin({
          assetOutputDir: path.resolve(process.cwd(), "public"),
        }),
      );
    }
    return config;
  },
};

export default nextConfig;
