/** A public page's menu depends on the session, so no shared cache may keep it. */
export const PUBLIC_PAGE_CACHE_HEADERS = {
  "Cache-Control": "private, no-cache",
  Vary: "Cookie",
};
