import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    disableStaticImages: true,
    remotePatterns: [
      // Local / dev bucket
      { protocol: "https", hostname: "e-mobility.s3.ap-south-1.amazonaws.com" },
      // UAT / staging bucket
      { protocol: "https", hostname: "aws-havells-ishya-staging.s3.ap-south-1.amazonaws.com" },
    ],
  },
  turbopack: {
    root: __dirname,
  },
  // Click-jacking protection: no other site may show these pages in a frame.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  // output: "standalone",
  // allowedDevOrigins: ['192.168.29.101'],
};

export default nextConfig;
