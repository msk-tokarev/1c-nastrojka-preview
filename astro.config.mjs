import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const isProd = process.env.SITE_MODE === 'production';
const isLocalAudit = process.env.LOCAL_AUDIT === '1';

const site = isProd
  ? 'https://xn--1--8kca8bgsjrgdm.xn--p1ai'
  : isLocalAudit
    ? 'http://localhost:4333'
    : 'https://msk-tokarev.github.io';

const base = isProd || isLocalAudit ? '/' : '/1c-nastrojka-preview/';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  compressHTML: false,
  integrations: isProd ? [sitemap()] : [],
  vite: {
    plugins: [tailwindcss()],
  },
});
