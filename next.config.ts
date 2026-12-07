import type { NextConfig } from "next";

const mode = process.env.KARIGAR_MODE ?? "demo";

if (mode !== "demo") {
  throw new Error("This build accepts KARIGAR_MODE=demo only.");
}

const config: NextConfig = {
  devIndicators: false,
  outputFileTracingRoot: __dirname,
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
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
    const sensitive = [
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
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
          },
          {
            key: "Permissions-Policy",
            value:
              "camera=(self), microphone=(self), geolocation=(self), payment=()",
          },
        ],
      },
      {
        source: "/assets/models/ar/:file*.usdz",
        headers: [{ key: "Content-Type", value: "model/vnd.usdz+zip" }],
      },
      {
        source: "/assets/models/ar/:file*.glb",
        headers: [{ key: "Content-Type", value: "model/gltf-binary" }],
      },
      ...sensitive,
    ];
  },
};

export default config;
