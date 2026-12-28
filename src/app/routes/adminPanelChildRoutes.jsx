import { lazy } from "react";
import { Route, Navigate } from "react-router-dom";
import { PAGES as ANALYTICS_PAGES } from "../../portals/admin/features/analytics/analyticsPages";

// Each page is downloaded only when it is opened.
const Dashboard = lazy(() => import("../../portals/admin/features/dashboard/DashboardPage"));
const Categories = lazy(() => import("../../portals/admin/features/inventory/CategoriesPage"));
const Stockmanagement = lazy(() => import("../../portals/admin/features/inventory/StockManagementPage"));
const ItemDetails = lazy(() => import("../../portals/admin/features/inventory/ItemDetailsPage"));
const Banner = lazy(() => import("../../portals/admin/features/featured-banners/FeaturedBannersPage"));
const Brand = lazy(() => import("../../portals/admin/features/brands/BrandsPage"));
const Section = lazy(() => import("../../portals/admin/features/sections/LegacySectionsPage"));
const Feature = lazy(() => import("../../portals/admin/features/home-features/FeaturesPage"));
const FeatureForm = lazy(() => import("../../portals/admin/features/home-features/FeatureForm"));
const Filter = lazy(() => import("../../portals/admin/features/filters/FiltersPage"));
const FilterForm = lazy(() => import("../../portals/admin/features/filters/FilterForm"));
const CategoryForm = lazy(() => import("../../portals/admin/features/inventory/CategoryForm"));
const SubcategoryForm = lazy(() => import("../../portals/admin/features/inventory/SubcategoryForm"));
const SubcategoryEditStandalone = lazy(() => import("../../portals/admin/features/inventory/SubcategoryEditPage"));
const ItemForm = lazy(() => import("../../portals/admin/features/inventory/ItemForm"));
const BrandForm = lazy(() => import("../../portals/admin/features/brands/BrandForm"));
const SectionForm = lazy(() => import("../../portals/admin/features/sections/LegacySectionForm"));
const BannerForm = lazy(() => import("../../portals/admin/features/featured-banners/FeaturedBannerForm"));
const CouponForm = lazy(() => import("../../portals/admin/features/coupons/CouponForm"));
const CouponPage = lazy(() => import("../../portals/admin/features/coupons/CouponsPage"));
const CartChargeForm = lazy(() => import("../../portals/admin/features/cart-charges/CartChargeForm"));
const CartChargesPage = lazy(() => import("../../portals/admin/features/cart-charges/CartChargesPage"));
const PincodeForm = lazy(() => import("../../portals/admin/features/pincodes/PincodeForm"));
const PincodePage = lazy(() => import("../../portals/admin/features/pincodes/PincodesPage"));
const SplashForm = lazy(() => import("../../portals/admin/features/home-banners/HomeBannerForm"));
const SplashPage = lazy(() => import("../../portals/admin/features/home-banners/HomeBannersPage"));
const Delivery = lazy(() => import("../../portals/admin/features/delivery-charges/DeliveryPage"));
const SubAdmin = lazy(() => import("../../portals/admin/features/subadmins/SubadminsPage"));
const SubAdminForm = lazy(() => import("../../portals/admin/features/subadmins/SubadminForm"));
const ModuleAccessPage = lazy(() => import("../../portals/admin/features/subadmins/ModuleAccessPage"));
const SubadminUserModuleAccessPage = lazy(() => import("../../portals/admin/features/subadmins/SubadminUserModuleAccessPage"));
const Influencer = lazy(() => import("../../portals/admin/features/influencers/InfluencersPage"));
const InfluencerForm = lazy(() => import("../../portals/admin/features/influencers/InfluencerForm"));
const Deliveryagent = lazy(() => import("../../portals/admin/features/drivers/DriversPage"));
const DeliveryAgentForm = lazy(() => import("../../portals/admin/features/drivers/DriverForm"));
const DeliveryAgentDeliveries = lazy(() => import("../../portals/admin/features/drivers/DriverDeliveriesPage"));
const Warehouse = lazy(() => import("../../portals/admin/features/warehouses/WarehousesPage"));
const WarehouseForm = lazy(() => import("../../portals/admin/features/warehouses/WarehouseForm"));
const Showsubcategory = lazy(() => import("../../portals/admin/features/inventory/SubcategoriesPage"));
const ShowItems = lazy(() => import("../../portals/admin/features/inventory/ItemsPage"));
const InfluencerCoupons = lazy(() => import("../../portals/admin/features/influencers/InfluencerCouponsPage"));
const InfluencerCouponsForm = lazy(() => import("../../portals/admin/features/influencers/InfluencerCouponForm"));
const AnalyticsPage = lazy(() => import("../../portals/admin/features/analytics/AnalyticsPage"));
const EventLogPage = lazy(() => import("../../portals/admin/features/analytics/EventLogPage"));
const CouponAnalyticsDetail = lazy(() => import("../../portals/admin/features/coupons/CouponAnalyticsDetail"));
const InfluencerCouponManage = lazy(() => import("../../portals/admin/features/influencers/InfluencerCouponManagePage"));
const ExchangeForm = lazy(() => import("../../portals/admin/features/policies/ExchangeReasonForm"));
const Exchanges = lazy(() => import("../../portals/admin/features/policies/ExchangeReasonsPage"));
const Status = lazy(() => import("../../portals/admin/features/order-statuses/StatusesPage"));
const StatusPage = lazy(() => import("../../portals/admin/features/order-statuses/StatusForm"));
const Orders = lazy(() => import("../../portals/admin/features/orders/pages/OrdersListPage.jsx"));
const StaleOrdersPage = lazy(() => import("../../portals/admin/features/orders/pages/StaleOrdersPage.jsx"));
const ExchangeOrders = lazy(() => import("../../portals/admin/features/orders/pages/ExchangeOrdersPage.jsx"));
const ReturnOrders = lazy(() => import("../../portals/admin/features/orders/pages/ReturnOrdersPage.jsx"));
const SupportRoomPage = lazy(() => import("../../portals/admin/features/support-room/SupportRoomPage.jsx"));
const RefundsPage = lazy(() => import("../../portals/admin/features/orders/pages/RefundsPage.jsx"));
const Reviews = lazy(() => import("../../portals/admin/features/reviews/ReviewsPage"));
const Cancellation = lazy(() => import("../../portals/admin/features/policies/CancellationReasonsPage"));
const CancellationForm = lazy(() => import("../../portals/admin/features/policies/CancellationReasonForm"));
const Profile = lazy(() => import("../../portals/admin/features/profile/ProfilePage"));
const Central = lazy(() => import("../../portals/admin/features/inventory/CentralStockPage"));
const AdminNotificationsPage = lazy(() => import("../../portals/admin/features/notifications/AdminNotificationsPage"));
const AdminNotificationHistoryPage = lazy(() => import("../../portals/admin/features/notifications/AdminNotificationHistoryPage"));
const AdminNotificationTemplatesPage = lazy(() => import("../../portals/admin/features/notifications/AdminNotificationTemplatesPage"));
const AdminEmailTemplatesPage = lazy(() => import("../../portals/admin/features/notifications/AdminEmailTemplatesPage"));
const AdminBroadcastPage = lazy(() => import("../../portals/admin/features/notifications/AdminBroadcastPage"));
const AdminNotificationTestPage = lazy(() => import("../../portals/admin/features/notifications/AdminNotificationTestPage"));
const AdminWhatsappTemplatesPage = lazy(() => import("../../portals/admin/features/notifications/AdminWhatsappTemplatesPage"));
const AdminWhatsappMessagesPage = lazy(() => import("../../portals/admin/features/notifications/AdminWhatsappMessagesPage"));
const AdminNotificationSegmentsPage = lazy(() => import("../../portals/admin/features/notifications/AdminNotificationSegmentsPage"));
const ContactUs = lazy(() => import("../../portals/admin/features/contact-us/ContactUsPage"));
const SupportAgentList = lazy(() => import("../../portals/admin/features/support/agents/SupportAgentList"));
const SupportAgentForm = lazy(() => import("../../portals/admin/features/support/agents/SupportAgentForm"));
const OrderAgentList = lazy(() => import("../../portals/admin/features/order-agents/OrderAgentsPage"));
const OrderAgentForm = lazy(() => import("../../portals/admin/features/order-agents/OrderAgentForm"));
const SupportTicketList = lazy(() => import("../../portals/admin/features/support/tickets/SupportTicketList"));
const SupportTicketDetail = lazy(() => import("../../portals/admin/features/support/tickets/SupportTicketDetail"));
const SupportSettingsPage = lazy(() => import("../../portals/admin/features/support/settings/SupportSettingsPage"));
const SupportMetricsPage = lazy(() => import("../../portals/admin/features/support/metrics/SupportMetricsPage"));
const AuditLogsPage = lazy(() => import("../../portals/admin/features/audit-log/AuditLogsPage"));
const DataArchivePage = lazy(() => import("../../portals/admin/features/data-archive/DataArchivePage"));
const InventoryCodesPage = lazy(() => import("../../portals/admin/features/inventory/InventoryCodesPage"));
const InventoryCodeForm = lazy(() => import("../../portals/admin/features/inventory/InventoryCodeForm"));
const SkuFormulaListPage = lazy(() => import("../../portals/admin/features/inventory/SkuFormulaListPage"));
const SkuFormulaFormPage = lazy(() => import("../../portals/admin/features/inventory/SkuFormulaFormPage"));
const DesignerList = lazy(() => import("../../portals/admin/features/designers/DesignersPage"));
const DesignerForm = lazy(() => import("../../portals/admin/features/designers/DesignerForm"));
const DesignerInventory = lazy(() => import("../../portals/admin/features/designers/DesignerInventoryPage"));
const AdminDesignerInventoryEdit = lazy(() => import("../../portals/admin/features/designers/DesignerInventoryEditPage"));
const RewardForm = lazy(() => import("../../portals/admin/features/rewards/RewardForm"));
const Reward = lazy(() => import("../../portals/admin/features/rewards/RewardsPage"));
const UsersLayout = lazy(() => import("../../portals/admin/features/users/UsersLayout"));
const RealUsersManage = lazy(() => import("../../portals/admin/features/users/RealUsersPage"));
const FakeUsersManage = lazy(() => import("../../portals/admin/features/users/FakeUsersPage"));
const Referral = lazy(() => import("../../portals/admin/features/referral/ReferralsPage"));
const ReferralConfig = lazy(() => import("../../portals/admin/features/referral/ReferralConfigPage"));
const MoneyFeaturesHub = lazy(() => import("../../portals/admin/features/wallet/MoneyHubPage"));
const MoneyFeaturesCashWallet = lazy(() => import("../../portals/admin/features/wallet/CashWalletPage"));
const WalletChanges = lazy(() => import("../../portals/admin/features/wallet/WalletChangesPage"));
const WalletCustomer = lazy(() => import("../../portals/admin/features/wallet/WalletCustomerPage"));
const MoneyFeaturesPointsWallet = lazy(() => import("../../portals/admin/features/wallet/PointsWalletPage"));
const AppPopup = lazy(() => import("../../portals/admin/features/app-popup/AppPopupPage"));
const AppPopupForm = lazy(() => import("../../portals/admin/features/app-popup/AppPopupForm"));
const GiftItems = lazy(() => import("../../portals/admin/features/gift-items/GiftItemsPage"));
const GiftItemsForm = lazy(() => import("../../portals/admin/features/gift-items/GiftItemForm"));
const Gift = lazy(() => import("../../portals/admin/features/gift-cards/GiftCardsPage"));
const Giftform = lazy(() => import("../../portals/admin/features/gift-cards/GiftCardForm"));
const Sectionformnew = lazy(() => import("../../portals/admin/features/sections/SectionForm"));
const Sectionnew = lazy(() => import("../../portals/admin/features/sections/SectionsPage"));
const Faq = lazy(() => import("../../portals/admin/features/faq/FaqPage"));
const Blog = lazy(() => import("../../portals/admin/features/blog/BlogPage"));
const BlogDetail = lazy(() => import("../../portals/admin/features/blog/BlogDetailPage"));
const BlogForm = lazy(() => import("../../portals/admin/features/blog/BlogForm"));
const BlogCategory = lazy(() => import("../../portals/admin/features/blog/BlogCategoriesPage"));
const BlogComments = lazy(() => import("../../portals/admin/features/blog/BlogCommentsPage"));
const News = lazy(() => import("../../portals/admin/features/news/NewsPage"));
const NewsForm = lazy(() => import("../../portals/admin/features/news/NewsForm"));
const Marque = lazy(() => import("../../portals/admin/features/marquee/MarqueePage"));
const Feedback = lazy(() => import("../../portals/admin/features/feedback/FeedbackPage"));
const UsPolicy = lazy(() => import("../../portals/admin/features/policies/UspPoliciesPage"));
const UspPolicyForm = lazy(() => import("../../portals/admin/features/policies/UspPolicyForm"));
const CommunityHub = lazy(() => import("../../portals/admin/features/community/CommunityHub"));
const CommunityKeywords = lazy(() => import("../../portals/admin/features/community/CommunityKeywords"));
const CommunityContent = lazy(() => import("../../portals/admin/features/community/CommunityContent"));
const CommunityDesigners = lazy(() => import("../../portals/admin/features/community/CommunityDesigners"));
const CommunityProjects = lazy(() => import("../../portals/admin/features/community/CommunityProjects"));
const CommunityProjectCategories = lazy(() => import("../../portals/admin/features/community/CommunityProjectCategories"));
const CommunityReports = lazy(() => import("../../portals/admin/features/community/CommunityReports"));
const CommunityUsers = lazy(() => import("../../portals/admin/features/community/CommunityUsers"));
const CommunityOrders = lazy(() => import("../../portals/admin/features/community/CommunityOrders"));
const CommunitySources = lazy(() => import("../../portals/admin/features/community/CommunitySources"));
const CommunityAuditLog = lazy(() => import("../../portals/admin/features/community/CommunityAuditLog"));
const EarningsHub = lazy(() => import("../../portals/admin/features/earnings/EarningsHub"));
const EarningsPolicy = lazy(() => import("../../portals/admin/features/earnings/EarningsPolicy"));
const EarningsCommissions = lazy(() => import("../../portals/admin/features/earnings/EarningsCommissions"));
const EarningsPayouts = lazy(() => import("../../portals/admin/features/earnings/EarningsPayouts"));
const EarningsAttribution = lazy(() => import("../../portals/admin/features/earnings/EarningsAttribution"));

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
