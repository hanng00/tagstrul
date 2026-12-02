import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router"],
          "vendor-ui": ["lucide-react", "clsx", "tailwind-merge"],
          "vendor-aws": ["@aws-sdk/client-cognito-identity-provider"],
          "vendor-analytics": ["posthog-js"],
          "vendor-radix": ["radix-ui", "vaul"],
          "vendor-query": ["@tanstack/react-query"],
        },
      },
    },
  },
})
