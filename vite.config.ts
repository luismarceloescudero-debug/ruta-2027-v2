import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: { port: 3000, open: true },
  build: { target: 'es2020', minify: 'esbuild', cssCodeSplit: true, rollupOptions: { output: { manualChunks: { vendor: ['react', 'react-dom', 'react-router-dom', 'zustand', '@tanstack/react-query', '@tanstack/react-table', 'ky', 'zod', 'react-hook-form', '@hookform/resolvers', 'lucide-react', 'date-fns', 'framer-motion'] } } } }
})
