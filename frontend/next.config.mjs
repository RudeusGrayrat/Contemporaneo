import path from "node:path";
import { AlphaTabWebPackPlugin } from "@coderline/alphatab-webpack";

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack(config, { isServer, dev }) {
    if (!isServer) {
      config.plugins.push(
        new AlphaTabWebPackPlugin({
          assetOutputDir: dev ? false : path.resolve(process.cwd(), "public"),
        }),
      );
    }
    return config;
  },
};

export default nextConfig;
