---
title: Roadmap
description: What is live, in Beta and planned for ShipTarget.
section: Project
order: 40
---

The homepage, feature reference, fallback reference, docs, search and change feed API are live. The
Inspector and the Notifications panel are in Beta. More tools are planned next to a CLI and static
analysis.

## Inspector and notifications

**Beta.** The Inspector covers all 1,244 features against three preset Baseline targets, four
regions and the `all`, `mobile` and `desktop` slices from a static 28 Dec 2026 snapshot. Every
feature page links to its Inspector result. The Notifications panel turns simple phrases into a
real feed URL and checks the live response. Its "Notify me when" parser uses local rules and reads
the same features, targets, regions and devices. The API accepts any Browserslist query and every
feature, region and device slice in the snapshot. Email and webhook delivery are planned for the
hosted plan.

## Release timeline

**Planned.** Browser releases, feature readiness transitions and filters for browser, OS or
device and region in one view.

## CLI and static analysis

**Planned.** The same checks in your terminal and CI. Scan a codebase to see which features your
own code uses, and get the same verdicts and notifications as the app. One engine serves the GUI,
the CLI and the feeds.

## Date-range diff

**Planned.** Compare two dates or releases and show the share of the audience each transition
unlocked. It uses the same engine as the feed events.

## Feature pages

**Live.** Generated browser support pages for all 1,244 features, reviewed fallback guidance for 12
curated features, area pages, docs and search. New features appear when a snapshot adds them.
Editorial guidance grows over time and is kept in Markdown files in the repository.

## Docs and AI tools

**Partially live.** The docs, feature reference, API reference, feed API and Markdown routes for
agents are available now. A home for the agent skill snippet and WebMCP tools is planned. Those
tools will query feature support, resolve Browserslist strings and compose feed URLs.

## Hosted plan

**In development.** Managed snapshots, saved and private watches, delivery by email or webhook,
custom usage data and support. Feeds are live today. The [waitlist](/waitlist) is open.
