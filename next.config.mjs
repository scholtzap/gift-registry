/** @type {import('next').NextConfig} */

// Applied to every Next response, including App Router pages that never pass
// through the framework-free circle/hub/lookup header helpers. Circle HTML
// still sets its own tighter CSP; these defaults do not loosen that policy.
const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'same-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
];

const nextConfig = {
  // Set PINATA_BASE_PATH=/app for the single-domain deployment
  // (pinata.scholtz.work/ is the landing page, pinata.scholtz.work/app is the app).
  // Unset everywhere else, including tests: circle URLs stay /c/<slug> at the root.
  ...(process.env.PINATA_BASE_PATH ? { basePath: process.env.PINATA_BASE_PATH } : {}),
  reactStrictMode: true,
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: SECURITY_HEADERS }];
  },
  // RLS is per-connection GUC state; a pooled connection must never be reused
  // across roles, so the app asserts the role it set on every transaction.
  serverExternalPackages: ["pg", "pg-boss", "@resvg/resvg-js", "sharp"],
  outputFileTracingIncludes: {
    '/c/**': ['./node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf'],
  },
  typedRoutes: true,
};

export default nextConfig;
