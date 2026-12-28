import vue from "@vitejs/plugin-vue";
import Icons from "unplugin-icons/vite";
import { defineConfig } from "vite-plus";

export default defineConfig({
  plugins: [vue(), Icons({ compiler: "vue3" })],
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
