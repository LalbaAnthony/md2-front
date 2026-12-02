import { defineComponent, h } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import type { Router } from "vue-router";
import {
  CONVERTER_ROUTE_NAME,
  LEGAL_ROUTE_NAME,
  NOT_FOUND_ROUTE_NAME,
  PRIVACY_ROUTE_NAME,
} from "../../src/constants";

const PlaceholderView = defineComponent({
  name: "PlaceholderView",
  render: () => h("p", "Routed view"),
});

export const memoryRouter = async (path: string): Promise<Router> => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", name: CONVERTER_ROUTE_NAME, component: PlaceholderView },
      { path: "/legal", name: LEGAL_ROUTE_NAME, component: PlaceholderView },
      { path: "/privacy", name: PRIVACY_ROUTE_NAME, component: PlaceholderView },
      { path: "/:pathMatch(.*)*", name: NOT_FOUND_ROUTE_NAME, component: PlaceholderView },
    ],
  });
  await router.push(path);
  await router.isReady();
  return router;
};
