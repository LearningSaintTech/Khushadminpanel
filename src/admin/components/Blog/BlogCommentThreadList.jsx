import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import { deleteBlogCommentAdmin, getBlogCommentsAdmin, hideBlogComment } from "../../apis/BlogApi";
import { btnIconDelete, btnIconEdit } from "../Section/sectionShared";
import { formatPublishDateTime } from "./blogStatus";

export function CommentStatus({ isHidden }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold ${
        isHidden ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"
      }`}
    >
      {isHidden ? "Hidden" : "Visible"}
    </span>
  );
}

/** Hide or restore, and delete, one comment. */
export function CommentActions({ comment, onChanged }) {
  const [busy, setBusy] = useState(false);
  const run = async (action, done, failed) => {
    setBusy(true);
    try {
      await action();
      toast.success(done);
      onChanged();
    } catch (error) {
      toast.error(error?.response?.data?.message || error?.message || failed);
    } finally {
      setBusy(false);
    }
  };
  const toggle = () =>
    run(
      () => hideBlogComment(comment.id, !comment.isHidden),
      comment.isHidden ? "Comment restored" : "Comment hidden",
      "Could not change the comment",
    );
  const remove = () => {
    if (!window.confirm("Delete this comment and its replies?")) return;
    run(() => deleteBlogCommentAdmin(comment.id), "Comment deleted", "Could not delete the comment");
  };
  const toggleLabel = comment.isHidden ? "Restore" : "Hide";

  return (
    <span className="inline-flex shrink-0 gap-1">
      <button type="button" onClick={toggle} disabled={busy} className={btnIconEdit} title={toggleLabel} aria-label={toggleLabel}>
        {comment.isHidden ? <Eye size={13} /> : <EyeOff size={13} />}
      </button>
      <button type="button" onClick={remove} disabled={busy} className={btnIconDelete} title="Delete" aria-label="Delete">
        <Trash2 size={13} />
      </button>
    </span>
  );
}

const LIMIT = 100;

/** The newest comments and replies of one post, as plain rows. */
export default function BlogCommentThreadList({ blogId }) {
  const [comments, setComments] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const response = await getBlogCommentsAdmin(1, LIMIT, "", blogId);
      const payload = response?.data?.data || response?.data || {};
      const list = Array.isArray(payload.comments) ? payload.comments : [];
      setComments(list);
      setTotal(payload.pagination?.total ?? list.length);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Could not load the comments.");
    } finally {
      setLoading(false);
    }
  }, [blogId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || error || !comments.length) {
    return (
      <p className={`text-[13px] ${error ? "text-danger" : "text-stone-500"}`}>
        {loading ? "Loading comments…" : error || "No comments on this post yet."}
      </p>
    );
  }

  return (
    <>
      <ul className="divide-y divide-border/60">
        {comments.map((comment) => (
          <li key={comment.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-stone-500">
                <span className="font-semibold text-stone-900">{comment.user?.name || "User"}</span>
                {formatPublishDateTime(comment.createdAt)}
                <CommentStatus isHidden={comment.isHidden} />
                {comment.likeCount ?? 0} likes
              </p>
              <p className="mt-1 break-words text-[13px] text-stone-800">{comment.text}</p>
              {comment.parentText ? (
                <p className="mt-0.5 line-clamp-1 text-[12px] text-stone-500">Reply to: {comment.parentText}</p>
              ) : null}
            </div>
            <CommentActions comment={comment} onChanged={load} />
          </li>
        ))}
      </ul>
      {total > comments.length ? (
        <p className="mt-2 text-[12px] text-stone-500">
          Showing the newest {comments.length} of {total}. Use All comments to see the rest.
        </p>
      ) : null}
    </>
  );
}
