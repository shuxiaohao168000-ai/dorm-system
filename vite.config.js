import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: './',
  plugins: [vue()],
  server: {
    port: 3000,
    host: true, // 允许局域网 / IDE 预览访问，避免只绑 localhost 打不开
    // 真后端模式（npm run dev:real）下，把 /api 转发到 Express 真实后端（server/index.js，端口 4000）
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ''),
      },
    },
  }
})
