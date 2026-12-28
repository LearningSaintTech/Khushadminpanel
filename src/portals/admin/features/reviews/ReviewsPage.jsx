import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Loader2, MessageSquare, Star } from "lucide-react";
import { deleteReview, getItemsWithSkus, getReviews, getReviewStats, updateReview } from "./reviewsApi";
import {
  DeleteAction,
  EditAction,
  IconAction,
  ListBar,
  ListError,
  PageBar,
  RowActions,
  TableMessage,
  Thumb,
} from "../../../../shared/ui/ListBar";
import { ListWithPanel } from "../../../../shared/ui/RecordPanel";
import { rowPanelProps } from "../../../../shared/ui/rowPanel";
import { PanelSection, SidePanel } from "../../../../shared/ui/SidePanel";
import { Button, Field, Modal, Textarea } from "../../../../shared/ui/ui";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";

const REVIEWER_TYPES = { guest: "Guest", fake: "Fake profile", user: "Registered user" };
const STARS = [5, 4, 3, 2, 1];
const errorText = (err, fallback) => (typeof err === "string" ? err : err?.message) || fallback;
const idOf = (item) => String(item?.itemId ?? "");
const plural = (n) => `${n} review${n === 1 ? "" : "s"}`;

function reviewerType(review) {
  if (review.reviewerType === "guest" || review.isGuestReviewer) return "guest";
  if (review.reviewerType === "fake" || review.isFakeReviewer) return "fake";
  return "user";
}

const reviewerName = (review) =>
  review.reviewerName || review.name || (reviewerType(review) === "guest" ? "Guest" : "Customer");

function reviewDate(value) {
  const date = new Date(value || NaN);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function Stars({ value }) {
  const filled = Math.round(Number(value) || 0);
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${filled} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={14} className={n <= filled ? "fill-amber-400 text-amber-400" : "text-stone-300"} />
      ))}
    </span>
  );
}

async function loadReviews(itemId) {
  const all = [];
  for (let page = 1; ; page += 1) {
    const res = await getReviews(itemId, page, 200);
    const list = res?.data?.reviews || [];
    all.push(...list);
    if (list.length < 200 || page >= (Number(res?.data?.pagination?.totalPages) || 1)) return all;
  }
}

