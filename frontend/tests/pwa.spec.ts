import { test, expect } from "@playwright/test";

test("PWA manifest, icons, service worker headers and offline fallback are valid", async ({
  page,
  request,
}) => {
  const manifestRes = await request.get("/manifest.webmanifest");
  expect(manifestRes.status()).toBe(200);
  const manifest = await manifestRes.json();
  expect(manifest.name).toBe("Mastercota");
  expect(manifest.display).toBe("standalone");
  expect(manifest.theme_color).toBe("#143268");
  expect(Array.isArray(manifest.icons)).toBe(true);
  expect(manifest.icons.length).toBeGreaterThanOrEqual(4);

  for (const icon of manifest.icons as Array<{ src: string }>) {
    const iconRes = await request.get(icon.src);
    expect(iconRes.status()).toBe(200);
  }

  const swRes = await request.get("/sw.js");
  expect(swRes.status()).toBe(200);
  expect(swRes.headers()["service-worker-allowed"]).toBe("/");
  expect(swRes.headers()["cache-control"]).toContain("no-cache");

  await page.goto("/offline");
  await expect(
    page.getByRole("heading", { name: "Vous êtes hors ligne" })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Réessayer" })
  ).toBeVisible();
});
