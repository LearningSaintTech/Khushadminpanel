import toast from "react-hot-toast";
import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2, Upload } from "lucide-react";
import { listFakeUsers, createFakeUser, updateFakeUser, deleteFakeUser, importFakeUsersFromJson } from "./fakeUsersApi";
import { btnIconDelete, btnIconEdit, btnOutline, btnPrimary, inputClass } from "./usersShared";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { ListActions } from "../../../../shared/ui/ListActions";
import { PagerButtons } from "../../../../shared/ui/PagerButtons";
import { UserField, UserFormDialog } from "./UserFormDialog";
import { useUserAdmin } from "./useUserAdmin";

const emptyForm = {
  name: "",
  phoneNumber: "",
  countryCode: "+91",
  gender: "",
  race: "indian",
  isActive: true,
};

const API = { list: listFakeUsers, create: createFakeUser, update: updateFakeUser, remove: deleteFakeUser };
const toForm = (row) => ({ race: row.race || "indian" });
const toPayload = (form) => ({ race: String(form.race || "indian").trim() || "indian" });

export default function FakeUsersManage() {
  const [genderFilter, setGenderFilter] = useState("");
  const [importing, setImporting] = useState(false);
  const filters = useMemo(() => ({ gender: genderFilter || undefined }), [genderFilter]);
  const { rows, loading, fetchList, search, setSearch, applyFilters, pagination, setPagination, openCreate, openEdit, handleDelete, dialog } =
    useUserAdmin({ api: API, filters, emptyForm, toForm, toPayload, noun: "fake user" });

  const handleImport = async () => {
    if (
      !window.confirm(
        "Import up to 4000 male + 4000 female from indian-names.json? Skips existing phones."
      )
    ) {
      return;
    }
    try {
      setImporting(true);
      const res = await importFakeUsersFromJson({});
      const data = res?.data ?? {};
      toast.success(`Import done. Created: ${data.created ?? 0}, Skipped: ${data.skipped ?? 0}`);
      await fetchList();
    } catch (err) {
      toast.error(err?.message || "Import failed");
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <form
        onSubmit={applyFilters}
        className="list-bar flex flex-wrap items-center gap-2"
      >
        <h1 className="mr-auto min-w-0 shrink-0 text-base font-bold tracking-tight sm:text-lg">
          Fake users
        </h1>
        <input
          type="text"
          placeholder="Search name or phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${inputClass} min-w-[160px] flex-1 max-w-[220px]`}
        />
        <select
          value={genderFilter}
          onChange={(e) => setGenderFilter(e.target.value)}
          className={`${inputClass} shrink-0 min-w-[110px]`}
        >
          <option value="">All genders</option>
          <option value="f">Female</option>
          <option value="m">Male</option>
        </select>
        <button type="submit" className={btnPrimary}>
          Apply
        </button>
        <button
          type="button"
          onClick={handleImport}
          disabled={importing}
          className={btnOutline}
        >
          <Upload className="h-3.5 w-3.5" aria-hidden />
          {importing ? "Importing…" : "Import JSON"}
        </button>
        <ListActions>
          <button type="button" onClick={openCreate} className={btnPrimary}>
            <Plus className="h-3.5 w-3.5" aria-hidden /> Add
          </button>
        </ListActions>
      </form>

      <div className={tableScrollShell}>
        <table className="min-w-[760px] w-full divide-y divide-border text-[12px]">
          <thead className="sticky top-0 z-10 bg-canvas-muted/90 shadow-[0_1px_0_0_var(--color-border)]">
            <tr>
              <th className={`${thClass} w-10 text-center`}>#</th>
              <th className={thClass}>Name</th>
              <th className={thClass}>Phone</th>
              <th className={thClass}>Gender</th>
              <th className={thClass}>Active</th>
              <th className={`${thClass} min-w-[130px] text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-stone-500">
                  Loading…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-stone-500">
                  No fake users. Add one or run Import JSON.
                </td>
              </tr>
            ) : (
              rows.map((u, idx) => (
                <tr key={u._id} className="hover:bg-canvas-muted/50">
                  <td className="px-2 py-2 text-center text-[12px] font-semibold text-stone-500">
                    {(pagination.page - 1) * pagination.limit + idx + 1}
                  </td>
                  <td className="px-2 py-2 font-semibold capitalize text-stone-900">
                    {u.name || "—"}
                  </td>
                  <td className="px-2 py-2 whitespace-nowrap text-stone-700">
                    {`${u.countryCode || ""} ${u.phoneNumber || ""}`.trim()}
                  </td>
                  <td className="px-2 py-2 uppercase text-stone-700">{u.gender || "—"}</td>
                  <td className="px-2 py-2 text-stone-700">{u.isActive ? "Yes" : "No"}</td>
                  <td className="px-2 py-2 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(u)}
                      className={btnIconEdit}
                      title="Edit"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(u)}
                      className={`${btnIconDelete} ml-1.5`}
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="list-foot flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] text-stone-500">
          Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} total)
        </p>
        <div className="flex items-center gap-2">
        <select
          value={pagination.limit}
          onChange={(e) =>
            setPagination((p) => ({ ...p, page: 1, limit: parseInt(e.target.value, 10) || 20 }))
          }
          className={`${inputClass} shrink-0 min-w-[108px]`}
          title="Rows per page"
          aria-label="Rows per page"
        >
          <option value={20}>20 / page</option>
          <option value={50}>50 / page</option>
          <option value={100}>100 / page</option>
        </select>
          <PagerButtons
            className={btnOutline}
            prevDisabled={pagination.page <= 1}
            onPrev={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
            nextDisabled={pagination.page >= pagination.totalPages}
            onNext={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
          />
        </div>
      </div>

      <UserFormDialog
        dialog={dialog}
        afterGender={
          <UserField label="Race">
            <input
              className={`${inputClass} w-full`}
              placeholder="Race"
              value={dialog.form.race}
              onChange={(e) => dialog.setForm((f) => ({ ...f, race: e.target.value }))}
            />
          </UserField>
        }
      />
    </>
  );
}
