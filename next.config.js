/** @type {import('next').NextConfig} */
const nextConfig = {
  // src/instrumentation.ts: pengingat check-in pukul 07.00
  experimental: { instrumentationHook: true },
}
module.exports = nextConfig
