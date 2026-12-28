import "@graficos/g-theme/style.css";
import "@graficos/g-tag/style.css";
import "@graficos/g-theme-switcher/style.css";
import "@graficos/g-card/style.css";
import { createApp } from "vue";
import App from "./App.vue";
import { router } from "./router.ts";
import "./styles/theme.css";
import "./styles/home.css";

createApp(App).use(router).mount("#app");
