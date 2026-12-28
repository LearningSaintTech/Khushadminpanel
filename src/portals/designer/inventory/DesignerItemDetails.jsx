import { useCallback, useEffect, useState } from "react";
import {
  catalogCategoryLabel,
  catalogSubcategoryLabel,
  normalizeIdList,
  parseCatalogSubcategoriesResponse,
} from "../../../shared/catalog/catalogCategoryDisplay";
import DesignerSizeChartReadonlyTables from "../../../shared/catalog/DesignerSizeChartReadonlyTables.jsx";
import { getSkuIds } from "../../../shared/catalog/itemSkus";
import { getSubcategoriesByCategory } from "../../../shared/catalog/subcategoryApi";
import { isVariantVideoMedia, variantMediaUrl } from "../../../shared/catalog/variantMedia.js";
import { Crumbs } from "../../../shared/ui/Crumbs";
import { OnOff } from "../../../shared/ui/ListBar";
import { MediaViewer } from "../../../shared/ui/MediaViewer";
import { Card } from "../../../shared/ui/NumberCards";
import { PanelRow } from "../../../shared/ui/SidePanel";
import { Button } from "../../../shared/ui/ui";
import { DesignStatus } from "./DesignStatus";
import { formatProductTypeAndFitDetail } from "./inventoryDisplay";

const rupees = (value) => `₹${Number(value ?? 0).toLocaleString("en-IN")}`;

const mediaInOrder = (variant) =>
  (Array.isArray(variant?.images) ? [...variant.images] : [])
    .sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0))
    .filter((media) => variantMediaUrl(media));

/** Names of the sub-categories of an item, by id. */
function useSubcategoryNames(item) {
  const [names, setNames] = useState({});
  useEffect(() => {
    let alive = true;
    const ids = [...new Set([item.categoryId, ...normalizeIdList(item.secondaryCategoryId)].filter(Boolean))];
    Promise.allSettled(ids.map((id) => getSubcategoriesByCategory(id, 1, 200))).then((results) => {
      if (!alive) return;
      const found = results.filter((r) => r.status === "fulfilled").flatMap((r) => parseCatalogSubcategoriesResponse(r.value));
      setNames(Object.fromEntries(found.filter((s) => s?._id).map((s) => [String(s._id), catalogSubcategoryLabel(s)])));
    });
    return () => {
      alive = false;
    };
  }, [item]);
  return names;
}

function Rows({ rows }) {
  return (
    <div className="divide-y divide-line">
      {rows.map(([label, value]) => <PanelRow key={label} label={label}>{value || value === 0 ? value : "—"}</PanelRow>)}
    </div>
  );
}

