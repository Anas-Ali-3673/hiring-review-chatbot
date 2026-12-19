import { NextResponse, type NextRequest } from "next/server";

/**
 * A hosted copy holds candidate data, so it can be put behind one shared
 * password by setting APP_PASSWORD. Without it (a local run) nothing is asked.
 * Any user name is accepted; only the password is checked.
 */
export function proxy(request: NextRequest) {
  const password = process.env.APP_PASSWORD;
  if (!password) return NextResponse.next();

  const [scheme, encoded] = (request.headers.get("authorization") ?? "").split(" ");
  if (scheme === "Basic" && encoded) {
    const decoded = atob(encoded);
    if (decoded.slice(decoded.indexOf(":") + 1) === password) return NextResponse.next();
  }
  return new NextResponse("Enter the password to open the review workspace.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Hiring Review", charset="UTF-8"' },
  });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
