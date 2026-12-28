export const plans = [
  { id: "free", name: "Free", price: 0, credits: 3, note: "Get your business organised." },
  { id: "pro", name: "Pro", price: 9900, credits: 30, note: "Build momentum with more AI." },
  {
    id: "business",
    name: "Business",
    price: 19900,
    credits: 100,
    note: "Market and sell more consistently.",
  },
  { id: "growth", name: "Growth", price: 39900, credits: 300, note: "More room for daily growth." },
] as const;
export const products = [
  { id: "credits", name: "25 AI credits", price: 4900, note: "Top up your AI Studio balance." },
  {
    id: "templates",
    name: "Client retention templates",
    price: 7900,
    note: "Booking, follow-up and win-back scripts.",
  },
  {
    id: "playbook",
    name: "30-day growth playbook",
    price: 14900,
    note: "A practical programme for getting repeat customers.",
  },
] as const;
export const kinds = [
  "customer",
  "sale",
  "expense",
  "invoice",
  "quote",
  "booking",
  "product",
  "order",
  "campaign",
  "support",
  "ai",
  "privacy",
] as const;
export type Kind = (typeof kinds)[number];
export const statuses: Record<Kind, readonly string[]> = {
  customer: ["Lead", "Active", "Inactive"],
  sale: ["Received", "Pending"],
  expense: ["Paid", "Unpaid"],
  invoice: ["Draft", "Sent", "Paid", "Void"],
  quote: ["Draft", "Sent", "Accepted", "Declined"],
  booking: ["Pending", "Confirmed", "Completed", "Cancelled"],
  product: ["Draft", "Published"],
  order: ["Received", "Confirmed", "Fulfilled", "Cancelled"],
  campaign: ["Draft", "Prepared"],
  support: ["Open", "Resolved"],
  ai: ["Saved"],
  privacy: ["Open", "Resolved"],
};
