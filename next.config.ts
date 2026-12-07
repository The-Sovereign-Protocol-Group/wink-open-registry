import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  eslint: { ignoreDuringBuilds: true },
  // The registry is a GitOps read of checked-out JSON (the repo is private, so
  // raw.githubusercontent 404s). Make sure those files are traced into the
  // serverless bundle on Vercel.
  outputFileTracingIncludes: {
    "/": ["./registry.json", "./cases/**/*.json", "./batches/**/*.json"],
    "/registry": ["./registry.json", "./cases/**/*.json", "./batches/**/*.json"],
    "/api/registry": ["./registry.json"],
    "/registry.json": ["./registry.json"],
    "/api/cases": ["./cases/**/*.json"],
  },
  async headers() {
    return [
      {
        // NOTE: deliberately no X-Frame-Options / frame-ancestors — the portal is
        // embedded inside the Sovereign Blinks runner preview surface.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, s-maxage=60, stale-while-revalidate=300" },
        ],
      },
    ];
  },
};

export default nextConfig;
