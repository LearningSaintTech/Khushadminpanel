import toast from "react-hot-toast";
import { useCallback, useEffect, useRef, useState } from "react";
import { getApiErrorMessage } from "../../../../shared/api/errorText";

const getRowId = (row) => row?._id ?? row?.id ?? null;

/**
 * List, add, edit and delete for a kind of user (real or fake).
 * `api`: { list, create, update, remove }. `filters` are sent with the list call; keep the object stable with useMemo.
 * `toForm` turns a row into form values; `toPayload(form, isEdit)` adds what the form sends besides name, phone and status.
 */
export function useUserAdmin({ api, filters, emptyForm, toForm, toPayload, noun }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalItems: 0, totalPages: 1 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { list } = api;

  // What is searched: `search` once typing stops.
  const [searched, setSearched] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearched(search.trim());
      if (search.trim() !== searched) setPagination((prev) => ({ ...prev, page: 1 }));
    }, 350);
    return () => clearTimeout(timer);
  }, [search, searched]);
  const turnRef = useRef(0);

  const fetchList = useCallback(async () => {
    const turn = ++turnRef.current;
    try {
      setLoading(true);
      const res = await list({
        page: pagination.page,
        limit: pagination.limit,
        search: searched || undefined,
        ...filters,
      });
      if (turn !== turnRef.current) return;
      const data = res?.data ?? {};
      setRows(data?.items ?? []);
      const p = data?.pagination ?? {};
      setPagination((prev) => ({
        ...prev,
        totalItems: p.totalItems ?? 0,
        totalPages: Math.max(1, p.totalPages ?? 1),
      }));
    } catch (err) {
      if (turn !== turnRef.current) return;
      console.error(err);
      setRows([]);
    } finally {
      if (turn === turnRef.current) setLoading(false);
    }
  }, [list, pagination.page, pagination.limit, searched, filters]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const openForm = (row, values) => {
    setEditing(row);
    setForm(values);
    setError("");
    setModalOpen(true);
  };
  const openCreate = () => openForm(null, { ...emptyForm });
  const openEdit = (row) =>
    openForm(row, {
      name: row.name || "",
      phoneNumber: row.phoneNumber || "",
      countryCode: row.countryCode || "+91",
      gender: row.gender || "",
      isActive: row.isActive !== false,
      ...toForm(row),
    });

  const handleSave = async () => {
    const name = String(form.name || "").trim();
    const phoneNumber = String(form.phoneNumber || "").trim();
    if (!name) {
      setError("Name is required");
      return;
    }
    if (!phoneNumber) {
      setError("Phone number is required");
      return;
    }
    try {
      setSaving(true);
      setError("");
      const editId = getRowId(editing);
      const payload = {
        name,
        phoneNumber,
        countryCode: String(form.countryCode || "+91").trim() || "+91",
        isActive: form.isActive !== false,
        ...(form.gender === "f" || form.gender === "m" ? { gender: form.gender } : {}),
        ...toPayload(form, Boolean(editId)),
      };
      if (editId) await api.update(editId, payload);
      else await api.create(payload);
      setModalOpen(false);
      setEditing(null);
      await fetchList();
    } catch (err) {
      setError(getApiErrorMessage(err, `Failed to save ${noun}`));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    const id = getRowId(row);
    if (!id) {
      toast.error("Cannot delete — missing user id");
      return;
    }
    if (!window.confirm(`Delete ${noun} "${row.name}"?`)) return;
    try {
      await api.remove(id);
      await fetchList();
    } catch (err) {
      toast.error(err?.message || `Failed to delete ${noun}`);
    }
  };

  const applyFilters = (e) => {
    e.preventDefault();
    setPagination((p) => ({ ...p, page: 1 }));
  };

  return {
    rows, loading, fetchList, search, setSearch, applyFilters, pagination, setPagination,
    openCreate, openEdit, handleDelete,
    dialog: { open: modalOpen, close: () => setModalOpen(false), editing, form, setForm, saving, error, save: handleSave, noun },
  };
}
