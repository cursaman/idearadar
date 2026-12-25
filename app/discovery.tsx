"use client";
import { useState } from "react";
import { Compass, ChevronDown, ArrowUpRight } from "lucide-react";
import { pool, ideas, type Idea } from "@/lib/data";
import { fieldSources, floor, trials } from "@/lib/discovery";
import { score, criteria } from "@/lib/ranking";
const sorted = [...pool].sort(
  (a, b) => score(b.scores) - score(a.scores) || a.id.localeCompare(b.id),
);
const selected = new Set(ideas.map((i) => i.id));
const fresh = new Set(trials.map((i) => i.id));
const groups = ["전체", "선정", "순위 밖", "60점 미만"];
function status(i: Idea) {
  return selected.has(i.id) ? 1 : floor(i) < 60 ? 3 : 2;
}
const counts = groups.map(
  (_, k) => sorted.filter((i) => !k || status(i) === k).length,
);
const cutoff = score(ideas[ideas.length - 1].scores);
export function Discovery({ open }: { open: (i: Idea) => void }) {
  const [q, search] = useState("");
  const [group, pick] = useState(0);
  const results = sorted.filter(
    (i) =>
      (!group || status(i) === group) &&
      [i.customer, i.name, i.category, ...i.sources.map((s) => s.publisher)]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <details className="discovery">
      <summary>
        <Compass size={19} />
        <strong>아이템 발굴 방식</strong>
        <span>
          후보 {pool.length}개 → 추천 {ideas.length}개
        </span>
        <ChevronDown size={18} />
      </summary>
      <div className="discover-body">
        <h2>누가 어떤 일에 돈을 쓰는지부터 확인합니다</h2>
        <p>
          기존 후보 {pool.length - trials.length}개와 국내외 공개 자료를 참고해
          기획한 새 상품 {trials.length}개를 함께 평가했습니다. 새 상품 중{" "}
          {ideas.filter((i) => fresh.has(i.id)).length}개가 상위 50개에
          들었습니다. 각 후보는 판매 가설이며 후보 수만큼의 거래를 조사했다는
          뜻은 아닙니다.
        </p>
        <div className="route-grid">
          {[
            [
              "01　실제 발주 찾기",
              "위시켓의 성적서 자동화 공고처럼 누가 어떤 일을 맡기고 얼마를 제시했는지 봅니다. Upwork의 미국 거래 동향은 보조 자료로 씁니다.",
            ],
            [
              "02　가격과 범위 비교",
              "크몽 상품의 수정 횟수와 납품 범위를 확인하고 숨고의 분야별 평균과 구분합니다. 제시가와 실제 결제액을 따로 봅니다.",
            ],
            [
              "03　해외 사례의 국내 적용",
              "Intercom과 채널톡처럼 국내외 대안을 함께 살펴봅니다. 이미 도구가 있다면 설치·이관·검수에 비용을 낼 고객을 찾습니다. 국내 경쟁 강도는 미확인입니다.",
            ],
            [
              "04　1인 운영비 계산",
              "초기 예산과 주당 시간을 잡고 구독료·외주비·수정 시간을 반영합니다. 8주 기획서에서 비용을 바꿔 보고 실제 입금과 비교하세요.",
            ],
            [
              "05　8주 안에 첫 결제 시험",
              "1~2주에는 잠재 고객 5명과 시연을 준비하고 3~4주에 유료 견적을 제안합니다. 5~8주에는 납품 후 입금·재주문 여부를 확인합니다.",
            ],
            [
              "06　점수로 50개 선정",
              "네 가지 목적별 점수가 모두 60점 이상인 후보를 사업성 순으로 50개 선정합니다. 동점은 아이템 ID 오름차순입니다. 목적 전환은 선정된 50개의 순서만 바꿉니다.",
            ],
          ].map(([title, body]) => (
            <section key={title}>
              <b>{title}</b>
              <p>{body}</p>
            </section>
          ))}
        </div>
        <details className="bench">
          <summary>
            국내외 가격·발주·도입 사례 {fieldSources.length}건 보기
          </summary>
          {fieldSources.map((s) => (
            <article key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.publisher} · {s.title} ↗
              </a>
              <p>
                {s.finding} {s.limit}
              </p>
            </article>
          ))}
        </details>
        <h3>후보별 선정 결과</h3>
        <p>
          사업성 최고 {score(sorted[0].scores)}점 · 50위 {cutoff}점 · 90점 이상{" "}
          {sorted.filter((i) => score(i.scores) >= 90).length}개. 점수는 6가지
          항목의 편집 평가입니다. 별도 가산점은 없습니다.
        </p>
        <div className="screen-tabs">
          {groups.map((g, k) => (
            <button key={g} aria-pressed={k === group} onClick={() => pick(k)}>
              {g} {counts[k]}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="전체 후보 검색"
          placeholder="후보명, 주요 고객, 출처 검색"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <div className="screen-results" key={q + group}>
          {results.length === 0 && (
            <p>일치하는 후보가 없습니다. 검색어나 선정 조건을 바꿔보세요.</p>
          )}
          {results.map((i) => (
            <button key={i.id} onClick={() => open(i)}>
              <b>{score(i.scores)}점</b>
              <span>
                {i.name}
                <small>주요 고객 · {i.customer}</small>
                <small>
                  {status(i) === 1
                    ? "선정 · 사업성 " + (ideas.indexOf(i) + 1) + "위"
                    : status(i) === 3
                      ? "기준 미달 · 네 방식 중 최저 " + floor(i) + "점"
                      : "정원 초과 · " +
                        (score(i.scores) === cutoff
                          ? "50위와 동점"
                          : "50위보다 " +
                            (cutoff - score(i.scores)) +
                            "점 낮음")}{" "}
                  · {i.sources[0].publisher}
                </small>
              </span>
              <ArrowUpRight size={16} />
            </button>
          ))}
        </div>
      </div>
    </details>
  );
}
export function Verdict({ idea }: { idea: Idea }) {
  const low = criteria.filter(
    (c) => idea.scores[c.key] === Math.min(...Object.values(idea.scores)),
  );
  return (
    <div className="verdict">
      <strong>
        사업성 {score(idea.scores)}점 · {groups[status(idea)]} · 네 방식 중 최저{" "}
        {floor(idea)}점
      </strong>
      <p>
        가장 낮은 평가 항목은 {low.map((c) => c.label).join("·")}입니다.{" "}
        {idea.notes[criteria.indexOf(low[0])]}
      </p>
    </div>
  );
}
