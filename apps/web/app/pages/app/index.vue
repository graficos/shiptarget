<script setup lang="ts">
import AppLayout from "../../components/AppLayout.vue";
import InspectorTool from "../../components/InspectorTool.vue";
import { absoluteUrl } from "../../lib/seo.ts";

definePageMeta({ layout: "app" });

const title = "Inspector: check a web feature against your browser target | ShipTarget";
const description =
  "Choose a Browserslist target, region and device, then see whether a web feature is safe to ship today.";

useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogType: "website" });
useHead({
  link: [{ rel: "canonical", href: absoluteUrl("/app") }],
  meta: [{ name: "robots", content: "noindex, follow" }],
});
</script>

<template>
  <AppLayout>
    <InspectorTool />
  </AppLayout>
</template>
