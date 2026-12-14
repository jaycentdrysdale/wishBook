/** Dev tools (/dev/mail and demo data) are on locally, and off in production unless ENABLE_DEV_TOOLS=true. */
export function devToolsEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ENABLE_DEV_TOOLS === "true";
}
