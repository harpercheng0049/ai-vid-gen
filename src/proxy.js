import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isDashboard = createRouteMatcher(["/dashboard(.*)"]);
const handler = clerkMiddleware(async (auth, request) => {
  if (isDashboard(request)) await auth.protect();
  if (request.nextUrl.pathname.startsWith("/api/")) {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }
}, { signInUrl: "/sign-in", signUpUrl: "/sign-up" });
export default handler;
export const config = { matcher: ["/dashboard(.*)", "/sign-in(.*)", "/sign-up(.*)", "/api/(.*)"] };
