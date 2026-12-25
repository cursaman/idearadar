import type { Idea } from "./data";
// Scenario inputs, not observed outcomes. Cost in 10,000 KRW; hours per paid job.
const estimates: Record<
  string,
  [cost: number, sales: number, production: number, revision: number]
> = {
  property: [2, 2, 5, 1],
  returns: [1, 2, 5, 1],
  "product-video": [3, 2, 5, 1],
  "short-clips": [1, 1.5, 5, 1],
  "print-quote": [3, 4, 12, 3],
  "quote-inbox": [5, 4, 18, 4],
  room: [3, 2, 4, 2],
  sellerradar: [3, 4, 10, 2],
  cert: [6, 6, 26, 6],
  review: [0.5, 2, 3, 1],
  "vercel-launch": [5, 6, 24, 5],
  live: [2, 2, 6, 2],
  minutes: [1, 1, 4, 1],
  paycheck: [3, 4, 13, 3],
  "zero-search": [1, 3, 6, 2],
  "excel-orders": [1, 2, 6, 1.5],
  "expo-leads": [4, 4, 14, 3],
  follow: [2, 3, 5, 2],
  franchise: [3, 4, 13, 3],
  routing: [3, 4, 11, 4],
  thumb: [2, 2, 4, 1],
  banner: [1, 1, 3, 1],
  menu: [8, 3, 8, 3],
  "product-page": [3, 2, 8, 2],
  "qr-parts": [3, 3, 9, 2],
  "app-repair": [0.5, 1, 3, 1],
  manual: [12, 8, 36, 8],
  pod: [1, 1, 4, 1],
  "ad-report": [1, 2, 6, 2],
  "test-bank": [5, 2, 5, 2],
  "booking-page": [3, 3, 9, 2],
  "email-flow": [1, 2, 5, 2],
  "faq-bot": [4, 4, 12, 4],
  handoff: [3, 3, 11, 3],
  branch: [2, 3, 8, 2],
  pickup: [3, 4, 14, 3],
  "proposal-deck": [1, 2, 7, 2],
  renew: [2, 3, 9, 3],
  sub: [1, 1, 5, 1],
  attendance: [1, 2, 4, 1],
  bulk: [6, 5, 22, 5],
  fit: [3, 3, 10, 3],
  localization: [4, 2, 4, 1],
  recipe: [3, 2, 7, 2],
  redirect: [1, 3, 7, 2],
  stock: [1, 3, 8, 2],
  dance: [1, 1, 3, 1],
  display: [1, 1, 3, 1],
  geo: [2, 2, 5, 1],
  icon: [2, 2, 5, 2],
};
export type Assumption = {
  price: number;
  cost: number;
  sales: number;
  production: number;
  revision: number;
};
export type Outcome = { balance: number; hours: number; hourly: number };
export type Sort = "hourly" | "balance" | "actual" | "score";
export const won = (value: number) =>
  Math.round(value).toLocaleString("ko-KR") + "원";
export function preset(i: Idea): Assumption | undefined {
  const entry = estimates[i.id],
    price = i.price.match(/(\d+(?:\.\d+)?)만 원/);
  if (!entry || !price) return;
  const [cost, sales, production, revision] = entry;
  return {
    price: Number(price[1]) * 10000,
    cost: cost * 10000,
    sales,
    production,
    revision,
  };
}
export function estimate(a: Assumption): Outcome {
  const balance = a.price - a.cost,
    hours = a.sales + a.production + a.revision;
  return { balance, hours, hourly: balance / hours };
}
export function measured(r: {
  received: number;
  refunds: number;
  costs: number;
  hours: number;
}): Outcome | undefined {
  if (
    !r ||
    ![r.received, r.refunds, r.costs, r.hours].every(
      (n) => Number.isFinite(n) && n >= 0,
    ) ||
    !r.hours
  )
    return;
  const balance = r.received - r.refunds - r.costs;
  return { balance, hours: r.hours, hourly: balance / r.hours };
}
export function valid(a: Assumption) {
  return (
    !!a &&
    [a.price, a.cost, a.sales, a.production, a.revision].every(
      (n) => Number.isFinite(n) && n >= 0 && n <= 1e9,
    ) &&
    estimate(a).hours > 0
  );
}
