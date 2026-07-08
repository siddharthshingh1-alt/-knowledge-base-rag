import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf.js's worker file is read via fs at runtime (src/lib/pdf.ts), not
  // statically imported, so make sure Vercel's build traces it into the
  // serverless function output for the upload route.
  outputFileTracingIncludes: {
    "/api/documents": ["./node_modules/pdf-parse/dist/worker/pdf.worker.mjs"],
  },
};

export default nextConfig;
