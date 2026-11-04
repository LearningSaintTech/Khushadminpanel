/**
 * Draft / Scheduled / Published for a post. "Scheduled" = published with a publish date still in the
 * future: the app only shows it once that date arrives.
 */
export function getBlogStatus(post, now = new Date()) {
  if (!post?.isPublished) return { label: "Draft", className: "bg-amber-50 text-amber-700" };
  const publishedAt = post.publishedAt ? new Date(post.publishedAt) : null;
  if (publishedAt && publishedAt.getTime() > now.getTime()) {
    return { label: "Scheduled", className: "bg-sky-50 text-sky-700" };
  }
  return { label: "Published", className: "bg-emerald-50 text-emerald-700" };
}

/** "4 Nov 2026, 6:00 pm" in the admin's own time zone. */
export function formatPublishDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}
