import { useNavigate } from "react-router-dom";
import { useAdminPanelBasePath } from "../../../context/AdminPanelBasePathContext";
import { formPageWrap, FormSection } from "./influencerShared";
import { Crumbs } from "../../ui/Crumbs";

const InfluencerCouponForm = () => {
  const navigate = useNavigate();
  const basePath = useAdminPanelBasePath();
  const ap = (suffix) =>
    `${basePath}/${String(suffix || "").replace(/^\/+/, "")}`.replace(/\/+/g, "/");

  return (
    <div className={formPageWrap}>
      <Crumbs
        title="Influencer coupon form"
        onBack={() => navigate(ap("influencer/coupons"))}
      />
      <FormSection title="Not in use" hint="Attach and detach coupons from the influencer coupons list.">
        <p className="text-[12px] text-stone-600">
          This route is reserved. Open{" "}
          <button
            type="button"
            className="font-medium text-brand-600 hover:underline"
            onClick={() => navigate(ap("influencer/coupons"))}
          >
            Influencer coupons
          </button>{" "}
          and select an influencer to manage their coupons.
        </p>
      </FormSection>
    </div>
  );
};

export default InfluencerCouponForm;
