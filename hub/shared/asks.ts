/**
 * What the hub asks Meta to allow when somebody connects an Instagram or a Facebook Page. One list for both sides:
 * the sign-in (worker/connect/meta.ts) asks for exactly these, and Settings → App keys tells whoever makes the app
 * to switch exactly these on. Meta refuses a sign-in that asks for one that isn't switched on. From A to Z, as they are looked up.
 */
export const META_ASKS = {
  page: ["business_management", "pages_manage_engagement", "pages_manage_posts", "pages_read_engagement", "pages_read_user_content", "pages_show_list", "read_insights"],
  instagram: ["instagram_basic", "instagram_content_publish", "instagram_manage_comments", "instagram_manage_insights"],
} as const;
