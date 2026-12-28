export const rupees = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN")}`;

export const discountText = (coupon) => {
  const value = coupon.discountValue ?? 0;
  return String(coupon.discountType || "").toLowerCase() === "percent" ? `${value}% off` : `${rupees(value)} off`;
};

export const usesText = (coupon) => `${coupon.usedCount ?? 0} of ${coupon.totalUsageLimit ?? "no limit"}`;
