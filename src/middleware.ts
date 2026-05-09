import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const view = request.nextUrl.searchParams.get("view");
  if (request.nextUrl.pathname === "/" && view === "resources") {
    const destination = request.nextUrl.clone();
    destination.pathname = "/resources";
    destination.searchParams.delete("view");
    return NextResponse.redirect(destination);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/"],
};
