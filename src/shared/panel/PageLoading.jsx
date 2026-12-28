/** Shown for a moment while a page's code is downloaded. */
export default function PageLoading({ full = false }) {
  return (
    <div role="status" className={`flex items-center justify-center text-[13px] text-muted ${full ? "min-h-screen bg-canvas" : "h-40"}`}>
      Loading…
    </div>
  );
}
