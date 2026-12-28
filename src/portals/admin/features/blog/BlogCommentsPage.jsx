import { useCallback, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getBlogCommentsAdmin } from "./blogApi";
import { useAdminPanelBasePath } from "../../../../shared/context/AdminPanelBasePathContext";
import { Crumbs } from "../../../../shared/ui/Crumbs";
import { ListActions } from "../../../../shared/ui/ListActions";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { inputClass } from "../wallet/walletShared";
import { ListFoot, RefreshButton, TableMessage } from "../wallet/walletUi";
import { usePagedList, useSettled } from "../wallet/usePagedList";
import { CommentActions, CommentStatus } from "./BlogCommentThreadList";
import { formatPublishDateTime } from "./blogStatus";

/** Every blog comment, or with `?blogId=` only the ones on that post. */
export default function BlogComments() {
  const navigate = useNavigate();
  const basePath = useAdminPanelBasePath();
  const ap = (suffix) => `${basePath}/${suffix}`.replace(/\/+/g, "/");
  const [searchParams] = useSearchParams();
  const blogId = searchParams.get("blogId") || "";
  const blogTitle = searchParams.get("blogTitle") || "";

  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState("");
  const term = useSettled(search.trim());

  const fetchPage = useCallback(
    async (page, limit) => {
      const response = await getBlogCommentsAdmin(page, limit, term, blogId, visibility);
      const payload = response?.data?.data || response?.data || {};
      const items = Array.isArray(payload.comments) ? payload.comments : [];
      return {
        items,
        page: payload.pagination?.page ?? page,
        totalPages: payload.pagination?.totalPages || 1,
        total: payload.pagination?.total ?? items.length,
      };
    },
    [term, blogId, visibility],
  );
  const { list, loading, error, load, limit, setLimit } = usePagedList(fetchPage);
  // Deleting the last row of a page would leave an empty page, so step back one.
  const reload = () => load(list.items.length === 1 && list.page > 1 ? list.page - 1 : list.page);
  const columns = blogId ? 6 : 7;

  return (
    <div className="text-stone-900">
      <Crumbs
        title="Comments"
        detail={blogId ? blogTitle || "This post" : undefined}
        onBack={() => navigate(ap(blogId ? `blog/detail/${blogId}` : "blog"))}
      />
      <div className="list-bar flex flex-wrap items-center gap-2">
        <h2 className="shrink-0 text-sm font-bold">{blogId ? "Comments on this post" : "All comments"}</h2>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search comments…"
          aria-label="Search comments"
          className={`${inputClass} w-[200px]`}
        />
        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value)}
          className={inputClass}
          aria-label="Visibility"
        >
          <option value="">Visible and hidden</option>
          <option value="false">Visible</option>
          <option value="true">Hidden</option>
        </select>
        <ListActions>
          <RefreshButton loading={loading} onClick={() => load(list.page)} />
        </ListActions>
      </div>

      <div className={tableScrollShell}>
        <table className="w-full min-w-[760px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Customer</th>
              <th className={thClass}>Comment</th>
              {blogId ? null : <th className={thClass}>Post</th>}
              <th className={thClass}>Date</th>
              <th className={thClass}>Likes</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || error || !list.items.length ? (
              <TableMessage
                colSpan={columns}
                loading={loading}
                error={error}
                empty={term || visibility ? "No comments match." : "No comments yet."}
              />
            ) : (
              list.items.map((comment) => (
                <tr key={comment.id}>
                  <td className="font-medium whitespace-nowrap text-stone-900">{comment.user?.name || "User"}</td>
                  <td className="max-w-[420px]">
                    <p className="break-words text-stone-900">{comment.text}</p>
                    {comment.parentText ? (
                      <p className="line-clamp-1 text-[12px] text-stone-500">Reply to: {comment.parentText}</p>
                    ) : null}
                  </td>
                  {blogId ? null : (
                    <td className="max-w-[240px]">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `${ap("blog/comments")}?blogId=${encodeURIComponent(comment.blogId)}&blogTitle=${encodeURIComponent(comment.blogTitle || "")}`,
                          )
                        }
                        className="text-left font-medium text-brand-700 hover:underline"
                        title="Only this post's comments"
                      >
                        {comment.blogTitle || "Deleted post"}
                      </button>
                    </td>
                  )}
                  <td className="whitespace-nowrap text-stone-600">{formatPublishDateTime(comment.createdAt)}</td>
                  <td className="tabular-nums">{comment.likeCount ?? 0}</td>
                  <td>
                    <CommentStatus isHidden={comment.isHidden} />
                  </td>
                  <td className="text-right">
                    <CommentActions comment={comment} onChanged={reload} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ListFoot list={list} limit={limit} onLimit={setLimit} onPage={load} loading={loading} noun="comments" />
    </div>
  );
}
