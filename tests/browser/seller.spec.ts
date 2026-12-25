import { test, expect } from "@playwright/test";
test("SellerRadar compares user files locally and keeps ambiguous items separate", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sellerradar.html");
  await expect(page.locator("tbody tr")).toHaveCount(5);
  const file = (csv: string) => ({
    name: "상품.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await page
    .getByLabel("쿠팡 파일")
    .setInputFiles(
      file(
        '관리코드,판매가,상품명\n001,"1,200",공\n002,3000,장갑\n002,2000,장갑\n003,500,핀\n004,1800,컵\n005,1000,끈',
      ),
    );
  await expect(page.locator("tbody tr")).toHaveCount(0);
  await page
    .getByLabel("스마트스토어 파일")
    .setInputFiles(
      file(
        "상품명,관리코드,판매가\n공,001,1500\n장갑,002,3000\n컵,004,1800\n검정끈,005,1000\n커버,006,500",
      ),
    );
  await expect(page.locator("tbody tr")).toHaveCount(6);
  await expect(page.locator("tbody tr").first()).toContainText("-300원");
  await page.getByRole("button", { name: /검토 필요/ }).click();
  await expect(page.locator("tbody tr")).toHaveCount(2);
  const result = page.waitForEvent("download");
  await page.getByRole("button", { name: "결과 CSV 받기" }).click();
  expect((await result).suggestedFilename()).toBe("상품_대조표.csv");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
