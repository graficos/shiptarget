<script setup lang="ts">
import AppLayout from "../../components/AppLayout.vue";
import InspectorTool from "../../components/InspectorTool.vue";
import { absoluteUrl } from "../../lib/seo.ts";

definePageMeta({ layout: "app" });

const title = "Inspector (Beta): check a web feature against your browser target | ShipTarget";
const description =
  "Beta Inspector: check all 1,244 web features against three preset Browserslist targets, four regions and three devices from a static snapshot.";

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
