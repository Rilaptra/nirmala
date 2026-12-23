import type { NirmalaConfig } from "nirmala/config";

export default {
  mode: "bun",
  devPort: 5173,
  port: 3000,
  compile: {
    native: true,
  },
} satisfies NirmalaConfig;
