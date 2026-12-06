import type { NextConfig } from "next";

const mode = process.env.KARIGAR_MODE ?? "demo";

if (mode !== "demo") {
  throw new Error("This build accepts KARIGAR_MODE=demo only.");
}

const config: NextConfig = {
  devIndicators: false,
  outputFileTracingRoot: __dirname,
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingIncludes: {
    "/*": [
      "./database/migrations/*.sql",
      "./database/seed.sql",
      "./database/fixtures/*.png",
    ],
  },
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  async headers() {
    return [
      "/story-review/:path*",
      "/recover/:path*",
      "/commission-reference/:path*",
      "/commissions/:path*",
    ].map((source) => ({
      source,
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "Cache-Control", value: "private, no-store" },
      ],
    }));
  },
};

export default config;
