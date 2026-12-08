import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    /* config options here */
    crossOrigin: "anonymous",
    reactStrictMode: true,
};

const withMDX = createMDX();
export default withMDX(nextConfig);
