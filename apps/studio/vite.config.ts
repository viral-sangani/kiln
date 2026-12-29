import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";

export default defineConfig({
  plugins: [tailwind()],
  build: {
    target: "es2022",
    assetsInlineLimit: 32000,
    license: true,
    rolldownOptions: {
      onLog(level, log, next) {
        if (log.code !== "MODULE_LEVEL_DIRECTIVE") next(level, log);
      },
      output: {
        codeSplitting: {
          groups: [
            { name: "react", test: /node_modules\/(?:react-dom|react|scheduler)\// },
            { name: "motion", test: /node_modules\/(?:framer-motion|motion-dom|motion-utils)\// },
            { name: "kiln", test: /packages\/kiln\/dist\/themes\/porcelain\/components/ },
          ],
        },
      },
    },
  },
});
