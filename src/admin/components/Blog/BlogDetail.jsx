import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2, MessageSquare, Pencil } from "lucide-react";
import { getBlogPostById } from "../../apis/BlogApi";
import { useAdminPanelBasePath } from "../../../context/AdminPanelBasePathContext";
import BlogCommentThreadList from "./BlogCommentThreadList";
import { formatPublishDateTime, getBlogStatus } from "./blogStatus";
import { Crumbs } from "../../ui/Crumbs";
import { btnOutline, btnPrimary } from "../Section/sectionShared";

/** One part of the card: its name on the left, its content on the right. */
function Part({ title, hint, children }) {
  return (
    <section className="p-3">
      <div className="box-head">
        <h2 className="text-xs font-semibold text-stone-900">{title}</h2>
        {hint ? <p className="mt-0.5 text-[12px] text-stone-500">{hint}</p> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function Facts({ items }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-[12px] text-stone-500">{label}</dt>
          <dd className="mt-0.5 break-words text-[13px] font-medium text-stone-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function BlogDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const basePath = useAdminPanelBasePath();
  const ap = (suffix) =>
    `${basePath}/${String(suffix || "").replace(/^\/+/, "")}`.replace(/\/+/g, "/");

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPost = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await getBlogPostById(id);
        const data = response?.data?.data || response?.data || response;
        if (!data?.id) {
          setError("Blog post not found.");
          return;
        }
        setPost(data);
      } catch (err) {
        console.error("[BlogDetail] load error:", err);
        setError(err?.response?.data?.message || "Failed to load blog post.");
      } finally {
        setLoading(false);
      }
    };

    if (id) loadPost();
  }, [id]);

  const back = () => navigate(ap("blog"));

  if (loading || error || !post) {
    return (
      <div className="text-stone-900">
        <Crumbs title={loading ? "Loading…" : "Blog post"} onBack={back} />
        <div className="list-empty flex items-center justify-center gap-2 p-12 text-[12px] text-stone-500">
          {loading ? (
            <>
              <Loader2 size={16} className="animate-spin" aria-hidden />
              Loading the post…
            </>
          ) : (
            <span className="text-danger">{error || "Blog post not found."}</span>
          )}
        </div>
      </div>
    );
  }

  const status = getBlogStatus(post);

  return (
    <div className="text-stone-900">
      <Crumbs title={post.title} onBack={back} />

      <article>
        <Part title="Post" hint="How it appears at the top of the article.">
          <div className="flex flex-col gap-4 sm:flex-row">
            {post.image ? (
              <img
                src={post.image}
                alt={post.imageAlt || post.title}
                className="h-44 w-full shrink-0 rounded-lg border border-border bg-canvas-muted object-contain sm:w-64"
              />
            ) : null}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold ${status.className}`}>
                  {status.label}
                </span>
                <span className="text-[12px] font-semibold text-brand-700">{post.category}</span>
              </div>
              <h2 className="mt-2 text-lg font-bold leading-snug">{post.title}</h2>
              <p className="mt-1 break-all text-[12px] text-stone-500">/{post.slug}</p>
              {post.excerpt ? (
                <p className="mt-2 max-w-3xl text-[13px] leading-relaxed text-stone-700">{post.excerpt}</p>
              ) : null}
              {status.label === "Scheduled" ? (
                <p className="mt-2 text-[12px] text-stone-500">Customers see it from the publish date.</p>
              ) : null}
            </div>
          </div>
        </Part>

        <Part title="Details">
          <Facts
            items={[
              ["Author", post.author || "—"],
              ["Publish date", formatPublishDateTime(post.publishedAt) || post.date || "—"],
              ["Read time", post.readTime || "—"],
              ["Category web address", post.categorySlug || "—"],
              ["Views", (post.viewCount ?? 0).toLocaleString("en-IN")],
              ["Likes", (post.likeCount ?? 0).toLocaleString("en-IN")],
              ["Comments", (post.commentCount ?? 0).toLocaleString("en-IN")],
              ["FAQs", post.faqs?.length ?? 0],
              ["Main picture text", post.imageAlt || "—"],
              ["Inside picture text", post.body?.inlineImageAlt || "—"],
            ]}
          />
        </Part>

        <Part title="Article">
          <div className="max-w-3xl space-y-4 text-[13px] leading-relaxed text-stone-800">
            {post.body?.intro ? <p>{post.body.intro}</p> : null}
            {(post.body?.sections || []).map((section, index) => (
              <div key={`${section.subheading}-${index}`} className="space-y-2.5">
                {section.inlineImage ? (
                  <img
                    src={section.inlineImage}
                    alt={section.inlineImageAlt || ""}
                    className="max-h-64 max-w-full rounded-lg border border-border object-contain"
                  />
                ) : null}
                {section.subheading ? (
                  <h3 className="text-sm font-bold text-stone-900">{section.subheading}</h3>
                ) : null}
                {(section.paragraphs || []).map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
                {section.quote ? (
                  <blockquote className="border-l-4 border-brand-200 pl-3 italic text-stone-700">
                    &ldquo;{section.quote}&rdquo;
                  </blockquote>
                ) : null}
              </div>
            ))}
          </div>
        </Part>

        {post.faqs?.length ? (
          <Part title="FAQs" hint="Shown below the article.">
            <div className="max-w-3xl divide-y divide-border/60">
              {post.faqs.map((faq, index) => (
                <div key={index} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-[13px] font-semibold text-stone-900">{faq.question}</p>
                  <p className="mt-0.5 whitespace-pre-line text-[13px] leading-relaxed text-stone-700">{faq.answer}</p>
                </div>
              ))}
            </div>
          </Part>
        ) : null}

        <Part title="Comments" hint="Hide a comment to remove it from the website, or delete it for good.">
          <BlogCommentThreadList blogId={post.id} />
        </Part>

        <div className="form-foot flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() =>
              navigate(
                `${ap("blog/comments")}?blogId=${encodeURIComponent(post.id)}&blogTitle=${encodeURIComponent(post.title)}`,
              )
            }
            className={btnOutline}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden />
            All comments
          </button>
          <button type="button" onClick={() => navigate(ap(`blog/edit/${post.id}`))} className={btnPrimary}>
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            Edit post
          </button>
        </div>
      </article>
    </div>
  );
}
