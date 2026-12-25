import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "IdeaRadar — 근거로 찾고, 실행으로 검증하는 사업 아이템",
  description:
    "출처가 있는 사업 아이템 추천. 고객, 판매 상품, 평가 근거와 첫 매출을 검증하는 8주 실행 계획을 비교하세요.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
import "./radar.css";
