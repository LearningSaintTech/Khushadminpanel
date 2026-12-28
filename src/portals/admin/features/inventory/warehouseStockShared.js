import toast from "react-hot-toast";
import { updateWarehouseStock } from "../warehouses/warehousesApi";

export function stockRows(res) {
  const payload = res?.data ?? {};
  const list = payload.data ?? payload.stock ?? payload.items;
  const rows = Array.isArray(list) ? list : [];
  return { rows, total: payload.pagination?.total ?? rows.length };
}

export function errorMessage(err) {
  const text = (typeof err === "string" ? err : err?.response?.data?.message || err?.message) || "Something went wrong. Try again.";
  if (/does not exist|not exist in central|could not find sku/i.test(text)) return "This SKU is not in any item. Add it to an item first.";
  if (/central inventory/i.test(text) && /insufficient|available/i.test(text)) return "Not enough central stock. Lower the quantity or add central stock first.";
  return text;
}

/** Moves units from central to a warehouse, or back when the number is negative. True when it worked. */
export async function moveStock(warehouseId, rawSku, quantity) {
  const sku = String(rawSku || "").trim();
  if (!sku || !Number.isInteger(quantity) || quantity === 0) {
    toast.error("Enter a whole number, 1 or more");
    return false;
  }
  try {
    await updateWarehouseStock(warehouseId, { sku, quantity });
    toast.success(quantity > 0 ? `${quantity} moved to the warehouse` : `${-quantity} moved back to central`);
    return true;
  } catch (err) {
    toast.error(errorMessage(err));
    return false;
  }
}
