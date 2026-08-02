import type { NirmalaConfig } from "nirmala/config";

/**
 * Contoh konfigurasi Nirmala.
 *
 * Salin file ini ke `nirmala.config.ts` dan modifikasi sesuai kebutuhan.
 * Hapus file ini jika tidak menggunakan konfigurasi custom.
 */
export default {
  // Port untuk production server (default: 3000)
  port: 3000,

  // Port untuk dev server (default: 5173)
  devPort: 5173,

  // HTTPS di dev server (default: true)
  https: true,

  // Custom Vite aliases
  alias: {
    // "@components": "./src/components",
  },

  // Plugin Nirmala
  plugins: [
    // {
    //   name: "my-plugin",
    //   vitePlugins: () => [myVitePlugin()],
    //   beforeBuild: () => console.log("Building..."),
    //   afterBuild: () => console.log("Build done!"),
    // },
  ],
} satisfies NirmalaConfig;
