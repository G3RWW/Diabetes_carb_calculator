import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Savarankiškas paketas Docker atvaizdui (NF11).
  output: "standalone",
  // Leidžia testuoti telefone per vietinį tinklą (pvz., ALLOWED_DEV_ORIGINS=192.168.1.10).
  allowedDevOrigins: process.env.ALLOWED_DEV_ORIGINS?.split(",").filter(Boolean),
  serverExternalPackages: ["bcrypt"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
