import { Route, Navigate } from "react-router-dom";
import Dashboard from "../admin/components/Dashboard/Dashboard";
import Categories from "../admin/components/inventory/category";
import Stockmanagement from "../admin/components/inventory/Stockmanagement";
import ItemDetails from "../admin/components/inventory/Itemdetails";
import Banner from "../admin/components/Banner/Banner";
import Brand from "../admin/components/Brands/Brands";
import Section from "../admin/components/Section/Section";
import Feature from "../admin/components/Features/Feature";
import FeatureForm from "../admin/components/Features/FeatureForm";
import Filter from "../admin/components/Filter/Filter";
import FilterForm from "../admin/components/Filter/FilterForm";
import CategoryForm from "../admin/components/inventory/CategoryForm";
import SubcategoryForm from "../admin/components/inventory/SubcategoryForm";
import SubcategoryEditStandalone from "../admin/components/inventory/SubcategoryEditStandalone";
import ItemForm from "../admin/components/inventory/ItemForm";
import BrandForm from "../admin/components/Brands/BrandForm";
import SectionForm from "../admin/components/Section/SectionForm";
import BannerForm from "../admin/components/Banner/BannerForm";
import CouponForm from "../admin/components/coupon/couponform";
import CouponPage from "../admin/components/coupon/coupon";
import CartChargeForm from "../admin/components/cart/cartform";
import CartChargesPage from "../admin/components/cart/cart";
import PincodeForm from "../admin/components/Pincode/pincodefor";
import PincodePage from "../admin/components/Pincode/pincode";
import SplashForm from "../admin/components/splash/splashform";
import SplashPage from "../admin/components/splash/splash";
import Delivery from "../admin/components/Delivery/Delivery";
import SubAdmin from "../admin/components/create subadmin/subadmin";
import SubAdminForm from "../admin/components/create subadmin/subadminform";
import ModuleAccessPage from "../admin/components/create subadmin/ModuleAccessPage";
import SubadminUserModuleAccessPage from "../admin/components/create subadmin/SubadminUserModuleAccessPage";
import Influencer from "../admin/components/influencer/influencer";
import InfluencerForm from "../admin/components/influencer/influuencerform";
import Deliveryagent from "../admin/components/Deliveryagent/Deliveryagent";
import DeliveryAgentForm from "../admin/components/Deliveryagent/Deliveryagentform";
import DeliveryAgentDeliveries from "../admin/components/Deliveryagent/DeliveryAgentDeliveries";
import Warehouse from "../admin/components/Warehouse/Warehouse";
import WarehouseForm from "../admin/components/Warehouse/WarehouseForm";
import Showsubcategory from "../admin/components/inventory/showsubcategory";
import ShowItems from "../admin/components/inventory/ShowItems";
import InfluencerCoupons from "../admin/components/influencer/influencercoupon";
import InfluencerCouponsForm from "../admin/components/influencer/influencercouponform";
import AnalyticsPage from "../admin/components/analytics/AnalyticsPage";
import EventLogPage from "../admin/components/analytics/EventLogPage";
import { PAGES as ANALYTICS_PAGES } from "../admin/components/analytics/analyticsPages";
import CouponAnalyticsDetail from "../admin/components/coupon/CouponAnalyticsDetail";
import InfluencerCouponManage from "../admin/components/influencer/influencercouponmanagement";
import ExchangeForm from "../admin/components/Policy/exchnagePolicyform";
import Exchanges from "../admin/components/Policy/exchangePolicy";
import Status from "../admin/components/Status/Status";
import StatusPage from "../admin/components/Status/Statusform";
import Orders from "../admin/features/orders/pages/OrdersListPage.jsx";
import StaleOrdersPage from "../admin/features/orders/pages/StaleOrdersPage.jsx";
import ExchangeOrders from "../admin/features/orders/pages/ExchangeOrdersPage.jsx";
import ReturnOrders from "../admin/features/orders/pages/ReturnOrdersPage.jsx";
import SupportRoomPage from "../admin/features/supportRoom/SupportRoomPage.jsx";
import RefundsPage from "../admin/features/orders/pages/RefundsPage.jsx";
import Reviews from "../admin/components/Review/Reviews";
import Cancellation from "../admin/components/Policy/cancellationPolicy";
import CancellationForm from "../admin/components/Policy/cancellationform";
import Profile from "../admin/components/Profile/Profile";
import Central from "../admin/components/inventory/centralstock";
import AdminNotificationsPage from "../admin/components/notifications/AdminNotificationsPage";
import AdminNotificationHistoryPage from "../admin/components/notifications/AdminNotificationHistoryPage";
import AdminNotificationTemplatesPage from "../admin/components/notifications/AdminNotificationTemplatesPage";
import AdminEmailTemplatesPage from "../admin/components/notifications/AdminEmailTemplatesPage";
import AdminBroadcastPage from "../admin/components/notifications/AdminBroadcastPage";
import AdminNotificationTestPage from "../admin/components/notifications/AdminNotificationTestPage";
import AdminWhatsappTemplatesPage from "../admin/components/notifications/AdminWhatsappTemplatesPage";
import AdminWhatsappMessagesPage from "../admin/components/notifications/AdminWhatsappMessagesPage";
import AdminNotificationSegmentsPage from "../admin/components/notifications/AdminNotificationSegmentsPage";
import ContactUs from "../admin/components/ContactUs/ContactUs";
import SupportAgentList from "../admin/components/support/agents/SupportAgentList";
import SupportAgentForm from "../admin/components/support/agents/SupportAgentForm";
import OrderAgentList from "../admin/components/orderAgent/OrderAgentList";
import OrderAgentForm from "../admin/components/orderAgent/OrderAgentForm";
import SupportTicketList from "../admin/components/support/tickets/SupportTicketList";
import SupportTicketDetail from "../admin/components/support/tickets/SupportTicketDetail";
import SupportSettingsPage from "../admin/components/support/settings/SupportSettingsPage";
import SupportMetricsPage from "../admin/components/support/metrics/SupportMetricsPage";
import AuditLogsPage from "../admin/components/audit/AuditLogsPage";
import DataArchivePage from "../admin/components/dataArchive/DataArchivePage";
import InventoryCodesPage from "../admin/components/inventory/InventoryCodesPage";
import InventoryCodeForm from "../admin/components/inventory/InventoryCodeForm";
import SkuFormulaListPage from "../admin/components/inventory/SkuFormulaListPage";
import SkuFormulaFormPage from "../admin/components/inventory/SkuFormulaFormPage";
import DesignerList from "../admin/components/designer/DesignerList";
import DesignerForm from "../admin/components/designer/DesignerForm";
import DesignerInventory from "../admin/components/designer/DesignerInventory";
import AdminDesignerInventoryEdit from "../admin/components/designer/AdminDesignerInventoryEdit";
import RewardForm from "../admin/components/reward/RewardForm";
import Reward from "../admin/components/reward/Reward";
import UsersLayout from "../admin/components/users/UsersLayout";
import RealUsersManage from "../admin/components/users/RealUsersManage";
import FakeUsersManage from "../admin/components/users/FakeUsersManage";
import Referral from "../admin/components/Refferal/Refferal";
import ReferralConfig from "../admin/components/Refferal/ReferralConfig";
import MoneyFeaturesHub from "../admin/components/moneyFeatures/MoneyFeaturesHub";
import MoneyFeaturesCashWallet from "../admin/components/moneyFeatures/MoneyFeaturesCashWallet";
import WalletChanges from "../admin/components/moneyFeatures/WalletChanges";
import WalletCustomer from "../admin/components/moneyFeatures/WalletCustomer";
import MoneyFeaturesPointsWallet from "../admin/components/moneyFeatures/MoneyFeaturesPointsWallet";
import AppPopup from "../admin/components/AppPopup/AppPopup";
import AppPopupForm from "../admin/components/AppPopup/AppPopupForm";
import GiftItems from "../admin/components/GiftItems/GiftItems";
import GiftItemsForm from "../admin/components/GiftItems/GiftItemsForm";
import Gift from "../admin/components/Gift/Giftcard";
import Giftform from "../admin/components/Gift/GIftform";
import Sectionformnew from "../admin/components/Section/Sectionformnew";
import Sectionnew from "../admin/components/Section/Sectionnew";
import Faq from "../admin/components/Faq/Faq";
import Blog from "../admin/components/Blog/Blog";
import BlogDetail from "../admin/components/Blog/BlogDetail";
import BlogForm from "../admin/components/Blog/BlogForm";
import BlogCategory from "../admin/components/Blog/BlogCategory";
import BlogComments from "../admin/components/Blog/BlogComments";
import News from "../admin/components/news/News";
import NewsForm from "../admin/components/news/NewsForm";
import Marque from "../admin/components/Marque/Marque";
import Feedback from "../admin/components/Feedback/Feedback";
import UsPolicy from "../admin/components/Policy/uspPolicy";
import UspPolicyForm from "../admin/components/Policy/UspPolicyForm";
import CommunityHub from "../admin/components/community/CommunityHub";
import CommunityKeywords from "../admin/components/community/CommunityKeywords";
import CommunityContent from "../admin/components/community/CommunityContent";
import CommunityDesigners from "../admin/components/community/CommunityDesigners";
import CommunityProjects from "../admin/components/community/CommunityProjects";
import CommunityProjectCategories from "../admin/components/community/CommunityProjectCategories";
import CommunityReports from "../admin/components/community/CommunityReports";
import CommunityUsers from "../admin/components/community/CommunityUsers";
import CommunityOrders from "../admin/components/community/CommunityOrders";
import CommunitySources from "../admin/components/community/CommunitySources";
import CommunityAuditLog from "../admin/components/community/CommunityAuditLog";
import EarningsHub from "../admin/components/earnings/EarningsHub";
import EarningsPolicy from "../admin/components/earnings/EarningsPolicy";
import EarningsCommissions from "../admin/components/earnings/EarningsCommissions";
import EarningsPayouts from "../admin/components/earnings/EarningsPayouts";
import EarningsAttribution from "../admin/components/earnings/EarningsAttribution";

