import { test, expect } from "@playwright/test";
import { ideas } from "../../lib/data";
import { criteria, score, weights, type Mode } from "../../lib/ranking";
test("all eligible recommendations have complete evidence and eight-week plans", () => {
  expect(ideas).toHaveLength(30);
  expect(new Set(ideas.map((i) => i.id)).size).toBe(30);
  expect(new Set(ideas.flatMap((i) => i.sources.map((s) => s.url))).size).toBe(
    18,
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
  await page.getByRole("button", { name: "교육·코칭", exact: true }).click();
  await expect(page.locator(".idea-row")).toHaveCount(1);
  await page
    .getByRole("button", {
      name: "소기업 직원이 실제 보고서 1개를 완성하는 AI 실습 진행하기",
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
    "idearadar-ai-workshop-8week.md",
  );
  await page.getByRole("button", { name: "닫기", exact: true }).click();
  await page.reload();
  await page.getByRole("textbox", { name: "아이템 검색" }).fill("AI 실습");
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
  await expect(page.locator(".buyer")).toHaveCount(30);
  await page.getByRole("button", { name: "AI 활용만 보기" }).click();
  await expect(page.locator(".idea-row")).toHaveCount(18);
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
    expect(points).toHaveLength(18);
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
