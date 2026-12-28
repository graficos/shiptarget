import { expect, test } from "vite-plus/test";
import { allowedR2Key } from "../src/r2-paths.ts";

test("gateway allows only the marker and snapshot keys", () => {
  expect(allowedR2Key("/state/latest-content-hash")).toBe("state/latest-content-hash");
  expect(allowedR2Key("/snapshots/v1/20261228-031700000Z-abc123.json")).toBe(
    "snapshots/v1/20261228-031700000Z-abc123.json",
  );
  expect(allowedR2Key("/snapshots/v1/../state/other")).toBeNull();
  expect(allowedR2Key("/snapshots/v1/nested/file.json")).toBeNull();
  expect(allowedR2Key("/snapshots/v1/file.txt")).toBeNull();
  expect(allowedR2Key("/state/other")).toBeNull();
  expect(allowedR2Key("/")).toBeNull();
});
