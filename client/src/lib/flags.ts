/**
 * Show the demo credentials panel on the login page.
 * Visible in local development and tests. Hidden in production builds unless
 * VITE_SHOW_DEMO_CREDENTIALS is set to "true" at build time.
 */
export const SHOW_DEMO_CREDENTIALS =
  import.meta.env.DEV || import.meta.env.VITE_SHOW_DEMO_CREDENTIALS === "true";