/** Shared routes for /admin/* and /subadmin/* (same components). */
export const adminPanelChildRoutes = [
  <Route key="dashboard" path="dashboard" element={<Dashboard />} />,
  <Route key="active-users-redirect" path="active-users" element={<Navigate to="users/real" replace />} />,
  <Route key="users" path="users" element={<UsersLayout />}>
    <Route index element={<Navigate to="real" replace />} />
    <Route path="real" element={<RealUsersManage />} />
    <Route path="fake" element={<FakeUsersManage />} />
  </Route>,
  <Route key="inv-cat" path="inventory/categories" element={<Categories />} />,
  <Route key="inv-cat-cr" path="inventory/categories/create" element={<CategoryForm />} />,
  <Route key="inv-cat-ed" path="inventory/categories/edit/:id" element={<CategoryForm />} />,
  <Route key="subcats" path="subcategoriess" element={<Showsubcategory />} />,
  <Route key="items" path="items" element={<ShowItems />} />,
  // Standalone edit route before :categoryId/edit/:id (else "edit" is parsed as categoryId)
  <Route key="inv-sc-standalone" path="inventory/subcategories/edit/:id" element={<SubcategoryEditStandalone />} />,
  <Route key="inv-sc" path="inventory/subcategories/:categoryId" element={<Showsubcategory key="one-category" />} />,
  <Route key="inv-sc-cr" path="inventory/subcategories/:categoryId/create" element={<SubcategoryForm />} />,
  <Route key="inv-sc-ed" path="inventory/subcategories/:categoryId/edit/:id" element={<SubcategoryForm />} />,
  <Route key="inv-it" path="inventory/items/:categoryId/:subcategoryId" element={<ShowItems key="one-subcategory" />} />,
  <Route key="inv-it-cr" path="inventory/items/:categoryId/:subcategoryId/create" element={<ItemForm />} />,
  <Route key="inv-it-ed" path="inventory/items/:categoryId/:subcategoryId/edit/:id" element={<ItemForm />} />,
  <Route key="inv-it-detail" path="inventory/items/:itemId" element={<ItemDetails />} />,
  <Route key="inv-stock" path="inventory/stock-management" element={<Stockmanagement />} />,
  <Route key="inv-central" path="inventory/central" element={<Central />} />,
  <Route key="inv-ic" path="inventory-codes" element={<InventoryCodesPage />} />,
  <Route key="inv-ic-sku" path="inventory-codes/sku-formula" element={<SkuFormulaListPage />} />,
  <Route key="inv-ic-sku-new" path="inventory-codes/sku-formula/new" element={<SkuFormulaFormPage />} />,
  <Route key="inv-ic-sku-ed" path="inventory-codes/sku-formula/edit/:id" element={<SkuFormulaFormPage />} />,
  <Route key="inv-ic-cr" path="inventory-codes/create" element={<InventoryCodeForm />} />,
  <Route key="inv-ic-ed" path="inventory-codes/edit/:id" element={<InventoryCodeForm />} />,
  <Route key="banners" path="banners" element={<Banner />} />,
  <Route key="banners-cr" path="banners/create" element={<BannerForm />} />,
  <Route key="banners-ed" path="banners/edit/:id" element={<BannerForm />} />,
  <Route key="app-popup" path="app-popup" element={<AppPopup />} />,
  <Route key="app-popup-cr" path="app-popup/create" element={<AppPopupForm />} />,
  <Route key="app-popup-ed" path="app-popup/edit/:id" element={<AppPopupForm />} />,
  <Route key="gift-items" path="gift-items" element={<GiftItems />} />,
  <Route key="gift-items-cr" path="gift-items/create" element={<GiftItemsForm />} />,
  <Route key="gift-items-ed" path="gift-items/edit/:id" element={<GiftItemsForm />} />,
  <Route key="brands" path="brands" element={<Brand />} />,
  <Route key="brands-cr" path="brands/create" element={<BrandForm />} />,
  <Route key="brands-ed" path="brands/edit/:id" element={<BrandForm />} />,
  <Route key="sections" path="sections" element={<Section />} />,
  <Route key="sections-cr" path="sections/create" element={<SectionForm />} />,
  <Route key="sections-ed" path="sections/edit/:id" element={<SectionForm />} />,
  <Route key="features" path="features" element={<Feature />} />,
  <Route key="features-cr" path="features/create" element={<FeatureForm />} />,
  <Route key="features-ed" path="features/edit/:id" element={<FeatureForm />} />,
  <Route key="filters" path="filters" element={<Filter />} />,
  <Route key="filters-cr" path="filters/create" element={<FilterForm />} />,
  <Route key="filters-ed" path="filters/edit/:id" element={<FilterForm />} />,
  <Route key="feedback" path="feedback" element= {<Feedback/>}/>,
  <Route key="gift" path="gift" element={<Gift />} />,
  <Route key="gift-cr" path="gift/create" element={<Giftform />} />,
  <Route key="gift-ed" path="gift/edit/:id" element={<Giftform />} />,
  <Route key="coupons" path="coupons" element={<CouponPage />} />,
  <Route key="coupons-cr" path="coupons/create" element={<CouponForm />} />,
  <Route key="coupons-ed" path="coupons/edit/:id" element={<CouponForm />} />,
  <Route key="analytics" path="analytics" element={<Navigate to="overview" replace />} />,
  ...Object.keys(ANALYTICS_PAGES).map((name) => (
    <Route key={`analytics-${name}`} path={`analytics/${name}`} element={<AnalyticsPage key={name} name={name} />} />
  )),
  <Route key="analytics-events" path="analytics/events" element={<EventLogPage />} />,
  <Route key="coupon-an" path="coupon-analytics" element={<Navigate to="../analytics/marketing" replace />} />,
  <Route key="coupon-an-d" path="coupon-analytics/:id" element={<CouponAnalyticsDetail />} />,
  <Route key="cart" path="cart-charges" element={<CartChargesPage />} />,
  <Route key="cart-cr" path="cart-charges/create" element={<CartChargeForm />} />,
  <Route key="cart-ed" path="cart-charges/edit/:id" element={<CartChargeForm />} />,
  <Route key="pin" path="pincode" element={<PincodePage />} />,
  <Route key="pin-cr" path="pincode/create" element={<PincodeForm />} />,
  <Route key="pin-ed" path="pincode/edit/:pincode" element={<PincodeForm />} />,
  <Route key="rewards" path="rewards" element={<Navigate to="money-features/points-wallet" replace />} />,
  <Route key="wallet" path="wallet" element={<Reward/>}/>,
  <Route key="rewards-cr" path="rewards/create" element={<RewardForm/>}/>,
    <Route key="rewards-ed" path="rewards/edit/:id" element={<RewardForm/>}/>,
    <Route key="sections" path="section" element={<Sectionnew/>}/>,
    <Route key="sections-cr" path="section/create" element={<Sectionformnew/>}/>,
      <Route key="sections-ed" path="section/edit/:id" element={<Sectionformnew/>}/>,
      <Route key="faq" path="faq" element={<Faq/>}/>,
      <Route key="blog" path="blog" element={<Blog />} />,
      <Route key="blog-detail" path="blog/detail/:id" element={<BlogDetail />} />,
      <Route key="blog-categories" path="blog/categories" element={<BlogCategory />} />,
      <Route key="blog-comments" path="blog/comments" element={<BlogComments />} />,
      <Route key="blog-cr" path="blog/create" element={<BlogForm />} />,
      <Route key="blog-ed" path="blog/edit/:id" element={<BlogForm />} />,
      <Route key="news" path="news" element={<News />} />,
      <Route key="news-cr" path="news/create" element={<NewsForm />} />,
      <Route key="news-ed" path="news/edit/:id" element={<NewsForm />} />,
      <Route key="marque" path="marque" element={<Marque/>}/>,

  <Route key="splash" path="splash" element={<SplashPage />} />,
  <Route key="splash-f" path="banner-form" element={<SplashForm />} />,
  <Route key="splash-f-id" path="banner-form/:id" element={<SplashForm />} />,
  <Route key="delivery" path="delivery" element={<Delivery />} />,
  <Route key="orders" path="orders" element={<Orders />} />,
  <Route key="orders-support" path="orders/support" element={<SupportRoomPage />} />,
  <Route key="orders-refunds" path="orders/refunds" element={<RefundsPage />} />,
  <Route key="orders-stale" path="orders/stale" element={<StaleOrdersPage />} />,
  <Route key="exchange-orders" path="exchange-orders" element={<ExchangeOrders />} />,
  <Route key="return-orders" path="return-orders" element={<ReturnOrders />} />,
  <Route key="subadm" path="subadmin" element={<SubAdmin />} />,
  <Route key="subadm-cr" path="subadmin/create" element={<SubAdminForm />} />,
  <Route key="subadm-ed" path="subadmin/edit/:id" element={<SubAdminForm />} />,
  <Route key="subadm-ma" path="subadmin/module-access" element={<ModuleAccessPage />} />,
  <Route key="subadm-uma" path="subadmin/:id/module-access" element={<SubadminUserModuleAccessPage />} />,
  <Route key="status" path="status" element={<Status />} />,
  <Route key="status-cr" path="status/create" element={<StatusPage />} />,
  <Route key="status-ed" path="status/edit/:id" element={<StatusPage />} />,
  <Route key="inf" path="influencer" element={<Influencer />} />,
  <Route key="inf-cr" path="influencer/create" element={<InfluencerForm />} />,
  <Route key="inf-ed" path="influencer/edit/:id" element={<InfluencerForm />} />,
  <Route key="drv" path="driver" element={<Deliveryagent />} />,
  <Route key="drv-cr" path="driver/create" element={<DeliveryAgentForm />} />,
  <Route key="drv-ed" path="driver/edit/:id" element={<DeliveryAgentForm />} />,
  <Route key="drv-del" path="driver/:id/deliveries" element={<DeliveryAgentDeliveries />} />,
  <Route key="des" path="designer" element={<DesignerList />} />,
  <Route key="des-cr" path="designer/create" element={<DesignerForm />} />,
  <Route key="des-ed" path="designer/edit/:id" element={<DesignerForm />} />,
  <Route key="des-inv" path="designer/inventory" element={<DesignerInventory />} />,
  <Route key="des-inv-ed" path="designer/inventory/edit/:id" element={<AdminDesignerInventoryEdit />} />,
  <Route key="ex" path="exchange" element={<Exchanges />} />,
  <Route key="ex-cr" path="exchange/create" element={<ExchangeForm />} />,
  <Route key="ex-ed" path="exchange/edit/:id" element={<ExchangeForm />} />,
  <Route key="can" path="cancellation" element={<Cancellation />} />,
  <Route key="can-cr" path="cancellation/create" element={<CancellationForm />} />,
  <Route key="can-ed" path="cancellation/edit/:id" element={<CancellationForm />} />,
  <Route key="wh" path="warehouse" element={<Warehouse />} />,
  <Route key="wh-cr" path="warehouse/create" element={<WarehouseForm />} />,
  <Route key="wh-ed" path="warehouse/edit/:id" element={<WarehouseForm />} />,
  <Route key="stocks" path="stocks" element={<Stockmanagement />} />,
  <Route key="inf-cp" path="influencer/coupons" element={<InfluencerCoupons />} />,
  <Route key="inf-cp-cr" path="influencer/coupons/create" element={<InfluencerCouponsForm />} />,
  <Route key="inf-cp-ed" path="influencer/coupons/edit/:id" element={<InfluencerCouponsForm />} />,
  <Route key="inf-cp-m" path="influencer/:id/coupons" element={<InfluencerCouponManage />} />,
  <Route key="rev" path="reviews" element={<Reviews />} />,
  <Route key="ref" path="referral" element={<Navigate to="money-features/refer-earn" replace />} />,
  <Route key="mf-index" path="money-features" element={<MoneyFeaturesHub />} />,
  <Route key="mf-cash" path="money-features/cash-wallet" element={<MoneyFeaturesCashWallet />} />,
  <Route key="mf-points" path="money-features/points-wallet" element={<MoneyFeaturesPointsWallet />} />,
  <Route key="mf-cash-cust" path="money-features/cash-wallet/customer/:userId" element={<WalletCustomer from="cash-wallet" />} />,
  <Route key="mf-points-cust" path="money-features/points-wallet/customer/:userId" element={<WalletCustomer from="points-wallet" />} />,
  <Route key="mf-changes" path="money-features/changes" element={<WalletChanges />} />,
  <Route key="mf-refer" path="money-features/refer-earn" element={<Referral />} />,
  <Route key="mf-refer-config" path="money-features/refer-earn/config" element={<ReferralConfig />} />,
  <Route key="mf-wallet-redirect" path="money-features/wallet" element={<Navigate to="money-features/cash-wallet" replace />} />,
  <Route key="mf-giftcard-redirect" path="money-features/gift-card" element={<Navigate to="gift" replace />} />,
  <Route key="mf-gift-redirect" path="money-features/gift" element={<Navigate to="gift" replace />} />,
  <Route key="mf-giftcard-alt-redirect" path="money-features/giftcard" element={<Navigate to="gift" replace />} />,
  <Route key="mf-coins-redirect" path="money-features/redeem-coins" element={<Navigate to="money-features/points-wallet" replace />} />,
  <Route key="community" path="community" element={<CommunityHub />} />,
  <Route key="community-kw" path="community/keywords" element={<CommunityKeywords />} />,
  <Route key="community-content" path="community/content" element={<CommunityContent />} />,
  <Route key="community-designers" path="community/designers" element={<CommunityDesigners />} />,
  <Route key="community-projects" path="community/projects" element={<CommunityProjects />} />,
  <Route key="community-project-cats" path="community/project-categories" element={<CommunityProjectCategories />} />,
  <Route key="community-reports" path="community/reports" element={<CommunityReports />} />,
  <Route key="community-users" path="community/users" element={<CommunityUsers />} />,
  <Route key="community-orders" path="community/orders" element={<CommunityOrders />} />,
  <Route key="community-sources" path="community/sources" element={<CommunitySources />} />,
  <Route key="community-audit" path="community/audit-log" element={<CommunityAuditLog />} />,
  <Route key="earnings" path="earnings" element={<EarningsHub />} />,
  <Route key="earnings-policy" path="earnings/policy" element={<EarningsPolicy />} />,
  <Route key="earnings-commissions" path="earnings/commissions" element={<EarningsCommissions />} />,
  <Route key="earnings-payouts" path="earnings/payouts" element={<EarningsPayouts />} />,
  <Route key="earnings-attribution" path="earnings/attribution" element={<EarningsAttribution />} />,
  <Route key="prof" path="profile" element={<Profile />} />,
  <Route key="contact" path="contact-us" element={<ContactUs />} />,
  <Route key="sup-tix" path="support-tickets" element={<SupportTicketList />} />,
  <Route key="sup-tix-settings" path="support-tickets/settings" element={<SupportSettingsPage />} />,
  <Route key="sup-tix-metrics" path="support-tickets/metrics" element={<SupportMetricsPage />} />,
  <Route key="sup-tix-d" path="support-tickets/:id" element={<SupportTicketDetail />} />,
  <Route key="sup-ag" path="support-agents" element={<SupportAgentList />} />,
  <Route key="sup-ag-cr" path="support-agents/create" element={<SupportAgentForm />} />,
  <Route key="sup-ag-ed" path="support-agents/edit/:id" element={<SupportAgentForm />} />,
  <Route key="oa-list" path="order-agents" element={<OrderAgentList />} />,
  <Route key="oa-cr" path="order-agents/create" element={<OrderAgentForm />} />,
  <Route key="oa-ed" path="order-agents/edit/:id" element={<OrderAgentForm />} />,
  <Route key="notif" path="notifications" element={<AdminNotificationsPage />} />,
  <Route key="notif-sent" path="notifications/sent" element={<AdminNotificationHistoryPage />} />,
  <Route key="notif-hist" path="notifications/history" element={<AdminNotificationHistoryPage />} />,
  <Route key="notif-tpl" path="notifications/templates" element={<AdminNotificationTemplatesPage />} />,
  <Route key="notif-email" path="notifications/email-templates" element={<AdminEmailTemplatesPage />} />,
  <Route key="notif-bc" path="notifications/broadcast" element={<AdminBroadcastPage />} />,
  <Route key="notif-test" path="notifications/test" element={<AdminNotificationTestPage />} />,
  <Route key="notif-wa-tpl" path="notifications/whatsapp-templates" element={<AdminWhatsappTemplatesPage />} />,
  <Route key="notif-wa-msg" path="notifications/whatsapp-messages" element={<AdminWhatsappMessagesPage />} />,
  <Route key="notif-segments" path="notifications/segments" element={<AdminNotificationSegmentsPage />} />,
  <Route key="audit" path="audit-logs" element={<AuditLogsPage />} />,
  <Route key="data-archive" path="data-archive" element={<DataArchivePage />} />,
  <Route key="usp" path="usp" element={<UsPolicy />} />,
  <Route key="usp-cr" path="usp/create" element={<UspPolicyForm />} />,
  <Route key="usp-ed" path="usp/edit/:id" element={<UspPolicyForm />} />,
];
