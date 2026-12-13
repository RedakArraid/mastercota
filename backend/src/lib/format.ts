import { randomBytes } from "node:crypto";

export function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60)
    .replace(/-+$/g, "") || "cotisation";
  const suffix = randomBytes(3).toString("hex");
  return `${base}-${suffix}`;
}
