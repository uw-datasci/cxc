/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // AVIF first for browsers that accept it (smaller at the same quality), WebP otherwise.
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
