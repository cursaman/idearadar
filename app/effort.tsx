import { useState } from "react";
import {
  estimate,
  valid,
  won,
  type Assumption,
  type Outcome,
} from "@/lib/effort";
const fields = [
  ["price", "건당 판매가 (원)"],
  ["cost", "건당 직접비 (원)"],
  ["sales", "영업·상담 (시간)"],
  ["production", "제작 (시간)"],
  ["revision", "수정·지원 (시간)"],
] as const;
export function EffortForm({
  initial,
  custom,
  save,
}: {
  initial: Assumption;
  custom?: Assumption;
  save: (a?: Assumption) => void;
}) {
  const [draft, set] = useState(custom ?? initial);
  const result = estimate(draft);
  return (
    <form
      className="effort-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid(draft)) save(draft);
      }}
    >
      <h3>한 건을 수주하면 시간당 얼마나 남을까요?</h3>
      <p>
        실패한 제안과 사전 준비 시간도 수주 건수로 나눠 포함하세요. 직접비에는
        외주·수수료·도구비를 반영하세요. 초기 예산과 주당 시간은 별도입니다.
      </p>
      <div>
        {fields.map(([k, label]) => (
          <label key={k}>
            {label}
            <input
              type="number"
              required
              min="0"
              max={k === "price" || k === "cost" ? 1e9 : 10000}
              step={k === "price" || k === "cost" ? 1 : 0.1}
              value={Number.isNaN(draft[k]) ? "" : draft[k]}
              onChange={(e) => set({ ...draft, [k]: e.target.valueAsNumber })}
            />
          </label>
        ))}
      </div>
      <strong>
        {valid(draft)
          ? won(result.balance) +
            " ÷ " +
            Number(result.hours.toFixed(2)) +
            "시간 = 시간당 " +
            won(result.hourly)
          : "금액과 시간을 입력하세요. 총시간은 0보다 커야 합니다."}
      </strong>
      <p>
        {custom ? "내 가정 적용 중" : "편집 예시"} · 이 브라우저에만 저장됩니다.
        실측값은 8주 실행 기획서에서 기록하세요.
      </p>
      <button className="button primary" disabled={!valid(draft)} type="submit">
        순위에 적용
      </button>{" "}
      <button
        className="button secondary"
        type="button"
        onClick={() => {
          set(initial);
          save();
        }}
      >
        기본값 복원
      </button>
    </form>
  );
}
export function Amount({
  result,
  actual = false,
  custom = false,
}: {
  result?: Outcome;
  actual?: boolean;
  custom?: boolean;
}) {
  if (!result) return null;
  return (
    <div className="amount">
      <div>
        <span>{actual ? "실적" : custom ? "내 가정" : "가정"} · 시간당</span>
        <b>{won(result.hourly)}</b>
      </div>
      <div>
        <span>{actual ? "누적" : "건당"} 잔액</span>
        <b>{won(result.balance)}</b>
      </div>
      <div>
        <span>총시간</span>
        <b>{Number(result.hours.toFixed(2))}시간</b>
      </div>
    </div>
  );
}
