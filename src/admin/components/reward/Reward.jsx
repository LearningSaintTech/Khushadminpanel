import toast from "react-hot-toast";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useAdminPanelBasePath } from "../../../context/AdminPanelBasePathContext";
import { getRewardRules, deleteRewardRules } from "../../apis/Rewardapi";
import {
  btnIconDelete,
  btnIconEdit,
  btnPrimary,
  pageToolbar,
} from "./rewardShared";
import { tableHeadClass, tableScrollShell, thClass } from "../Section/sectionShared";
import { fmtInr, fmtNumber, fmtRange } from "../moneyFeatures/walletLabels";
import { ListActions } from "../../ui/ListActions";

/** The saved rule as [when, value] rows under the name of each part. */
const ruleGroups = (rule) => [
  {
    title: "Earning points",
    rows: (rule.earning_rules?.slabs || []).map((slab) => [
      `Order of ${fmtRange(slab.min_price, slab.max_price)}`,
      Number(slab.points_percentage) > 0
        ? `${slab.points_percentage}% of the order as points`
        : `${fmtNumber(slab.points)} points`,
    ]),
  },
  {
    title: "Limits",
    rows: [
      ["Smallest order that earns points", fmtInr(rule.order_rules?.eligible_for_rewards_min_order_value)],
      [
        "Most points on one order",
        rule.limits?.max_points_earned_per_order
          ? `${fmtNumber(rule.limits.max_points_earned_per_order)} points`
          : "No limit",
      ],
    ],
  },
  {
    title: "Using points",
    rows: [
      ["Fewest points a customer can use", `${fmtNumber(rule.redemption_rules?.min_points_required)} points`],
      ["Value of 1 point", fmtInr(rule.redemption_rules?.point_value_in_currency)],
    ],
  },
  {
    title: "Expiry",
    rows: [
      [
        "Points are valid for",
        rule.expiry_rules?.expiry_days ? `${fmtNumber(rule.expiry_rules.expiry_days)} days` : "No expiry",
      ],
    ],
  },
  {
    title: "Recharge bonus",
    rows: (rule.recharge_bonus_rules || []).map((bonus) => [
      `Recharge of ${fmtRange(bonus.min_amount, bonus.max_amount)}`,
      Number(bonus.bonus_percentage) > 0
        ? `${bonus.bonus_percentage}% extra cash`
        : `${fmtInr(bonus.cashToAdd)} extra cash`,
    ]),
  },
];

const RewardRules = () => {
  const navigate = useNavigate();
  const basePath = useAdminPanelBasePath();
  const ap = (suffix) =>
    `${basePath}/${String(suffix || "").replace(/^\/+/, "")}`.replace(/\/+/g, "/");

  const [rewardRule, setRewardRule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const fetchRewardRule = async () => {
    try {
      setLoading(true);
      const res = await getRewardRules();
      const data = res?.data?.data ?? res?.data ?? res;
      const rule = Array.isArray(data) ? data[0] : data;
      setRewardRule(rule?._id ? rule : null);
    } catch (err) {
      console.error("Failed to fetch reward rules:", err);
      setRewardRule(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRewardRule();
  }, []);

  const handleDelete = async () => {
    if (!rewardRule?._id) return;
    if (
      !window.confirm(
        "Delete this reward rule? This cannot be undone.",
      )
    ) {
      return;
    }
    try {
      setDeleting(true);
      await deleteRewardRules(rewardRule._id);
      setRewardRule(null);
    } catch (err) {
      console.error("Delete failed:", err);
      toast.error("Failed to delete reward rule");
    } finally {
      setDeleting(false);
    }
  };

  const handleEdit = () => {
    if (!rewardRule?._id) return;
    navigate(ap(`rewards/edit/${rewardRule._id}`), { state: rewardRule });
  };

  return (
    <div className="text-stone-900">
      <div className={pageToolbar}>
        <div className="mr-auto min-w-0">
          <h1 className="text-base font-bold tracking-tight text-stone-900 sm:text-lg">
            Reward rules
          </h1>
        </div>
        {!loading && !rewardRule ? (
          <ListActions>
            <button
              type="button"
              onClick={() => navigate(ap("rewards/create"))}
              className={btnPrimary}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
              Create
            </button>
          </ListActions>
        ) : null}
        {!loading && rewardRule ? (
          <ListActions>
            <button
              type="button"
              onClick={handleEdit}
              className={btnIconEdit}
              title="Edit reward rule"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className={btnIconDelete}
              title="Delete reward rule"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden />
            </button>
          </ListActions>
        ) : null}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-white py-14 text-[12px] text-stone-500 shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin text-brand-600" aria-hidden />
          Loading reward rules…
        </div>
      ) : null}

      {!loading && !rewardRule ? (
        <div className="list-empty px-4 py-12 text-center">
          <p className="text-sm font-semibold text-stone-900">No reward rules</p>
          <p className="mx-auto mt-1 max-w-sm text-[12px] text-stone-500">
            Create one rule to configure how users earn and redeem points.
          </p>
          <button
            type="button"
            onClick={() => navigate(ap("rewards/create"))}
            className={`${btnPrimary} mt-4`}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden />
            Create rule
          </button>
        </div>
      ) : null}

      {!loading && rewardRule ? (
        <div className={tableScrollShell}>
          <table className="w-full text-left text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                <th className={`${thClass} w-1/4`}>Rule</th>
                <th className={thClass}>When</th>
                <th className={thClass}>Value</th>
              </tr>
            </thead>
            {ruleGroups(rewardRule).map(({ title, rows }) => (
              <tbody key={title} className="border-t border-border">
                {(rows.length ? rows : [["Not set", "—"]]).map(([when, value], index, all) => (
                  <tr key={when}>
                    {index === 0 ? (
                      <th scope="rowgroup" rowSpan={all.length} className="!align-top text-[13px] font-semibold text-stone-900">
                        {title}
                      </th>
                    ) : null}
                    <td className="text-stone-700">{when}</td>
                    <td className="font-semibold text-stone-900 tabular-nums">{value}</td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      ) : null}
    </div>
  );
};

export default RewardRules;
