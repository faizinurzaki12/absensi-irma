import { createApp } from "vue";
import App from "./App.vue";
import router from "./router/index.js";
import "./styles/style.css";
import "./scripts/button-feedback.js";
import { pasangAplikasi } from "./composables/useAplikasi.js";

pasangAplikasi();
createApp(App).use(router).mount("#app");