function EditReview({ review, onClose, onSaved }) {
  const [rating, setRating] = useState(Number(review.rating) || 5);
  const [description, setDescription] = useState(review.description || "");
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await updateReview(review._id, { rating, description, files });
      if (!res?.success) throw new Error(res?.message);
      toast.success("Review saved");
      onSaved();
    } catch (err) {
      toast.error(errorText(err, "Could not save the review"));
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Edit review"
      description={[reviewerName(review), REVIEWER_TYPES[reviewerType(review)], review.email].filter(Boolean).join(", ")}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="edit-review" loading={saving}>Save</Button>
        </>
      }
    >
      <form id="edit-review" onSubmit={save} className="space-y-3">
        <Field label="Rating">
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} star${n === 1 ? "" : "s"}`} aria-pressed={n === rating}>
                <Star size={26} className={n <= rating ? "fill-amber-400 text-amber-400" : "text-stone-300"} />
              </button>
            ))}
          </div>
        </Field>
        <Field label="Comment" htmlFor="review-text">
          <Textarea id="review-text" rows={4} value={description} onChange={(event) => setDescription(event.target.value)} />
        </Field>
        <Field label="New pictures" htmlFor="review-files" hint="Up to 5. New pictures replace the old ones.">
          <input
            id="review-files"
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => setFiles(Array.from(event.target.files || []).slice(0, 5))}
            className="w-full text-[13px]"
          />
        </Field>
      </form>
    </Modal>
  );
}

/** One product's reviews. `onChanged` runs after an edit or delete. */
function ReviewsPanel({ item, stats, onClose, onChanged }) {
  const itemId = idOf(item);
  const [reviews, setReviews] = useState(null);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    try {
      setReviews(await loadReviews(itemId));
    } catch (err) {
      toast.error(errorText(err, "Could not load the reviews"));
      setReviews([]);
    }
  }, [itemId]);

  useEffect(() => {
    load();
  }, [load]);

  const changed = () => {
    load();
    onChanged(itemId);
  };

  const remove = async (review) => {
    if (!window.confirm("Delete this review permanently?")) return;
    try {
      const res = await deleteReview(review._id);
      if (!res?.success) throw new Error(res?.message);
      toast.success("Review deleted");
      changed();
    } catch (err) {
      toast.error(errorText(err, "Could not delete the review"));
    }
  };

  const most = Math.max(1, ...Object.values(stats?.distribution || {}));
  return (
    <SidePanel title={item.name || "Product"} subtitle={item.productId} onClose={onClose}>
      {stats?.totalReviews ? (
        <PanelSection title="Rating">
          <p className="flex items-center gap-2 text-[13px]">
            <Stars value={stats.averageRating} />
            <b>{Number(stats.averageRating || 0).toFixed(1)}</b>
            <span className="text-muted">{plural(stats.totalReviews)}</span>
          </p>
          {STARS.map((star) => {
            const count = stats.distribution?.[star] || 0;
            return (
              <div key={star} className="flex items-center gap-2 text-[12px] tabular-nums">
                <span className="w-10 text-muted">{star} star</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-canvas-muted">
                  <span className="block h-full rounded-full bg-amber-400" style={{ width: `${(count / most) * 100}%` }} />
                </span>
                <span className="w-6 text-right">{count}</span>
              </div>
            );
          })}
        </PanelSection>
      ) : null}
      <PanelSection title="Reviews">
        {!reviews ? (
          <Loader2 className="mx-auto h-4 w-4 animate-spin text-brand-600" aria-label="Loading" />
        ) : !reviews.length ? (
          <p className="text-[13px] text-muted">No reviews for this product yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {reviews.map((review) => (
              <li key={review._id} className="space-y-1 py-2.5 first:pt-0">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-ink">{reviewerName(review)}</p>
                    <p className="text-[12px] text-muted">{REVIEWER_TYPES[reviewerType(review)]}, {reviewDate(review.createdAt)}</p>
                    {review.email || review.phoneNumber ? (
                      <p className="text-[12px] break-words text-muted">
                        {[review.email, review.phoneNumber && `${review.countryCode || ""}${review.phoneNumber}`].filter(Boolean).join(", ")}
                      </p>
                    ) : null}
                  </div>
                  <RowActions>
                    <EditAction label="Edit review" onClick={() => setEditing(review)} />
                    <DeleteAction label="Delete review" onClick={() => remove(review)} />
                  </RowActions>
                </div>
                <Stars value={review.rating} />
                {review.description ? <p className="text-[13px] leading-5 break-words whitespace-pre-wrap text-ink">{review.description}</p> : null}
                {review.images?.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {review.images.map((image, index) => (
                      <Thumb key={image?.key || image?.imageKey || index} src={image?.url || image?.imageUrl} name="Review picture" />
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </PanelSection>
      {editing ? (
        <EditReview
          review={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            changed();
          }}
        />
      ) : null}
    </SidePanel>
  );
}

export default function Reviews() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  /** Rating per product id; null = could not be loaded. */
  const [stats, setStats] = useState({});
  const [open, setOpen] = useState(null);
  const [query, setQuery] = useState({ page: 1, limit: 20, search: "" });
  const change = (values) => {
    setOpen(null);
    setLoading(true);
    setQuery((prev) => ({ ...prev, page: 1, ...values }));
  };

  useEffect(() => {
    let current = true;
    getItemsWithSkus(query.page, query.limit, query.search)
      .then((res) => {
        if (!current) return;
        if (!res?.success) throw new Error(res?.message);
        setRows(res.data?.items || []);
        setTotal(res.data?.pagination?.total ?? 0);
        setError("");
      })
      .catch((err) => current && setError(errorText(err, "Failed to load products")))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [query]);

  const loadStats = useCallback(async (...ids) => {
    const found = await getReviewStats(ids).then((res) => (res?.success ? res.data : {}), () => ({}));
    setStats((prev) => ({ ...prev, ...Object.fromEntries(ids.map((id) => [id, found[id] || null])) }));
  }, []);

  useEffect(() => {
    const ids = rows.map(idOf).filter(Boolean);
    if (ids.length) loadStats(...ids);
  }, [rows, loadStats]);

  const openId = idOf(open);
  return (
    <div className="text-stone-900">
      <ListBar title="Product reviews" search={{ value: query.search, placeholder: "Search product name, ID or SKU", onSearch: (search) => change({ search }), live: true }} />
      <ListError>{error}</ListError>
      <ListWithPanel panel={open ? <ReviewsPanel key={openId} item={open} stats={stats[openId]} onClose={() => setOpen(null)} onChanged={loadStats} /> : null}>
        <div className={tableScrollShell}>
          <table className="w-full min-w-[560px] text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Product</th>
                <th className={thClass}>Product ID</th>
                <th className={thClass}>Rating</th>
                <th className={thClass}>Reviews</th>
                <th className={`${thClass} w-20 text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {loading || !rows.length ? (
                <TableMessage columns={5} loading={loading}>{query.search ? "No product matches your search." : "No products yet."}</TableMessage>
              ) : (
                rows.map((item) => {
                  const id = idOf(item);
                  const rating = stats[id];
                  const count = rating?.totalReviews || 0;
                  const toggle = () => setOpen(openId === id ? null : item);
                  return (
                    <tr key={id} {...rowPanelProps({ open: openId === id, onToggle: toggle, label: `Reviews of ${item.name}` })}>
                      <td className="font-medium text-stone-900">{item.name || "—"}</td>
                      <td className="text-stone-600">{item.productId || "—"}</td>
                      <td>
                        {count ? (
                          <span className="inline-flex items-center gap-1.5"><Stars value={rating.averageRating} /> {Number(rating.averageRating || 0).toFixed(1)}</span>
                        ) : (
                          <span className="text-stone-500">{rating === undefined ? "…" : "—"}</span>
                        )}
                      </td>
                      <td className="text-stone-600">{rating ? (count ? plural(count) : "None yet") : rating === null ? "Could not load" : "…"}</td>
                      <td>
                        <RowActions>
                          <IconAction icon={MessageSquare} label="See reviews" onClick={(event) => { event.stopPropagation(); toggle(); }} />
                        </RowActions>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </ListWithPanel>
      <PageBar page={query.page} limit={query.limit} total={total} loading={loading} noun="products" onPage={(page) => change({ page })} onLimit={(limit) => change({ limit })} />
    </div>
  );
}
