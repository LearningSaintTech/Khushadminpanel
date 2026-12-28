import { useEffect, useState } from "react";
import { getAllCategories } from "../../../../shared/catalog/categoryApi";
import { getAllSubcategories } from "../../../../shared/catalog/subcategoryApi";
import { loadAllPages } from "../../../../shared/ui/useFullList";
import { normalizeCategoryId } from "./subcategoryDisplay";

function useOptions(load) {
  const [options, setOptions] = useState([]);
  useEffect(() => {
    let current = true;
    load().then((list) => current && setOptions(list), () => {});
    return () => {
      current = false;
    };
  }, [load]);
  return options;
}

const loadCategories = async () => {
  const rows = await loadAllPages(async (page, size) => {
    const res = await getAllCategories(page, size);
    return (res?.data?.data || res?.data)?.categories;
  });
  return rows.map((row) => ({ id: String(row._id), label: row.name || row.title || "Unnamed" }));
};

const loadSubcategories = async () => {
  const rows = await loadAllPages(async (page, size) => {
    const res = await getAllSubcategories(page, size);
    const data = res?.data?.data || res?.data || {};
    return data.subcategories || data.subCategories;
  });
  return rows.map((row) => ({ id: String(row._id), label: row.name || row.title || "Unnamed", category: String(normalizeCategoryId(row) || "") }));
};

/** All categories, for a dropdown. */
export const useCategoryOptions = () => useOptions(loadCategories);
/** All subcategories, each with the id of its category. */
export const useSubcategoryOptions = () => useOptions(loadSubcategories);
