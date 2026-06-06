/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      {
        source: '/',
        destination: '/login', // 👈 Coloque aqui a rota que você quer que abra primeiro!
        permanent: true,
      },
    ]
  },
};

export default nextConfig;