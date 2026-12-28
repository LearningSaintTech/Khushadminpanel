import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getSingleItem, searchItems } from "./itemApi";
import { addWarehouseStockFromItem, bulkUploadStockFile, getWarehouseStock, updateWarehouseStock } from "../warehouses/warehousesApi";
import { loadAllPages } from "../../../../shared/ui/useFullList";
import { Button, Field, Input, Modal, Select } from "../../../../shared/ui/ui";
import { errorMessage, moveStock, stockRows } from "./warehouseStockShared";

const KINDS = [
  { id: "sku", label: "One SKU" },
  { id: "product", label: "One product, all its sizes" },
  { id: "all", label: "Every SKU to the same number" },
  { id: "file", label: "Many SKUs, from a file" },
];

const TEMPLATES = [
  { ext: "csv", label: "CSV" },
  { ext: "json", label: "JSON" },
  { ext: "xml", label: "Excel" },
];

const skuText = (n) => `${n} SKU${n === 1 ? "" : "s"}`;

function skusOf(item) {
  const codes = (item?.variants || []).flatMap((v) => (v.sizes || []).map((size) => String(size?.sku ?? "").trim()));
  return [...new Set(codes.filter(Boolean))];
}

function centralTotal(item) {
  if (typeof item.totalStock === "number") return item.totalStock;
  return (item.variants || []).flatMap((v) => v.sizes || []).reduce((sum, size) => sum + (Number(size?.stock) || 0), 0);
}

const isMissingRoute = (err) => Number(err?.status) === 404 || /cannot post|status code 404/i.test(String(err?.message || err || ""));

