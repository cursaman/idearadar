import { test, expect } from "@playwright/test";
test("ranking, search, sources and playbook are connected", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "어떤 사업을 시작할까요?" }),
  ).toBeVisible();
  await expect(page.locator(".idea-row")).toHaveCount(10);
  await page.getByRole("tab", { name: "첫 매출 도전", exact: true }).click();
  await expect(
    page.getByRole("tab", { name: "첫 매출 도전", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await page.getByRole("textbox", { name: "아이템 검색" }).fill("Vercel");
  await expect(page.locator(".idea-row")).toHaveCount(1);
  await page.locator(".idea-title").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("tab", { name: "근거 자료 6" }).click();
  await expect(
    page.getByText("이 자료로 단정할 수 없는 것").first(),
  ).toBeVisible();
  await page.getByRole("tab", { name: "8주 실행 기획서", exact: true }).click();
  await expect(page.locator(".week-card")).toHaveCount(8);
  await page
    .getByRole("button", { name: "1주차 완료 표시", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "1주차 완료 해제", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "전체 기획서", exact: true }).click();
  expect((await download).suggestedFilename()).toContain(
    "vercel-launch-8week.md",
  );
  await page.getByRole("button", { name: "닫기", exact: true }).click();
  await page.reload();
  await page.getByRole("textbox", { name: "아이템 검색" }).fill("Vercel");
  await page.locator(".idea-title").click();
  await page.getByRole("tab", { name: "8주 실행 기획서", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "1주차 완료 해제", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("saved items persist, comparison and suitability filters work", async ({
  page,
}) => {
  await page.goto("/");
  const rows = page.locator(".idea-row");
  const name = await rows.first().locator(".idea-title").innerText();
  await rows
    .first()
    .getByRole("button", { name: `${name} 저장`, exact: true })
    .click();
  await rows.nth(0).locator("input[type=checkbox]").check();
  await rows.nth(1).locator("input[type=checkbox]").check();
  await page.getByRole("button", { name: "비교하기", exact: true }).click();
  await expect(page.locator(".compare-grid article")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await page.reload();
  await page.getByRole("button", { name: /저장한 아이템/ }).click();
  await expect(page.locator(".idea-row")).toHaveCount(1);
  await expect(page.locator(".idea-title")).toHaveText(name);
  await page
    .getByRole("button", { name: "내 조건으로 찾기", exact: true })
    .click();
  await page.getByLabel("주요 역량").selectOption("개발·데이터");
  await page.getByRole("button", { name: "이 조건으로 아이템 보기" }).click();
  await expect(page.locator(".idea-row")).toHaveCount(22);
  await page
    .getByRole("textbox", { name: "아이템 검색" })
    .fill("존재하지않는아이템");
  await expect(page.getByText("조건에 맞는 아이템이 없어요.")).toBeVisible();
});
test("desktop and mobile layouts have no horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto("/");
  await expect(page.locator(".app-shell")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await page.screenshot({
    path: "../../work/idearadar-desktop.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.locator(".app-shell")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await expect(
    page.getByRole("heading", { name: "어떤 사업을 시작할까요?" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: "../../work/idearadar-mobile.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "메뉴 열기" }).click();
  await page.getByRole("button", { name: "근거 자료실", exact: true }).click();
  await expect(page.locator(".source-card")).toHaveCount(37);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
test("actual income records persist and remain separate from scenarios", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".app-shell")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await page.getByLabel("아이템 검색").fill("상품 사진으로 광고영상");
  await page
    .getByRole("button", {
      name: "상품 사진으로 광고영상 3편 만들어주기",
      exact: true,
    })
    .click();
  await page.getByRole("tab", { name: "8주 실행 기획서", exact: true }).click();
  await page.getByLabel("실제 입금 (원)", { exact: true }).fill("300000");
  await page.getByLabel("직접 비용 (원)", { exact: true }).fill("50000");
  await page.getByLabel("총 작업시간", { exact: true }).fill("10");
  await expect(page.locator(".actual-record")).toContainText("250,000원");
  await expect(page.locator(".actual-record")).toContainText("25,000원");
  await page.reload();
  await expect(page.locator(".app-shell")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await page.getByLabel("아이템 검색").fill("상품 사진으로 광고영상");
  await page
    .getByRole("button", {
      name: "상품 사진으로 광고영상 3편 만들어주기",
      exact: true,
    })
    .click();
  await page.getByRole("tab", { name: "8주 실행 기획서", exact: true }).click();
  await expect(page.getByLabel("실제 입금 (원)", { exact: true })).toHaveValue(
    "300000",
  );
  const response = await page.request.get("/business-plan.md");
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain("8주 출시·매출 검증 기획서");
});
