/** @type {import('next').NextConfig} */
const nextConfig = { reactStrictMode: true, experimental: { serverActions: { allowedOrigins: ["portal.mydatc.com", "localhost:3000"] } } };
export default nextConfig;
