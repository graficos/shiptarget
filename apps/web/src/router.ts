import { createRouter, createWebHistory } from "vue-router";
import HomePage from "./pages/HomePage.vue";
import DocsPage from "./pages/DocsPage.vue";
import WaitlistPage from "./pages/WaitlistPage.vue";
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
      meta: { title: "ShipTarget: browser feature readiness and change feeds" },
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
      path: "/waitlist",
      name: "waitlist",
      component: WaitlistPage,
      meta: { title: "Hosted waitlist for companies: ShipTarget" },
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
