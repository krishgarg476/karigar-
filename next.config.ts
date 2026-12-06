import type { NextConfig } from "next";

const mode = process.env.KARIGAR_MODE ?? "demo";

if (mode !== "demo") {
  throw new Error("KARIGAR_MODE must be demo during Phase 00.");
}

const config: NextConfig = {
  devIndicators: false,
  outputFileTracingRoot: __dirname,
  poweredByHeader: false,
};

export default config;
