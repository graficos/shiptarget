---
title: API reference
description: Endpoints, parameters, response types and status codes for the ShipTarget API.
section: API
order: 35
---

ShipTarget exposes a small HTTP API at <https://shiptarget.graficos.net>. The feed and read
endpoints accept `GET`. The waitlist endpoint accepts `POST`. No authentication is required.

This page renders the [OpenAPI 3.1 description](/openapi.json). The same document is available to
import into API tools or to generate a client. Responses are JSON unless a feed format is requested.
Errors return an `error` message and, when fields fail validation, an `errors` list that names each
bad field.

<ApiReference />
