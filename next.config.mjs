/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(process.env.NODE_ENV === "development"
    ? {
        async rewrites() {
          return {
            beforeFiles: [{ source: "/", destination: "/redesign/index.html" }],
            afterFiles: [],
            fallback: [],
          };
        },
      }
    : { output: "export" }),
  devIndicators: false,
  images: { unoptimized: true },
};
export default nextConfig;
