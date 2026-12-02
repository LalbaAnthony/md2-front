import { createPinia } from "pinia";
import { createApp, h } from "vue";
import App from "./App.vue";
import { appConfigResult } from "./config";
import { createAppRouter } from "./router";
import { useAppearanceStore } from "./stores/appearance";
import { useCatalogueStore } from "./stores/catalogue";
import { useDocumentStore } from "./stores/document";
import "./styles/main.css";

const MOUNT_SELECTOR = "#app";
const MISCONFIGURED_MESSAGE = "This build is misconfigured.";

const mountMisconfiguredScreen = (): void => {
  createApp({
    render: () =>
      h("main", { class: "flex min-h-dvh items-center justify-center p-4" }, [
        h("h1", { class: "text-xl font-semibold" }, MISCONFIGURED_MESSAGE),
      ]),
  }).mount(MOUNT_SELECTOR);
};

const mountApplication = (): void => {
  const app = createApp(App);
  const pinia = createPinia();
  app.use(pinia);
  app.use(createAppRouter());

  useAppearanceStore(pinia);
  const documentStore = useDocumentStore(pinia);
  documentStore.restore();
  documentStore.startAutosave();
  void useCatalogueStore(pinia).load({ announce: true });

  app.mount(MOUNT_SELECTOR);
};

if (appConfigResult.ok) {
  mountApplication();
} else {
  mountMisconfiguredScreen();
}
