/**
 * What every number means, in plain words. The pages, the charts and "How to read this" all use this list.
 * `ok`: the usual range as numbers, to say if a percentage needs a look.
 * `good`: "up" or "down", which direction is better; left out when neither is.
 */
export const METRICS = {
  gross: { label: "Order value", kind: "money", good: "up", means: "The value of all orders placed in these days, wallet money included.", sum: "Total of all orders", act: "Falling? Check visits, conversion and average order: sales are these three multiplied." },
  netSales: { label: "Net sales", kind: "money", good: "up", means: "What is left after cancelled, returned and undelivered items. Returns still on their way back are taken off too.", sum: "Order value − cancelled − returned − came back undelivered", act: "A big gap to order value means money is lost after the order. See Delivery and returns." },
  orders: { label: "Orders", good: "up", means: "Orders placed. Unpaid online attempts and exchange replacements are left out.", sum: "Count of orders", act: "Compare with visits: fewer visits is a marketing question, fewer orders per visit is a shop question." },
  aov: { label: "Average order", kind: "fullMoney", good: "up", means: "How much one order is worth on average.", sum: "Order value ÷ orders", act: "Raise it with sets, free delivery above an amount, or “goes well with” items." },
  visits: { label: "Visits", good: "up", means: "Times people opened the website or app. One person is counted once a day. Robots of Meta, Google and others are left out.", sum: "Count of browsers and phones, each once a day", act: "Falling? The table “Where visits come from” on Traffic shows which source dropped." },
  conversion: { ok: [1.5, 3], label: "Conversion", kind: "percent", good: "up", usual: "1.5–3%", means: "Out of 100 visits, how many end in an order.", sum: "Orders ÷ visits", act: "Sales funnel shows at which step people leave." },
  repeatRate: { ok: [20, 30], label: "Repeat orders", kind: "percent", good: "up", usual: "20–30%", means: "Share of orders from people who had bought before.", sum: "Orders by returning customers ÷ orders", act: "Low? Send offers to past buyers; it is cheaper than finding new ones." },
  rtoRate: { ok: [0, 15], label: "Came back undelivered", kind: "percent", good: "down", usual: "under 15%", means: "Sent items the customer never took (RTO). You pay delivery both ways.", sum: "Undelivered items ÷ items with a result", act: "Confirm cash orders by message, and check the cities where it happens most." },

  viewRate: { ok: [40, 60], label: "Saw a product", kind: "percent", good: "up", usual: "40–60%", means: "Share of visits that opened at least one product.", sum: "Visits with a product view ÷ visits", act: "Low? The home page or the ad does not lead to products people want." },
  cartRate: { ok: [5, 10], label: "Added to cart", kind: "percent", good: "up", usual: "5–10%", means: "Share of visits that put something in the cart.", sum: "Visits with a cart add ÷ visits", act: "Low? Check prices, photos and whether sizes are in stock." },
  cartLeft: { ok: [65, 75], label: "Carts left behind", kind: "percent", good: "down", usual: "about 70%", means: "Out of 100 visits with a cart, how many did not order.", sum: "1 − orders ÷ visits with a cart", act: "Send cart reminders, and show delivery cost early." },
  checkoutLeft: { ok: [20, 40], label: "Left at checkout", kind: "percent", good: "down", usual: "20–40%", means: "Started checkout but did not order.", sum: "1 − orders ÷ visits that began checkout", act: "Usually payment trouble, delivery cost or a long form. See Payments." },

  pagesPerVisit: { label: "Pages per visit", kind: "decimal", good: "up", usual: "3–6", means: "How many pages people look at in one visit.", sum: "Page views ÷ visits", act: "Low? Show related products and make the menu clearer." },
  visitMinutes: { label: "Time per visit", kind: "minutes", good: "up", usual: "2–4 min", means: "Time between the first and last action of a visit, counted up to one hour.", sum: "Total minutes ÷ visits", act: "Short visits with few pages mean the first page did not interest people." },
  bounceRate: { ok: [40, 55], label: "Left at once", kind: "percent", good: "down", usual: "40–55%", means: "Saw one page and left within half a minute (bounce).", sum: "Such visits ÷ visits", act: "High on one source? That ad or link brings the wrong people." },
  signups: { label: "New accounts", good: "up", means: "People who created an account.", sum: "Count of sign-ups", act: "Compare with visits: a good welcome offer raises it." },
  installs: { label: "App installs", good: "up", means: "Phones that opened the app for the first time.", sum: "Count of new app installs", act: "App customers usually buy more often than website visitors." },
  searches: { label: "Searches", means: "Times people used the search box, with or without a result.", sum: "Count of searches", act: "The words below show what customers want in their own language." },
  emptySearchRate: { ok: [0, 10], label: "Searches with no result", kind: "percent", good: "down", usual: "under 10%", means: "Searches that found nothing.", sum: "Empty searches ÷ searches", act: "Add these words to product names, or stock what people ask for." },
  productViews: { label: "Product views", good: "up", means: "Times a product page was opened.", sum: "Count of product views", act: "Compare with units sold in the table below." },

  units: { label: "Units sold", good: "up", means: "Pieces ordered, cancelled ones included.", sum: "Total quantity in orders", act: "See the table for which products carry it." },
  unitsPerOrder: { label: "Pieces per order", kind: "decimal", good: "up", usual: "1.3–2", means: "How many pieces one order has.", sum: "Units ÷ orders", act: "Offer sets or “buy 2” prices to raise it." },
  cartAdds: { label: "Cart adds", good: "up", means: "Times an item was put in a cart.", sum: "Count of cart adds", act: "Many adds and few sales point to price, delivery cost or payment." },
  wishes: { label: "Wishlist adds", good: "up", means: "Times an item was saved for later.", sum: "Count of wishlist adds", act: "Tell these people when the price drops." },
  reviews: { label: "New reviews", good: "up", means: "Reviews written by customers. Made-up reviewers are left out.", sum: "Count of reviews", act: "Ask for a review a few days after delivery." },
  rating: { label: "Average rating", kind: "stars", good: "up", usual: "4 or more", means: "Average stars of the new reviews.", sum: "Total stars ÷ reviews", act: "Below 4? Read the latest reviews for the same complaint." },

  newOrders: { label: "First-time buyers", good: "up", means: "Customers whose very first order was in these days.", sum: "Count of first orders", act: "This is how fast the customer base grows." },
  repeatOrders: { label: "Orders from past buyers", good: "up", means: "Orders from people who bought before.", sum: "Orders − first orders", act: "Keep it growing with new arrivals messages." },
  newAov: { label: "Average first order", kind: "fullMoney", good: "up", means: "Order size of first-time buyers.", sum: "Value of first orders ÷ first orders", act: "Should be well above what one new customer costs in ads." },
  repeatAov: { label: "Average repeat order", kind: "fullMoney", good: "up", means: "Order size of returning buyers.", sum: "Value of repeat orders ÷ repeat orders", act: "Usually higher than the first order. If not, show them better sets." },
  newSales: { label: "Sales from new buyers", kind: "money", good: "up", means: "Order value of first-time buyers.", sum: "Total of first orders", act: "Too large a share means past buyers do not come back." },
  repeatSales: { label: "Sales from past buyers", kind: "money", good: "up", means: "Order value of returning buyers.", sum: "Total of repeat orders", act: "The most dependable part of your sales." },

  adSpend: { label: "Ad spend", kind: "money", means: "Money spent on ads, from the imported ad reports.", sum: "Total of ad spend", act: "Read together with order value per ₹1 of ads." },
  roas: { label: "Order value per ₹1 of ads", kind: "times", good: "up", usual: "3× or more", means: "All orders divided by all ad spend, not only orders that came from ads.", sum: "Order value ÷ ad spend", act: "Below 2× the ads likely cost more than they earn." },
  adShare: { ok: [10, 25], label: "Ads as share of sales", kind: "percent", good: "down", usual: "10–25%", means: "How much of each ₹100 of orders goes to ads.", sum: "Ad spend ÷ order value", act: "Rising while sales stay flat: stop the weakest campaign first." },
  newCost: { label: "Cost of a new buyer", kind: "fullMoney", good: "down", usual: "below the first order", means: "Ad money spent for each first-time buyer.", sum: "Ad spend ÷ first-time buyers", act: "Compare with the average first order on the Customers page." },
  couponOrders: { label: "Orders with a coupon", means: "Orders that used a coupon code.", sum: "Count of such orders", act: "See the table for which codes bring new buyers." },
  couponRate: { ok: [20, 40], label: "Share using a coupon", kind: "percent", usual: "20–40%", means: "Out of 100 orders, how many used a code.", sum: "Coupon orders ÷ orders", act: "Very high means people wait for a code before they buy." },
  discount: { label: "Discount given", kind: "money", good: "down", means: "Money taken off by coupons.", sum: "Total of coupon discounts", act: "Worth it only when it brings orders you would not have had." },
  discountRate: { ok: [0, 10], label: "Discount share", kind: "percent", good: "down", usual: "under 10%", means: "Discount as a share of the price before it.", sum: "Discount ÷ (order value + discount)", act: "Rising? Set a minimum cart value on codes." },

  attempts: { label: "Online payment tries", means: "Orders where the customer chose to pay online.", sum: "Paid + unpaid online orders, also those the weekly clean-up removed", act: "The base for the success rate." },
  paid: { label: "Paid online", good: "up", means: "Online payments that went through.", sum: "Count of successful payments", act: "Compare with tries." },
  payRate: { ok: [85, 95], label: "Payment success", kind: "percent", good: "up", usual: "85–95%", means: "Out of 100 online payment tries, how many went through.", sum: "Paid ÷ tries", act: "A sudden drop is often the payment company. Check it the same day." },
  unpaidValue: { label: "Lost at payment", kind: "money", good: "down", means: "Value of orders whose online payment never went through.", sum: "Total of unpaid online orders", act: "Message these customers; many still want the item." },
  codShare: { ok: [50, 65], label: "Cash on delivery", kind: "percent", good: "down", usual: "50–65%", means: "Share of orders paid in cash at the door.", sum: "Cash orders ÷ orders", act: "Cash orders come back more often. A small discount for paying online helps." },
  codSales: { label: "Cash order value", kind: "money", means: "Value of cash on delivery orders.", sum: "Total of cash orders", act: "This money arrives only after delivery." },
  wallet: { label: "Paid from wallet", kind: "money", means: "Part of the orders paid with wallet money.", sum: "Total of wallet money used", act: "Refunds that come back as new orders." },
  refundDoneValue: { label: "Refunds paid", kind: "money", good: "down", means: "Refunds asked in these days that are finished.", sum: "Total of finished refunds", act: "Open Refunds to see the ones still waiting." },

  packDays: { label: "Time to send", kind: "days", good: "down", usual: "1–2 days", means: "From order confirmed to booked with the courier. Pickup is usually a few hours later.", sum: "Average over sent items", act: "Longer? Orders wait in packing or for stock." },
  roadDays: { label: "Time on the road", kind: "days", good: "down", usual: "3–5 days", means: "From booked with the courier to delivered.", sum: "Average over delivered items", act: "Compare couriers in the table below." },
  arrived: { label: "Items delivered", good: "up", means: "Items of these orders that reached the customer.", sum: "Delivered + exchanged + returned items", act: "Recent orders are still on the way, so this keeps growing." },
  cancelRate: { ok: [0, 10], label: "Cancelled orders", kind: "percent", good: "down", usual: "under 10%", means: "Orders where every item was cancelled.", sum: "Cancelled orders ÷ orders", act: "Often slow sending or a changed mind. Send faster." },
  returnRate: { ok: [10, 25], label: "Returns", kind: "percent", good: "down", usual: "10–25%", means: "Delivered items the customer sent back or asked to send back. Exchanges are counted on their own.", sum: "Returned items ÷ delivered items", act: "See the reasons and sizes below, then fix the size chart or photos." },
  exchangeRate: { ok: [5, 12], label: "Exchanges", kind: "percent", good: "down", usual: "5–12%", means: "Delivered items swapped, or asked to be swapped, for another size or colour. Refused exchanges are left out.", sum: "Exchanged items ÷ delivered items", act: "Better than a return, but often a size chart problem." },
  returnsAsked: { label: "Return requests", good: "down", means: "New return requests made in these days, for any order.", sum: "Count of requests", act: "Rising quickly? One product or batch may be faulty." },

  stockUnits: { label: "Pieces in stock", means: "All pieces of the products on sale, right now.", sum: "Total stock" },
  stockValue: { label: "Stock value", kind: "money", means: "What this stock would sell for at today’s prices.", sum: "Pieces × selling price" },
  out: { label: "Sold out, still wanted", good: "down", means: "No stock left, but people bought or viewed it in these days.", sum: "Count of products", act: "Refill these first: you lose sales every day." },
  low: { label: "Runs out in 2 weeks", good: "down", means: "At this selling speed the stock lasts less than 14 days.", sum: "Count of products", act: "Order more now." },
  still: { label: "Not selling", good: "down", means: "In stock, but not one sold in these days.", sum: "Count of products", act: "New photos, a lower price, or a set with a best seller." },
  stillValue: { label: "Money standing still", kind: "money", good: "down", means: "Selling value of the stock that is not selling.", sum: "Total of these products", act: "The longer it stands, the more it loses." },
  sellThrough: { label: "Sold of what you had", kind: "percent", good: "up", usual: "40–60% a season", means: "Share of the pieces you had that were sold.", sum: "Sold ÷ (sold + still in stock)" },
  cover: { label: "Days the stock lasts", usual: "45–90 days", means: "How long all stock lasts at this selling speed.", sum: "Stock ÷ pieces sold per day" },
  lostRate: { label: "Lost after the order", kind: "percent", good: "down", ok: [0, 30], usual: "under 30%", means: "Out of each ₹100 ordered, how much is cancelled, returned or comes back undelivered.", sum: "(Order value − net sales) ÷ order value", act: "Find the largest part: cancelled, returned or undelivered, and start there." },
  checkoutRate: { label: "Cart to checkout", kind: "percent", good: "up", ok: [45, 60], usual: "45–60%", means: "Out of 100 visits with a cart, how many began checkout.", sum: "Visits that began checkout ÷ visits with a cart", act: "Low? Show delivery cost and coupons in the cart itself." },
  signupRate: { label: "Visits that sign up", kind: "percent", good: "up", ok: [1, 3], usual: "1–3%", means: "Out of 100 visits, how many created an account.", sum: "New accounts ÷ visits", act: "A welcome offer for new accounts raises it." },
  signedInRate: { label: "Signed-in visits", kind: "percent", good: "up", means: "Share of visits by people who are signed in.", sum: "Signed-in visits ÷ visits", act: "Signed-in people can get cart and price reminders." },
  reviewRate: { label: "Items reviewed", kind: "percent", good: "up", ok: [5, 10], usual: "5–10%", means: "New reviews for every 100 delivered items.", sum: "New reviews ÷ delivered items", act: "Ask for a review a few days after delivery." },
  repeatSalesRate: { label: "Sales from past buyers, share", kind: "percent", good: "up", ok: [25, 40], usual: "25–40%", means: "How much of the order value comes from people who bought before.", sum: "Sales from past buyers ÷ order value", act: "Low? Bring past buyers back with new arrivals." },
  again30Rate: { label: "Bought again in 30 days", kind: "percent", good: "up", ok: [8, 15], usual: "8–15%", means: "First-time buyers of these days who ordered again within 30 days. Only buyers whose 30 days are over are counted.", sum: "Buyers who came back ÷ first-time buyers", act: "Send an offer two to three weeks after the first delivery." },
  again60Rate: { label: "Bought again in 60 days", kind: "percent", good: "up", ok: [12, 20], usual: "12–20%", means: "The same, within 60 days. Choose older days to see it.", sum: "Buyers who came back ÷ first-time buyers", act: "Compare with 30 days: a small rise means people forget you after the first month." },
  again90Rate: { label: "Bought again in 90 days", kind: "percent", good: "up", ok: [15, 27], usual: "15–27%", means: "The same, within 90 days. Choose older days to see it.", sum: "Buyers who came back ÷ first-time buyers", act: "This is the best single sign that customers like what they got." },
  payFailRate: { label: "Payments that failed", kind: "percent", good: "down", ok: [0, 10], usual: "under 10%", means: "Online payment tries the bank or payment company refused.", sum: "Failed ÷ tries", act: "Offer UPI first, and let people try again with one tap." },
  payLeftRate: { label: "Left while paying", kind: "percent", good: "down", ok: [0, 10], usual: "under 10%", means: "People who opened the payment page and never finished.", sum: "Not finished ÷ tries", act: "Send a payment link within the hour." },
  walletShare: { label: "Paid from wallet, share", kind: "percent", means: "Share of the order value paid with wallet money.", sum: "Wallet money used ÷ order value", act: "Shows how much refund money comes back as new orders." },
  refundRate: { label: "Refunds, share of sales", kind: "percent", good: "down", ok: [0, 12], usual: "under 12%", means: "Refunds asked in these days for every ₹100 of orders. Refused ones are left out.", sum: "Refund value ÷ order value", act: "Rising faster than sales? Look at returns and cancelled paid orders." },
  deliveredRate: { label: "Delivered so far", kind: "percent", means: "Items that reached the customer, out of all that were not cancelled.", sum: "Delivered items ÷ items not cancelled", act: "Recent orders are still on the way, so look at days at least two weeks old." },
  sentFastRate: { label: "Sent within 2 days", kind: "percent", good: "up", ok: [80, 95], usual: "80–95%", means: "Sent items that were booked with the courier within 48 hours of confirming.", sum: "Items sent in 48 hours ÷ sent items", act: "Low? Pack in the morning, and check stock before confirming." },
  roadFastRate: { label: "Arrived within 5 days", kind: "percent", good: "up", ok: [75, 90], usual: "75–90%", means: "Delivered items that took five days or less on the road.", sum: "Items in 5 days ÷ delivered items", act: "Compare couriers below and move orders to the faster one." },
  returnDoneRate: { label: "Returns, finished", kind: "percent", good: "down", means: "Delivered items that are already back with the courier or in the warehouse.", sum: "Finished returns ÷ delivered items", act: "These items can be checked and sold again." },
  returnOpenRate: { label: "Returns, still open", kind: "percent", good: "down", means: "Delivered items with a return asked or approved, not picked up yet.", sum: "Open returns ÷ delivered items", act: "High? Pickups are slow. Approve and book them faster." },
  returnValueRate: { label: "Returns by value", kind: "percent", good: "down", ok: [10, 25], usual: "10–25%", means: "Out of each ₹100 delivered, how much comes back.", sum: "Value of returned items ÷ value of delivered items", act: "Higher than returns by item? Your expensive products come back more." },
  orderReturnRate: { label: "Orders with a return", kind: "percent", good: "down", ok: [12, 30], usual: "12–30%", means: "Delivered orders where at least one item came back.", sum: "Orders with a returned item ÷ delivered orders", act: "Shows how many customers had a problem, not how many items." },
  returnRefusedRate: { label: "Returns refused", kind: "percent", means: "Return requests your team said no to.", sum: "Refused requests ÷ return requests", act: "High? Make the return rules clearer on the product page." },

  outRate: { label: "Products sold out, still wanted", kind: "percent", good: "down", ok: [0, 5], usual: "under 5%", means: "Share of products with no stock that people still bought or viewed.", sum: "Such products ÷ all products", act: "Refill these first." },
  lowRate: { label: "Products running out", kind: "percent", good: "down", means: "Share of products that last less than 14 days at this speed.", sum: "Such products ÷ all products", act: "Order more now." },
  stillRate: { label: "Products not selling", kind: "percent", good: "down", ok: [0, 20], usual: "under 20%", means: "Share of products with stock and not one sale in these days.", sum: "Such products ÷ all products", act: "New photos, a lower price, or a set with a best seller." },
  stillValueRate: { label: "Stock value standing still", kind: "percent", good: "down", ok: [0, 25], usual: "under 25%", means: "How much of your stock money is in products that do not sell.", sum: "Value of products not selling ÷ stock value", act: "The longer it stands, the more it loses." },
};

/** Compares a percentage with its usual range: "good", "usual", "look", or null when there is no range. */
export function judge(metric, value) {
  const { ok, good } = METRICS[metric];
  if (!ok || value === null || value === undefined) return null;
  const [low, high] = ok;
  if (value >= low && value <= high) return "usual";
  if (!good) return "look";
  return (good === "up") === value > high ? "good" : "look";
}
