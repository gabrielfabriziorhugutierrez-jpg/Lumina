import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { rateLimit } from "@/lib/rate-limit";

const PROTECTED = ["/upload", "/profile", "/collections", "/favorites", "/admin"];
const AUTH_PAGES = ["/login", "/register", "/forgot-password"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const mutating = !["GET", "HEAD", "OPTIONS"].includes(request.method);

  // CSRF: las peticiones que mutan deben provenir del mismo origen
  // (los Server Actions de Next ya validan Origin; esto cubre las API routes).
  if (mutating) {
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== request.headers.get("host")) {
      return NextResponse.json({ error: "Origen no permitido" }, { status: 403 });
    }
  }

  // Rate limiting
  const rule = mutating ? { key: "mut", limit: 40 } : pathname.startsWith("/api/") ? { key: "api", limit: 120 } : null;
  if (rule) {
    const rl = rateLimit(`${ip}:${rule.key}`, rule.limit, 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Demasiadas solicitudes. Inténtalo de nuevo en unos segundos." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfter) } },
      );
    }
  }

  const { response, user } = await updateSession(request);

  const redirectTo = (url: URL) => {
    const res = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (!user && PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + request.nextUrl.search);
    return redirectTo(url);
  }
  if (user && AUTH_PAGES.includes(pathname)) return redirectTo(new URL("/", request.url));

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
