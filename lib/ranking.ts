export const criteria = [
  {
    key: "demand",
    label: "지불 수요",
    weight: 25,
    description:
      "실제 발주·거래 자료가 있는가. 검색 관심만 있으면 보수적으로 평가합니다.",
  },
  {
    key: "reach",
    label: "고객 접근",
    weight: 20,
    description:
      "첫 고객을 특정하고 허용된 채널에서 유료 제안을 전달할 수 있는가.",
  },
  {
    key: "margin",
    label: "수익 구조",
    weight: 20,
    description:
      "도구·제작·수정·고객 지원 비용을 감안해 상품 범위를 통제할 수 있는가.",
  },
  {
    key: "execution",
    label: "시작 가능성",
    weight: 15,
    description:
      "작은 샘플부터 제작할 수 있는가. 필요한 기술·전문가를 고려합니다.",
  },
  {
    key: "repeat",
    label: "반복 매출",
    weight: 10,
    description: "고객에게 재구매 이유가 있고 매달 제공할 가치가 있는가.",
  },
  {
    key: "trend",
    label: "성장 신호",
    weight: 10,
    description: "최근 자료에서 해당 분야의 수요·유통·이용 확대가 관찰되는가.",
  },
] as const;
export type Scores = Record<(typeof criteria)[number]["key"], number>;
export type Mode = "balanced" | "first" | "recurring" | "trend";
export const weights: Record<Mode, number[]> = {
  balanced: [25, 20, 20, 15, 10, 10],
  first: [30, 25, 15, 20, 5, 5],
  recurring: [20, 15, 20, 10, 30, 5],
  trend: [20, 10, 15, 10, 10, 35],
};
export function score(s: Scores, mode: Mode = "balanced") {
  return Math.round(
    criteria.reduce((n, c, i) => n + (s[c.key] * weights[mode][i]) / 5, 0),
  );
}
