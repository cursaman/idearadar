import { test, expect } from "@playwright/test";
import { ideas, pool } from "../../lib/data";
import { criteria, score, weights, type Mode } from "../../lib/ranking";
test("all eligible recommendations have complete evidence and eight-week plans", () => {
  expect(ideas).toHaveLength(50);
  expect(new Set(ideas.map((i) => i.id)).size).toBe(50);
  expect(new Set(ideas.flatMap((i) => i.sources.map((s) => s.url))).size).toBe(
    28,
  );
  for (const idea of ideas) {
    expect(idea.weeks, idea.id).toHaveLength(8);
    expect(idea.notes, idea.id).toHaveLength(criteria.length);
    expect(idea.sources.length, idea.id).toBeGreaterThan(0);
    for (const step of idea.weeks) {
      expect(
        step.every((value) => value.trim().length > 0),
        idea.id,
      ).toBeTruthy();
      expect(step[1].length, idea.id).toBeGreaterThan(25);
    }
    for (const source of idea.sources) {
      expect(new URL(source.url).protocol).toBe("https:");
      expect(source.finding.length).toBeGreaterThan(10);
      expect(source.limit.length).toBeGreaterThan(10);
    }
    for (const c of criteria) {
      expect(idea.scores[c.key]).toBeGreaterThanOrEqual(0);
      expect(idea.scores[c.key]).toBeLessThanOrEqual(5);
    }
    for (const mode of Object.keys(weights) as Mode[]) {
      expect(score(idea.scores, mode)).toBeGreaterThanOrEqual(60);
      expect(score(idea.scores, mode)).toBeLessThanOrEqual(100);
    }
  }
});
test("new categories, new plan export and saved progress work", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".app-shell")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await page.getByRole("button", { name: "디지털 상품", exact: true }).click();
  await expect(page.locator(".idea-row")).toHaveCount(1);
  await page
    .getByRole("button", {
      name: "AI로 학원 오답 유형별 복습지 만들기",
      exact: true,
    })
    .click();
  await page.getByRole("tab", { name: "8주 실행 기획서", exact: true }).click();
  await expect(page.locator(".week-card")).toHaveCount(8);
  await page
    .getByRole("button", { name: "1주차 완료 표시", exact: true })
    .click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "전체 기획서", exact: true }).click();
  expect((await download).suggestedFilename()).toBe(
    "idearadar-test-bank-8week.md",
  );
  await page.getByRole("button", { name: "닫기", exact: true }).click();
  await page.reload();
  await page.getByRole("textbox", { name: "아이템 검색" }).fill("복습지");
  await page.locator(".idea-title").click();
  await page.getByRole("tab", { name: "8주 실행 기획서", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "1주차 완료 해제", exact: true }),
  ).toBeVisible();
});
test("AI rankings, customer search and review steps", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".app-shell")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await expect(page.locator(".buyer")).toHaveCount(10);
  await page.getByRole("button", { name: "AI 활용만 보기" }).click();
  await expect(page.locator(".idea-row")).toHaveCount(16);
  for (const name of [
    "첫 매출 도전",
    "반복 매출",
    "성장 신호",
    "사업성 추천",
  ]) {
    await page.getByRole("tab", { name, exact: true }).click();
    const points = (
      await page.locator(".score-cell strong").allTextContents()
    ).map((x) => parseInt(x));
    expect(points).toHaveLength(16);
    expect(points.every((x, j) => x >= 60 && (!j || x <= points[j - 1]))).toBe(
      true,
    );
  }
  await page
    .getByRole("textbox", { name: "아이템 검색" })
    .fill("산업재 도매상");
  await expect(page.locator(".buyer")).toHaveCount(1);
  await page.locator(".idea-title").click();
  await expect(page.locator(".workflow")).toContainText("사람이 검수할 일");
});
test("discovery ranks 101 distinct candidates", async ({ page }) => {
  expect(new Set(pool.map((i) => i.id)).size).toBe(101);
  expect(new Set(pool.map((i) => i.name)).size).toBe(101);
  const eligible = pool.filter((i) =>
    (Object.keys(weights) as Mode[]).every((m) => score(i.scores, m) >= 60),
  );
  expect(ideas.map((i) => i.id)).toEqual(
    eligible
      .sort(
        (a, b) => score(b.scores) - score(a.scores) || a.id.localeCompare(b.id),
      )
      .slice(0, 50)
      .map((i) => i.id),
  );
  await page.goto("/");
  await expect(page.locator(".app-shell")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await page.locator(".discovery>summary").click();
  await expect(page.locator(".screen-results button")).toHaveCount(101);
  await page.getByLabel("전체 후보 검색").fill("쿠팡파트너스");
  await page.locator(".screen-results button").first().click();
  await expect(page.locator(".verdict")).toContainText("순위 밖");
  await page.keyboard.press("Escape");
  await page.getByLabel("전체 후보 검색").clear();
  await page.locator(".screen-tabs button").nth(1).click();
  await expect(page.locator(".screen-results button")).toHaveCount(50);
});
test("rank ranges, all fifty, cross-page comparison and plan search", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".app-shell")).toHaveAttribute(
    "data-ready",
    "true",
  );
  const row = page.locator(".idea-row");
  await row.first().locator("input").check();
  await page.getByRole("button", { name: "41–50위" }).click();
  await expect(row.first().locator(".rank")).toHaveText("41");
  await expect(row.last().locator(".rank")).toHaveText("50");
  await row.last().locator("input").check();
  await page.getByRole("button", { name: "비교하기", exact: true }).click();
  await expect(page.locator(".compare-grid article")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "50개 전체" }).click();
  await expect(row).toHaveCount(50);
  await page.getByRole("button", { name: "1–10위", exact: true }).click();
  await page.getByLabel("아이템 검색").fill("스크린샷 6종");
  await expect(row).toHaveCount(1);
  await page
    .getByRole("button", { name: "8주 실행 기획서", exact: true })
    .click();
  await expect(page.locator(".plan-card")).toHaveCount(50);
  await page.getByLabel("기획서 검색").fill("인수인계 카드");
  await expect(page.locator(".plan-card")).toHaveCount(1);
});
import { estimate, measured, preset, valid } from "../../lib/effort";
test("hourly scenarios cover all offers and exclude empty records", () => {
  for (const i of ideas) expect(valid(preset(i)!)).toBeTruthy();
  expect(
    estimate(preset(ideas.find((i) => i.id === "sellerradar")!)!).hourly,
  ).toBe(28750);
  expect(
    measured({ received: 100, refunds: 0, costs: 0, hours: 0 }),
  ).toBeUndefined();
  expect(
    measured({ received: 100, refunds: 50, costs: 70, hours: 2 })?.hourly,
  ).toBe(-10);
});
test("hourly rank, custom assumptions and actual cash remain separate", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".app-shell")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await page.getByRole("button", { name: "50개 전체" }).click();
  const amounts = page.locator(".idea-row .amount");
  await expect(amounts).toHaveCount(50);
  const rates = (
    await amounts.locator("div:first-child b").allTextContents()
  ).map((t) => Number(t.replace(/[^0-9-]/g, "")));
  expect(rates).toEqual([...rates].sort((a, b) => b - a));
  await page.locator(".idea-title").first().click();
  await page.getByLabel("건당 판매가 (원)").fill("1000000");
  await page.getByLabel("건당 직접비 (원)").fill("0");
  await page.getByLabel("영업·상담 (시간)").fill("0");
  await page.getByLabel("제작 (시간)").fill("1");
  await page.getByLabel("수정·지원 (시간)").fill("0");
  await page.getByRole("button", { name: "순위에 적용" }).click();
  await page.reload();
  await expect(amounts.first()).toContainText("1,000,000원");
  await page.getByRole("button", { name: "내 실적 시급" }).click();
  await expect(amounts).toHaveCount(0);
  await page.getByRole("button", { name: "건당 잔액", exact: true }).click();
  await page.locator(".idea-title").first().click();
  await page.getByRole("tab", { name: "8주 실행 기획서" }).click();
  await page.getByLabel("실제 입금 (원)").fill("50000");
  await page.getByLabel("총 작업시간").fill("2");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "내 실적 시급" }).click();
  await expect(amounts).toHaveCount(1);
  await expect(amounts.first()).toContainText("25,000원");
});
