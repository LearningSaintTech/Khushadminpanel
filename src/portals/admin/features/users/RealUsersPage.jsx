import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { listUsers, createUser, updateUser, deleteUser } from "./usersApi";
import { btnIconDelete, btnIconEdit, btnOutline, btnPrimary, inputClass } from "./usersShared";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { ListActions } from "../../../../shared/ui/ListActions";
import { useAdminPanelBasePath } from "../../../../shared/context/AdminPanelBasePathContext";
import { ListWithPanel, RecordPanel } from "../../../../shared/ui/RecordPanel";
import { rowPanelProps } from "../../../../shared/ui/rowPanel";
import { Badge } from "../../../../shared/ui/ui";
import { Link } from "react-router-dom";
import { PagerButtons } from "../../../../shared/ui/PagerButtons";
import { UserCheck, UserField, UserFormDialog } from "./UserFormDialog";
import { useUserAdmin } from "./useUserAdmin";

const emptyForm = {
  name: "",
  phoneNumber: "",
  countryCode: "+91",
  email: "",
  isActive: true,
  isNumberVerified: false,
  gender: "",
  dob: "",
};

/** Birthday filter options: days from today (India time). "" = no filter. */
const BIRTHDAY_FILTERS = [
  { value: "", label: "Any birthday" },
  { value: "0", label: "Birthday today" },
  { value: "7", label: "Birthday in 7 days" },
  { value: "15", label: "Birthday in 15 days" },
  { value: "30", label: "Birthday in 30 days" },
  { value: "60", label: "Birthday in 60 days" },
  { value: "90", label: "Birthday in 90 days" },
];

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const isLeapYear = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Stored DOB (UTC midnight) → "YYYY-MM-DD" for a date input. */
const toDobInput = (value) => {
  const s = value ? String(value) : "";
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : "";
};

/** Days until the next birthday, counted from today in India (0 = today). Same rule as the server. */
const daysUntilBirthday = (dob) => {
  const iso = toDobInput(dob);
  if (!iso) return null;
  const [, m, d] = iso.split("-").map(Number);
  const ist = new Date(Date.now() + IST_OFFSET_MS);
  const today = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate());
  for (const year of [ist.getUTCFullYear(), ist.getUTCFullYear() + 1]) {
    const feb29 = m === 2 && d === 29 && !isLeapYear(year);
    const next = Date.UTC(year, feb29 ? 2 : m - 1, feb29 ? 1 : d);
    if (next >= today) return Math.round((next - today) / DAY_MS);
  }
  return null;
};

