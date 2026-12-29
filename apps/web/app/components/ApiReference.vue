<script setup lang="ts">
import openapi from "../data/openapi.json";
import { buildApiReference, schemaAnchor, type OpenApiDocument } from "../lib/openapi.ts";

const api = buildApiReference(openapi as unknown as OpenApiDocument);

function schemaHref(name: string | undefined): string {
  return name ? `#${schemaAnchor(name)}` : "#schemas";
}

function statusKind(status: string): string {
  if (status.startsWith("2")) return "2xx";
  if (status.startsWith("3")) return "3xx";
  if (status.startsWith("4")) return "4xx";
  if (status.startsWith("5")) return "5xx";
  return "other";
}
</script>

<template>
  <nav class="api-summary" aria-label="API endpoints">
    <h2>Endpoints</h2>
    <ul>
      <li v-for="operation in api.operations" :key="operation.id">
        <a :href="`#${operation.anchor}`">
          <span class="api-method" :class="`api-method--${operation.method}`">
            {{ operation.method.toUpperCase() }}
          </span>
          <code>{{ operation.path }}</code>
          <span class="api-summary__title">{{ operation.summary }}</span>
        </a>
      </li>
    </ul>
    <p class="api-summary__more">
      <a href="#schemas">Jump to schemas</a>
    </p>
  </nav>

  <section v-for="tag in api.tags" :key="tag.name" class="api-tag">
    <h2 :id="tag.anchor">{{ tag.name }}</h2>
    <p v-if="tag.description" class="api-tag__description">{{ tag.description }}</p>

    <article v-for="operation in tag.operations" :key="operation.id" class="api-operation">
      <h3 :id="operation.anchor" class="api-operation__title">
        <span class="api-method" :class="`api-method--${operation.method}`">
          {{ operation.method.toUpperCase() }}
        </span>
        <code>{{ operation.path }}</code>
      </h3>
      <p class="api-operation__summary">
        <strong>{{ operation.summary }}.</strong>
        {{ operation.description }}
      </p>

      <template v-if="operation.parameters.length > 0">
        <h4 class="api-subtitle">Parameters</h4>
        <div class="api-table-wrap">
          <table class="api-table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">In</th>
                <th scope="col">Type</th>
                <th scope="col">Required</th>
                <th scope="col">Default</th>
                <th scope="col">Description</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="parameter in operation.parameters" :key="parameter.name">
                <td><code>{{ parameter.name }}</code></td>
                <td>{{ parameter.location }}</td>
                <td><code>{{ parameter.type }}</code></td>
                <td>{{ parameter.required ? "Yes" : "No" }}</td>
                <td>
                  <code v-if="parameter.default !== undefined">{{ parameter.default }}</code>
                  <span v-else class="api-muted">None</span>
                </td>
                <td>{{ parameter.description }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <template v-if="operation.requestBody">
        <h4 class="api-subtitle">
          Request body
          <span class="api-subtitle__note">
            {{ operation.requestBody.required ? "required" : "optional" }}
          </span>
        </h4>
        <p v-if="operation.requestBody.description" class="api-note">
          {{ operation.requestBody.description }}
        </p>
        <p v-for="body in operation.requestBody.bodies" :key="body.mediaType" class="api-media">
          <code>{{ body.mediaType }}</code>
          <span aria-hidden="true">→</span>
          <a v-if="body.ref" :href="schemaHref(body.ref)"><code>{{ body.type }}</code></a>
          <code v-else>{{ body.type }}</code>
        </p>
        <div v-if="operation.requestBody.fields.length > 0" class="api-table-wrap">
          <table class="api-table">
            <thead>
              <tr>
                <th scope="col">Field</th>
                <th scope="col">Type</th>
                <th scope="col">Required</th>
                <th scope="col">Description</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="field in operation.requestBody.fields" :key="field.name">
                <td><code>{{ field.name }}</code></td>
                <td>
                  <a v-if="field.ref" :href="schemaHref(field.ref)"
                    ><code>{{ field.type }}</code></a
                  >
                  <code v-else>{{ field.type }}</code>
                </td>
                <td>{{ field.required ? "Yes" : "No" }}</td>
                <td>{{ field.description }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <template v-if="operation.responses.length > 0">
        <h4 class="api-subtitle">Responses</h4>
        <div class="api-responses">
          <div v-for="response in operation.responses" :key="response.status" class="api-response">
            <div class="api-response__head">
              <span class="api-status" :class="`api-status--${statusKind(response.status)}`">
                {{ response.status }}
              </span>
              <p class="api-response__description">{{ response.description }}</p>
            </div>
            <dl v-if="response.headers.length > 0" class="api-response__headers">
              <div v-for="header in response.headers" :key="header.name">
                <dt><code>{{ header.name }}</code></dt>
                <dd>{{ header.description }}</dd>
              </div>
            </dl>
            <p v-for="body in response.bodies" :key="body.mediaType" class="api-media">
              <code>{{ body.mediaType }}</code>
              <span aria-hidden="true">→</span>
              <a v-if="body.ref" :href="schemaHref(body.ref)"><code>{{ body.type }}</code></a>
              <code v-else>{{ body.type }}</code>
              <span v-if="body.description" class="api-media__note">{{ body.description }}</span>
            </p>
          </div>
        </div>
      </template>
    </article>
  </section>

  <section id="schemas" class="api-schemas" aria-labelledby="schemas-title">
    <h2 id="schemas-title">Schemas</h2>
    <p class="api-tag__description">Reusable object shapes referenced by the operations above.</p>
    <article v-for="schema in api.schemas" :key="schema.name" class="api-schema">
      <h3 :id="schema.anchor">{{ schema.name }}</h3>
      <p v-if="schema.description" class="api-schema__description">{{ schema.description }}</p>
      <p v-if="schema.mapValues" class="api-schema__map">
        Map values:
        <a v-if="schema.mapValues.ref" :href="schemaHref(schema.mapValues.ref)">
          <code>{{ schema.mapValues.type }}</code>
        </a>
        <code v-else>{{ schema.mapValues.type }}</code>
      </p>
      <div v-if="schema.fields.length > 0" class="api-table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th scope="col">Field</th>
              <th scope="col">Type</th>
              <th scope="col">Required</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="field in schema.fields" :key="field.name">
              <td><code>{{ field.name }}</code></td>
              <td>
                <a v-if="field.ref" :href="schemaHref(field.ref)"><code>{{ field.type }}</code></a>
                <code v-else>{{ field.type }}</code>
              </td>
              <td>{{ field.required ? "Yes" : "No" }}</td>
              <td>{{ field.description }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="!schema.mapValues && schema.fields.length === 0" class="api-schema__type">
        <code>{{ schema.type }}</code>
      </p>
    </article>
  </section>
</template>