/** Everything about one design, read only. */
export default function DesignerItemDetails({ item, categories, onBack, onEdit }) {
  const [viewer, setViewer] = useState(null);
  const closeViewer = useCallback(() => setViewer(null), []);
  const subcategoryNames = useSubcategoryNames(item);

  const categoryName = (id) => {
    const category = categories.find((c) => String(c._id) === String(id));
    return category ? catalogCategoryLabel(category) : id;
  };
  const subcategoryName = (id) => subcategoryNames[String(id)] || id;
  const skus = getSkuIds(item);

  return (
    <div className="space-y-2.5">
      <Crumbs title={item.StyleNumber} detail={item.styleName} onBack={onBack} />
      <div className="flex items-center justify-between gap-2">
        <DesignStatus status={item.status} />
        <Button icon="edit" onClick={onEdit}>Edit design</Button>
      </div>
      <div className="grid items-start gap-2.5 lg:grid-cols-2">
        <Card title="Design">
          <Rows
            rows={[
              ["Designer", item.designerName],
              ["Employee ID", item.employeeId],
              ["Product and fit", formatProductTypeAndFitDetail(item)],
              ["Gender", <span className="capitalize" key="gender">{item.gender || "—"}</span>],
              ["Price", rupees(item.discountPrice)],
              ["MRP", rupees(item.mrp)],
              ["Pieces planned", item.totalProductionQty ?? 0],
              ["In shop", <OnOff key="listed" on={item.isListed} yes="Yes" no="No" />],
              ["Main SKU", item.sku?.skuId],
              ["All SKUs", skus.join(", ")],
            ]}
          />
        </Card>
        <div className="space-y-2.5">
          <Card title="Shop categories">
            <Rows
              rows={[
                ["Main category", categoryName(item.categoryId)],
                ["Main sub-category", subcategoryName(item.subcategoryId)],
                ["Other categories", normalizeIdList(item.secondaryCategoryId).map(categoryName).join(", ")],
                ["Other sub-categories", normalizeIdList(item.secondarySubcategoryId).map(subcategoryName).join(", ")],
              ]}
            />
          </Card>
          <Card title="Fabric and costs">
            <div className="grid gap-x-6 sm:grid-cols-2">
              <Rows
                rows={[
                  ["Fabric", item.fabric?.name],
                  ["GSM", item.fabric?.gsm ?? 0],
                  ["Width", item.fabric?.width],
                  ["Lining", item.fabric?.lining],
                  ["Metres", item.fabric?.meter ?? 0],
                ]}
              />
              <Rows
                rows={[
                  ["Cost per metre", rupees(item.fabric?.costPerMeter)],
                  ["Trims", rupees(item.costs?.trimCost)],
                  ["Stitching", rupees(item.costs?.stitchingCost)],
                  ["Finishing", rupees(item.costs?.finishingCost)],
                  ["Total cost", rupees(item.costs?.totalCost)],
                ]}
              />
            </div>
          </Card>
        </div>
      </div>
      <Card title="Text">
        <dl className="space-y-2.5 text-[13px]">
          {[
            ["Description", item.description],
            ["Short description", item.shortDescription],
            ["Long description", item.longDescription],
            ["Search title", item.metaTitle],
            ["Search description", item.metaDescription],
            ["Tags", Array.isArray(item.metaTags) ? item.metaTags.join(", ") : ""],
          ].map(([label, text]) => (
            <div key={label}>
              <dt className="text-[12px] text-muted">{label}</dt>
              <dd className="break-words whitespace-pre-wrap text-ink">{String(text ?? "").trim() || "—"}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card title="Size chart">
        <DesignerSizeChartReadonlyTables
          item={item}
          outerClassName="space-y-2"
          tableWrapClass="overflow-x-auto rounded-lg border border-line p-2"
          showMeasureImages
          onMeasureImageClick={(items, start) => setViewer({ items, start })}
        />
      </Card>
      {(item.variants || []).map((variant, index) => {
        const media = mediaInOrder(variant);
        return (
          <Card
            key={`${variant?.color?.name}-${index}`}
            title={
              <span className="flex items-center gap-2">
                {variant?.color?.hex ? <span className="size-3.5 rounded-full border border-line" style={{ background: variant.color.hex }} /> : null}
                {variant?.color?.name || `Colour ${index + 1}`}
              </span>
            }
          >
            <div className="flex flex-wrap gap-2">
              {media.map((m, i) => (
                <button
                  key={`${variantMediaUrl(m)}-${i}`}
                  type="button"
                  onClick={() => setViewer({ items: media, start: i })}
                  className="relative size-20 overflow-hidden rounded-lg border border-line bg-sunken"
                  aria-label={isVariantVideoMedia(m) ? "Play video" : "View picture"}
                >
                  {isVariantVideoMedia(m) ? (
                    <>
                      <video src={variantMediaUrl(m)} muted playsInline preload="metadata" className="size-full object-cover" />
                      <span className="absolute right-1 bottom-1 rounded bg-black/70 px-1 text-[12px] text-white">Video</span>
                    </>
                  ) : (
                    <img src={variantMediaUrl(m)} alt="" loading="lazy" className="size-full object-cover" />
                  )}
                </button>
              ))}
              {media.length ? null : <p className="text-[13px] text-muted">No pictures yet.</p>}
            </div>
            {variant?.sizes?.length ? (
              <div className="mt-2.5 overflow-x-auto rounded-lg border border-line">
                <table className="w-full min-w-max text-left text-[13px]">
                  <thead className="bg-sunken text-[12px] text-muted">
                    <tr>{["Size", "SKU", "Planned", "Made"].map((h) => <th key={h} className="px-3 py-1.5 font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {variant.sizes.map((size, i) => (
                      <tr key={`${size?.sku || size?.size}-${i}`}>
                        <td className="px-3 py-1.5">{size?.size || "—"}</td>
                        <td className="px-3 py-1.5">{size?.sku || "—"}</td>
                        <td className="px-3 py-1.5 tabular-nums">{size?.plannedQty ?? 0}</td>
                        <td className="px-3 py-1.5 tabular-nums">{size?.producedQty ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </Card>
        );
      })}
      {viewer ? <MediaViewer items={viewer.items} start={viewer.start} onClose={closeViewer} /> : null}
    </div>
  );
}
