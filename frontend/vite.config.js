import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), {name:'sonorum-studio-assets', configureServer(server){server.middlewares.use((req,res,next)=>{if((req.url||'').startsWith('/studio-engine/'))res.setHeader('Access-Control-Allow-Origin','*');next();});}}],
  server: { proxy: { '/api': { target: 'http://localhost:3333', changeOrigin: true } } }
});
