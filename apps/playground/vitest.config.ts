import { mergeConfig } from "vite";
import { defineConfig } from "vitest/config";
import viteConfig from "./vite.config.ts";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      setupFiles: ["./test/setup.ts"],
      css: false,
      // Only to end a test that hangs. Slow is not wrong: on a busy computer a page of demos can take a minute.
      testTimeout: 60_000,
      hookTimeout: 60_000,
    },
  }),
);
