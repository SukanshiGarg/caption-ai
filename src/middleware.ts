import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/captions(.*)",
  "/profile(.*)",
  "/settings(.*)",
  "/knowledge-bank(.*)",
  "/api/generate(.*)",
  "/api/profile(.*)",
  "/api/knowledge-bank(.*)",
  "/api/drafts(.*)",
  "/api/settings(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};
