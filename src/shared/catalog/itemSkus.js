export const getSkuIds = (item) => {
  const skus = [];
  for (const variant of item?.variants || []) {
    for (const size of variant?.sizes || []) {
      if (size?.sku) skus.push(size.sku);
    }
  }
  return [...new Set(skus)];
};
