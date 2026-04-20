import type { NextConfig } from "next";

// Read ngrok URL from env — set NEXT_PUBLIC_NGROK_URL in your .env file
const ngrokUrl = process.env.NEXT_PUBLIC_NGROK_URL;

// Extract just the hostname (no protocol) for allowedDevOrigins
function toHostname(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return url.replace(/^https?:\/\//, "").split("/")[0];
  }
}

const allowedOrigins = [
  "172.70.110.237",
  ngrokUrl ? toHostname(ngrokUrl) : null,
].filter(Boolean) as string[];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: false,
  allowedDevOrigins: allowedOrigins.length > 0 ? allowedOrigins : undefined,
};

export default nextConfig;
