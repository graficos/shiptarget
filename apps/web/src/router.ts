import { createRouter, createWebHistory } from "vue-router";
import HomePage from "./pages/HomePage.vue";
import DocsPage from "./pages/DocsPage.vue";
import LegalPage from "./pages/LegalPage.vue";
import WaitlistPage from "./pages/WaitlistPage.vue";
import FeaturePage from "./pages/FeaturePage.vue";
import AppLayout from "./components/AppLayout.vue";
import InspectorTool from "./components/InspectorTool.vue";
import FallbacksTool from "./components/FallbacksTool.vue";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      name: "home",
      component: HomePage,
      meta: { title: "ShipTarget: know when a web feature is safe to ship" },
    },
    {
      path: "/app",
      component: AppLayout,
      meta: { layout: "app" },
      children: [
        {
          path: "",
          name: "inspector",
          component: InspectorTool,
          meta: { title: "Inspector: ShipTarget" },
        },
        {
          path: "fallbacks",
          name: "fallbacks",
          component: FallbacksTool,
          meta: { title: "Fallbacks and polyfills: ShipTarget" },
        },
      ],
    },
    {
      path: "/docs",
      name: "docs",
      component: DocsPage,
      meta: { title: "Docs: ShipTarget" },
    },
    {
      path: "/legal",
      name: "legal",
      component: LegalPage,
      meta: { title: "Legal and data notes: ShipTarget" },
    },
    {
      path: "/waitlist",
      name: "waitlist",
      component: WaitlistPage,
      meta: { title: "Waitlist: ShipTarget" },
    },
    {
      path: "/features/:id",
      name: "feature",
      component: FeaturePage,
      meta: { title: "Feature — ShipTarget" },
    },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.hash) return { el: to.hash, top: 88 };
    return { top: 0 };
  },
});

router.afterEach((to) => {
  const title = to.meta.title;
  if (typeof title === "string") document.title = title;
});
