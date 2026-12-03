/** @type {import('next').NextConfig} */
const nextConfig = {
  // ws loads optional native helpers dynamically; preserve Node's resolution.
  serverExternalPackages: ["ws"],
};

export default nextConfig;