const formatDob = (dob) => {
  const iso = toDobInput(dob);
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

const birthdayLabel = (days) => {
  if (days === null || days === undefined) return "";
  if (days === 0) return "Birthday today";
  if (days === 1) return "Tomorrow";
  return `in ${days} days`;
};

const todayIso = () => {
  const ist = new Date(Date.now() + IST_OFFSET_MS);
  return ist.toISOString().slice(0, 10);
};

const API = { list: listUsers, create: createUser, update: updateUser, remove: deleteUser };
const toForm = (row) => ({
  email: row.email || "",
  isNumberVerified: Boolean(row.isNumberVerified),
  dob: toDobInput(row.dob),
});
const toPayload = (form, isEdit) => ({
  isNumberVerified: Boolean(form.isNumberVerified),
  ...(String(form.email || "").trim() ? { email: String(form.email).trim() } : {}),
  // On edit the date is always sent (empty clears it); on create only when given.
  ...(isEdit ? { dob: form.dob || null } : form.dob ? { dob: form.dob } : {}),
});

export default function RealUsersManage() {
  const [isActiveFilter, setIsActiveFilter] = useState("");
  const [birthdayFilter, setBirthdayFilter] = useState("");
  const filters = useMemo(
    () => ({
      isActive: isActiveFilter || undefined,
      birthdayWithinDays: birthdayFilter === "" ? undefined : birthdayFilter,
    }),
    [isActiveFilter, birthdayFilter],
  );
  const { rows, loading, search, setSearch, applyFilters, pagination, setPagination, openCreate, openEdit, handleDelete, dialog } =
    useUserAdmin({ api: API, filters, emptyForm, toForm, toPayload, noun: "user" });
  /** Customer shown beside the list. */
  const [panelId, setPanelId] = useState(null);
  const panelUser = rows.find((row) => row._id === panelId);
  const basePath = useAdminPanelBasePath();
  const { form, setForm } = dialog;

  return (
    <>
      <form
        onSubmit={applyFilters}
        className="list-bar flex flex-wrap items-center gap-2"
      >
        <h1 className="mr-auto min-w-0 shrink-0 text-base font-bold tracking-tight sm:text-lg">
          Real users
        </h1>
        <input
          type="text"
          placeholder="Search name, phone, email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${inputClass} min-w-[160px] flex-1 max-w-[240px]`}
        />
        <select
          value={isActiveFilter}
          onChange={(e) => setIsActiveFilter(e.target.value)}
          className={`${inputClass} shrink-0 min-w-[120px]`}
        >
          <option value="">All status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        <select
          value={birthdayFilter}
          onChange={(e) => {
            setBirthdayFilter(e.target.value);
            setPagination((p) => ({ ...p, page: 1 }));
          }}
          className={`${inputClass} shrink-0 min-w-[150px]`}
          aria-label="Birthday filter"
          title="Customers whose birthday is today or within the chosen number of days (sorted soonest first)"
        >
          {BIRTHDAY_FILTERS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <button type="submit" className={btnPrimary}>
          Apply
        </button>
        <ListActions>
          <button type="button" onClick={openCreate} className={btnPrimary}>
            <Plus className="h-3.5 w-3.5" aria-hidden /> Add
          </button>
        </ListActions>
      </form>

      <ListWithPanel
        panel={
          panelUser ? (
            <RecordPanel
              title={panelUser.name || "Customer"}
              subtitle={`${panelUser.countryCode || ""} ${panelUser.phoneNumber || ""}`.trim()}
              onClose={() => setPanelId(null)}
              footer={
                <>
                  <button type="button" className={btnPrimary} onClick={() => openEdit(panelUser)}>
                    Edit
                  </button>
                  <Link
                    className={btnOutline}
                    to={`${basePath}/orders?search=${encodeURIComponent(panelUser.phoneNumber || "")}`}
                  >
                    See orders
                  </Link>
                </>
              }
              sections={[
                {
                  title: "Contact",
                  rows: [
                    ["Phone", `${panelUser.countryCode || ""} ${panelUser.phoneNumber || ""}`.trim()],
                    ["Phone verified", panelUser.isNumberVerified ? "Yes" : "No"],
                    ["Email", panelUser.email],
                  ],
                },
                {
                  title: "Personal",
                  rows: [
                    ["Date of birth", panelUser.dob ? formatDob(panelUser.dob) : ""],
                    ["Birthday", panelUser.dob ? birthdayLabel(panelUser.daysToBirthday ?? daysUntilBirthday(panelUser.dob)) : ""],
                    ["Gender", { f: "Female", m: "Male" }[String(panelUser.gender || "").toLowerCase()]],
                  ],
                },
                {
                  title: "Account",
                  rows: [
                    ["Status", panelUser.isActive ? "Active" : "Inactive"],
                    ["Joined", panelUser.createdAt ? new Date(panelUser.createdAt).toLocaleDateString("en-IN") : ""],
                  ],
                },
              ]}
            />
          ) : null
        }
      >
      <div className={tableScrollShell}>
        <table className="w-full divide-y divide-border text-[12px]">
          <thead className="sticky top-0 z-10 bg-canvas-muted/90 shadow-[0_1px_0_0_var(--color-border)]">
            <tr>
              <th className={`${thClass} w-10 text-center`}>#</th>
              <th className={thClass}>Name</th>
              <th className={thClass}>Phone</th>
              <th className={thClass}>Email</th>
              <th className={thClass}>Date of birth</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} min-w-[130px] text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-stone-500">
                  Loading…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-stone-500">
                  No users found.
                </td>
              </tr>
            ) : (
              rows.map((u, idx) => (
                <tr
                  key={u._id}
                  {...rowPanelProps({
                    open: panelId === u._id,
                    onToggle: () => setPanelId((id) => (id === u._id ? null : u._id)),
                    label: `Show details of ${u.name || u.phoneNumber || "customer"}`,
                  })}
                >
                  <td className="px-2 py-2 text-center text-[12px] font-semibold text-stone-500">
                    {(pagination.page - 1) * pagination.limit + idx + 1}
                  </td>
                  <td className="px-2 py-2 font-semibold text-stone-900">{u.name || "—"}</td>
                  <td className="px-2 py-2 whitespace-nowrap text-stone-700">
                    {`${u.countryCode || ""} ${u.phoneNumber || ""}`.trim()}
                  </td>
                  <td className="px-2 py-2 text-stone-700">{u.email || "—"}</td>
                  <td className="px-2 py-2 whitespace-nowrap text-stone-700">
                    {formatDob(u.dob)}
                    {u.dob ? (
                      <span
                        className={`ml-1 text-[12px] ${
                          (u.daysToBirthday ?? daysUntilBirthday(u.dob)) === 0
                            ? "font-semibold text-emerald-700"
                            : "text-stone-500"
                        }`}
                      >
                        {birthdayLabel(u.daysToBirthday ?? daysUntilBirthday(u.dob))}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-2 py-2">
                    <Badge tone={u.isActive ? "success" : "neutral"}>{u.isActive ? "Active" : "Inactive"}</Badge>
                    {u.isNumberVerified ? null : <span className="ml-1.5 text-stone-500">Not verified</span>}
                  </td>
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
      </ListWithPanel>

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
        beforeGender={
          <UserField label="Email">
            <input
              className={`${inputClass} w-full`}
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </UserField>
        }
        afterGender={
          <UserField label="Date of birth">
            <input
              type="date"
              aria-label="Date of birth"
              className={`${inputClass} w-full`}
              value={form.dob}
              min="1900-01-01"
              max={todayIso()}
              onChange={(e) => setForm((f) => ({ ...f, dob: e.target.value }))}
            />
          </UserField>
        }
        extraChecks={
          <UserCheck
            checked={form.isNumberVerified}
            onChange={(on) => setForm((f) => ({ ...f, isNumberVerified: on }))}
          >
            Phone verified
          </UserCheck>
        }
      />
    </>
  );
}
