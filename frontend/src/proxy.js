import { NextResponse } from "next/server";

const AUTH_COOKIE = "gp_auth";

/**
 * Redirect unauthenticated requests on app routes directly on the server
 * so first-time visitors do not download Dashboard bundles before reaching /auth.
 */
export function proxy(request) {
  const { pathname } = request.nextUrl;

  if (pathname === "/auth" || pathname.startsWith("/auth/")) {
    return NextResponse.next();
  }

  const hasSessionCookie = Boolean(request.cookies.get(AUTH_COOKIE)?.value);
  if (!hasSessionCookie) {
    const loginUrl = new URL("/auth", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - api routes
     * - public files with extensions (png, jpg, svg, ico, css, js, woff2, etc.)
     */
    "/((?!_next/static|_next/image|api/|.*\\.[^/]+$).*)",
  ],
};
