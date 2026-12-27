import { defineConfig } from 'astro/config';
import partytown from "@astrojs/partytown";

// https://astro.build/config
export default defineConfig({
  site: "https://mtane0412.me",
  integrations: [partytown({
    config: {
      forward: ['dataLayer.push'],
    },
  })]
});