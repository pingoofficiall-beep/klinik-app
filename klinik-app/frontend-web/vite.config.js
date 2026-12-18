import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dengan Docker: semua /api diteruskan ke gateway (VITE_PROXY_TARGET).
// Tanpa Docker: tiap alamat diteruskan langsung ke service masing-masing.
const gateway = process.env.VITE_PROXY_TARGET;
const proxy = gateway
  ? { "/api": { target: gateway, changeOrigin: true }, "/uploads": { target: gateway, changeOrigin: true } }
  : {
      "/uploads": "http://localhost:4002",
      "/api/auth": "http://localhost:4001",
      "/api/specializations": "http://localhost:4002",
      "/api/doctors": "http://localhost:4002",
      "/api/settings": "http://localhost:4002",
      "/api/appointments": "http://localhost:4003",
      "/api/reviews": "http://localhost:4003",
      "/api/notifications": "http://localhost:4004",
    };

export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 5173, proxy },
});