function OneSku({ warehouse, onDone }) {
  const [sku, setSku] = useState("");
  const [quantity, setQuantity] = useState("");
  const [direction, setDirection] = useState("in");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    const done = await moveStock(warehouse.id, sku, direction === "in" ? Number(quantity) : -Number(quantity));
    setBusy(false);
    if (!done) return;
    setSku("");
    setQuantity("");
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="SKU" htmlFor="move-sku">
        <Input id="move-sku" value={sku} onChange={(event) => setSku(event.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Move" htmlFor="move-way">
          <Select id="move-way" value={direction} onChange={(event) => setDirection(event.target.value)}>
            <option value="in">Central to this warehouse</option>
            <option value="out">This warehouse to central</option>
          </Select>
        </Field>
        <Field label="Quantity" htmlFor="move-quantity">
          <Input id="move-quantity" type="number" min={1} step={1} value={quantity} onChange={(event) => setQuantity(event.target.value)} />
        </Field>
      </div>
      <Button type="submit" loading={busy} disabled={!sku.trim() || !(Number(quantity) > 0)}>Move stock</Button>
    </form>
  );
}

function OneProduct({ warehouse, onDone }) {
  const [text, setText] = useState("");
  const [results, setResults] = useState(null);
  const [item, setItem] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const keywords = text.trim();
    if (keywords.length < 2) return undefined;
    let current = true;
    const timer = setTimeout(() => {
      searchItems({ keywords, page: 1, limit: 20 }).then(
        (res) => current && setResults(res?.data?.items || res?.data?.results || []),
        () => current && setResults([]),
      );
    }, 350);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text]);

  const pick = async (row) => {
    let full = row;
    if (!skusOf(row).length) {
      const res = await getSingleItem(String(row._id)).catch(() => null);
      full = res?.data?.item ?? res?.data ?? row;
    }
    setItem(full);
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      let result;
      try {
        const res = await addWarehouseStockFromItem(warehouse.id, { itemId: String(item._id), quantity: Number(quantity) });
        result = res?.data ?? {};
      } catch (err) {
        if (!isMissingRoute(err)) throw err;
        // Older servers cannot move a whole product in one go.
        result = { applied: [], failed: [] };
        for (const sku of skusOf(item)) {
          try {
            await updateWarehouseStock(warehouse.id, { sku, quantity: Number(quantity) });
            result.applied.push(sku);
          } catch (skuErr) {
            result.failed.push({ sku, message: errorMessage(skuErr) });
          }
        }
      }
      const moved = result.applied?.length || 0;
      const failed = result.failed || [];
      if (moved) onDone();
      if (failed.length) toast.error(`${skuText(moved)} moved, ${failed.length} failed. ${failed[0]?.message || ""}`);
      else {
        toast.success(`Stock moved for ${skuText(moved)}`);
        setItem(null);
        setText("");
        setResults(null);
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!item) {
    return (
      <>
        <Field label="Product" htmlFor="move-product">
          <Input id="move-product" type="search" autoComplete="off" value={text} placeholder="Type the product name" onChange={(event) => setText(event.target.value)} />
        </Field>
        {text.trim().length >= 2 && results ? (
          <ul className="mt-2 max-h-72 divide-y divide-line overflow-y-auto rounded-lg border border-line text-[13px]">
            {results.length ? null : <li className="px-3 py-3 text-muted">No product found.</li>}
            {results.map((row) => (
              <li key={row._id}>
                <button type="button" onClick={() => pick(row)} className="w-full px-3 py-2 text-left hover:bg-brand-50">
                  <span className="block font-medium text-ink">{row.name || "Unnamed item"}</span>
                  <span className="text-[12px] text-muted">{[row.productId, `${centralTotal(row)} in central stock`].filter(Boolean).join(", ")}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </>
    );
  }

  const count = skusOf(item).length;
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex items-center gap-3 rounded-lg border border-line px-3 py-2 text-[13px]">
        <div className="min-w-0 flex-1">
          <p className="font-medium text-ink">{item.name}</p>
          <p className="text-[12px] text-muted">{skuText(count)}, {centralTotal(item)} in central stock</p>
        </div>
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => setItem(null)}>Change</Button>
      </div>
      <Field label="Quantity for each SKU" htmlFor="product-quantity" hint="Moved from central stock. SKUs without enough central stock are skipped.">
        <Input id="product-quantity" type="number" min={1} step={1} value={quantity} onChange={(event) => setQuantity(event.target.value)} />
      </Field>
      <Button type="submit" loading={busy} disabled={!count || !(Number.isInteger(Number(quantity)) && Number(quantity) > 0)}>Move stock</Button>
    </form>
  );
}

function EverySku({ warehouse, pageRows, onDone }) {
  const [scope, setScope] = useState("page");
  const [target, setTarget] = useState("");
  const [progress, setProgress] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    const wanted = Number(target);
    if (target.trim() === "" || !Number.isInteger(wanted) || wanted < 0) {
      toast.error("Enter a whole number, 0 or more");
      return;
    }
    let rows = pageRows;
    try {
      if (scope === "all") {
        setProgress("Loading…");
        rows = await loadAllPages(async (page, size) => stockRows(await getWarehouseStock(warehouse.id, page, size, {})).rows);
      }
    } catch (err) {
      toast.error(errorMessage(err));
      return;
    } finally {
      setProgress("");
    }
    const bySku = new Map(rows.map((row) => [String(row.sku || "").trim(), row]));
    bySku.delete("");
    if (!bySku.size) {
      toast.error("No SKUs to change");
      return;
    }
    const where = scope === "all" ? `all ${skuText(bySku.size)} in ${warehouse.name}` : `the ${skuText(bySku.size)} on this page`;
    if (!window.confirm(`Set the stock to ${wanted} for ${where}?\n\nThe difference comes from central stock, or goes back to it. SKUs without enough central stock are left as they are.`)) return;

    let changed = 0;
    let failed = 0;
    let done = 0;
    for (const [sku, row] of bySku) {
      done += 1;
      setProgress(`${done} of ${bySku.size}`);
      const difference = wanted - (Number(row.quantity) || 0);
      if (!difference) continue;
      try {
        await updateWarehouseStock(warehouse.id, { sku, quantity: difference });
        changed += 1;
      } catch {
        failed += 1;
      }
    }
    setProgress("");
    const same = bySku.size - changed - failed;
    const text = `${changed} changed, ${same} already ${wanted}`;
    if (failed) toast.error(`${text}, ${failed} failed. Check their central stock.`);
    else toast.success(text);
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Which SKUs" htmlFor="every-scope">
        <Select id="every-scope" value={scope} onChange={(event) => setScope(event.target.value)}>
          <option value="page">Only the {pageRows.length} on this page</option>
          <option value="all">Everything in this warehouse</option>
        </Select>
      </Field>
      <Field label="Stock for each SKU" htmlFor="every-target" hint="The difference comes from central stock, or goes back to it.">
        <Input id="every-target" type="number" min={0} step={1} value={target} onChange={(event) => setTarget(event.target.value)} />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" loading={Boolean(progress)} disabled={target.trim() === ""}>Set stock</Button>
        {progress ? <span className="text-[13px] text-muted" role="status">{progress}</span> : null}
      </div>
    </form>
  );
}

function FromFile({ warehouse, onDone }) {
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setErrors([]);
    try {
      const data = new FormData();
      data.append("file", file);
      data.append("warehouseId", warehouse.id);
      const res = await bulkUploadStockFile(data);
      if (!res?.success) throw new Error(res?.message || "Upload failed");
      const failed = res.data?.errors || [];
      const applied = res.data?.applied?.length || 0;
      setErrors(failed);
      if (failed.length) toast.error(`${applied} applied, ${failed.length} failed`);
      else toast.success(`${applied} applied`);
      setFile(null);
      form.reset();
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-[13px] text-muted">
        One row per SKU, up to 2,000 rows. Fill <b>sku</b> and <b>warehouse_delta</b>, the number to add. A minus number goes back to central. Rows
        without a <b>warehouse_id</b> go to {warehouse.name}. To change central stock as well, fill <b>central_stock</b>.
      </p>
      <p className="flex flex-wrap gap-3 text-[13px]">
        <span className="text-muted">Sample file:</span>
        {TEMPLATES.map(({ ext, label }) => (
          <a key={ext} href={`/templates/bulk-stock-upload.sample.${ext}`} download className="font-medium text-brand-700 hover:underline">{label}</a>
        ))}
      </p>
      <Field label="File" htmlFor="stock-file">
        <input
          id="stock-file"
          type="file"
          accept=".json,.csv,.xlsx,.xls,.xml,application/json,text/csv"
          disabled={busy}
          className="w-full text-[13px]"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
      </Field>
      <Button type="submit" loading={busy} disabled={!file}>Upload and apply</Button>
      {errors.length ? (
        <div className="max-h-48 overflow-y-auto rounded-lg border border-danger/30 bg-danger-bg px-3 py-2 text-[12px] text-danger">
          <p className="font-semibold">{errors.length} rows were not applied</p>
          <ul>
            {errors.map((row, i) => (
              <li key={`${row.sku}-${row.rowIndex}-${i}`}>
                {row.rowIndex != null ? `Row ${row.rowIndex}, ` : ""}{row.sku ? `${row.sku}: ` : ""}{row.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </form>
  );
}

const FORMS = { sku: OneSku, product: OneProduct, all: EverySku, file: FromFile };

/** Every way to change one warehouse's stock besides the boxes in the table. */
export function StockUpdateModal({ warehouse, pageRows, onDone, onClose }) {
  const [kind, setKind] = useState("product");
  const Form = FORMS[kind];
  return (
    <Modal title="Update stock" description={warehouse.name} onClose={onClose}>
      <Field label="What to update" htmlFor="update-kind" className="mb-3">
        <Select id="update-kind" value={kind} onChange={(event) => setKind(event.target.value)}>
          {KINDS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </Select>
      </Field>
      <Form warehouse={warehouse} pageRows={pageRows} onDone={onDone} />
    </Modal>
  );
}
