import { describe, expect, it } from "vitest";
import { parseTags, sanitizeLine, sanitizeMultiline, slugify } from "@/lib/sanitize";
import { safeNext } from "@/lib/utils";
import { canDownload } from "@/features/images/permissions";
import { parseFilters } from "@/features/images/filters";
import { registerSchema } from "@/features/auth/schemas";
import { rateLimit } from "@/lib/rate-limit";

describe("sanitize", () => {
  it("elimina HTML y controla espacios", () => {
    expect(sanitizeLine("  <script>alert(1)</script>Hola   mundo ")).toBe("alert(1)Hola mundo");
    expect(sanitizeMultiline("a\r\n\n\n\nb")).toBe("a\n\nb");
  });
  it("slugify y parseTags", () => {
    expect(slugify("Montaña Azul!")).toBe("montana-azul");
    expect(parseTags("Paisaje, paisaje, <b>Mar</b>").map((t) => t.slug)).toEqual(["paisaje", "mar"]);
  });
});

describe("safeNext", () => {
  it("bloquea open redirects", () => {
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("https://evil.com")).toBe("/");
    expect(safeNext("/images/1")).toBe("/images/1");
  });
});

describe("canDownload", () => {
  const base = { user_id: "owner", status: "published" as const };
  it("respeta permisos", () => {
    expect(canDownload({ ...base, download_permission: "public" }, null)).toBe("ok");
    expect(canDownload({ ...base, download_permission: "authenticated" }, null)).toBe("login");
    expect(canDownload({ ...base, download_permission: "owner" }, { id: "x", role_id: 1 })).toBe("forbidden");
    expect(canDownload({ ...base, download_permission: "owner" }, { id: "owner", role_id: 1 })).toBe("ok");
    expect(canDownload({ ...base, download_permission: "owner" }, { id: "mod", role_id: 2 })).toBe("ok");
    expect(canDownload({ ...base, status: "hidden", download_permission: "public" }, { id: "x", role_id: 1 })).toBe("forbidden");
  });
});

describe("parseFilters", () => {
  it("acota página y valida orden", () => {
    const f = parseFilters({ page: "99999", sort: "hack", from: "2024-01-01", to: "nope" });
    expect(f.page).toBe(500);
    expect(f.sort).toBe("recent");
    expect(f.from).toBe("2024-01-01");
    expect(f.to).toBeUndefined();
  });
});

describe("registerSchema", () => {
  it("valida contraseña y coincidencia", () => {
    const ok = { email: "a@b.co", username: "Foo_1", password: "Abcdefg1", confirm: "Abcdefg1" };
    expect(registerSchema.safeParse(ok).success).toBe(true);
    expect(registerSchema.safeParse({ ...ok, password: "abc", confirm: "abc" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...ok, confirm: "otra" }).success).toBe(false);
  });
});

describe("rateLimit", () => {
  it("bloquea tras el límite", () => {
    const k = `t:${Math.random()}`;
    expect(rateLimit(k, 2, 1000).ok).toBe(true);
    expect(rateLimit(k, 2, 1000).ok).toBe(true);
    expect(rateLimit(k, 2, 1000).ok).toBe(false);
  });
});
