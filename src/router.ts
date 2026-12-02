import { nextTick } from "vue";
import { createRouter, createWebHistory, START_LOCATION } from "vue-router";
import type { Router } from "vue-router";
import {
  CONVERTER_ROUTE_NAME,
  LEGAL_ROUTE_NAME,
  NOT_FOUND_ROUTE_NAME,
  PRIVACY_ROUTE_NAME,
} from "./constants";
import ConverterView from "./views/ConverterView.vue";

const focusViewHeading = (): void => {
  const heading = document.querySelector("h1");
  if (heading instanceof HTMLElement) {
    heading.focus();
  }
};

export const createAppRouter = (): Router => {
  const router = createRouter({
    history: createWebHistory(),
    routes: [
      {
        path: "/",
        name: CONVERTER_ROUTE_NAME,
        component: ConverterView,
        meta: { title: "md2" },
      },
      {
        path: "/legal",
        name: LEGAL_ROUTE_NAME,
        component: () => import("./views/LegalView.vue"),
        meta: { title: "Legal notice - md2" },
      },
      {
        path: "/privacy",
        name: PRIVACY_ROUTE_NAME,
        component: () => import("./views/PrivacyView.vue"),
        meta: { title: "Privacy - md2" },
      },
      {
        path: "/:pathMatch(.*)*",
        name: NOT_FOUND_ROUTE_NAME,
        component: () => import("./views/NotFoundView.vue"),
        meta: { title: "Page not found - md2" },
      },
    ],
  });

  router.afterEach((to, from, failure) => {
    if (failure !== undefined) {
      return;
    }
    document.title = to.meta.title;
    if (from === START_LOCATION) {
      return;
    }
    window.scrollTo({ top: 0, left: 0 });
    void nextTick(focusViewHeading);
  });

  return router;
};
