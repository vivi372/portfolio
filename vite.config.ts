import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const SHORT_ROUTES = ['k7x', 'm4p', 'v8n', 'r7k', 'r4m', 'r8n'];

function githubPagesShortRoutes(): Plugin {
  return {
    name: 'github-pages-short-routes',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const indexHtmlPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexHtmlPath)) return;

      const rootHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
      const nestedHtml = rootHtml.replace(/(['"(])\.\/assets\//g, '$1../assets/');

      for (const route of SHORT_ROUTES) {
        const routeDir = path.join(distDir, route);
        fs.mkdirSync(routeDir, { recursive: true });
        fs.writeFileSync(path.join(routeDir, 'index.html'), nestedHtml, 'utf-8');
      }

      fs.writeFileSync(path.join(distDir, '404.html'), rootHtml, 'utf-8');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), githubPagesShortRoutes()],
});
