import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

// Custom plugin to copy public files, excluding problematic ones
const copyPublicPlugin = () => ({
  name: 'copy-public-files',
  closeBundle() {
    const publicDir = 'public';
    const outDir = 'dist';
    const excludeFiles = ['image copy.png'];

    try {
      const files = readdirSync(publicDir);
      files.forEach(file => {
        if (excludeFiles.includes(file)) return;
        const srcPath = join(publicDir, file);
        const destPath = join(outDir, file);
        try {
          if (statSync(srcPath).isFile()) {
            copyFileSync(srcPath, destPath);
          }
        } catch (err) {
          // Skip files that can't be read
        }
      });
    } catch (err) {
      // Public dir doesn't exist or can't be read
    }
  }
});

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), copyPublicPlugin()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  publicDir: false,
  build: {
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-ui': ['framer-motion', 'lucide-react'],
          'vendor-charts': ['recharts'],
          'vendor-supabase': ['@supabase/supabase-js'],
        },
      },
    },
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
    cssCodeSplit: true,
    sourcemap: false,
    chunkSizeWarningLimit: 1000,
  },
  server: {
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  },
});
