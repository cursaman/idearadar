"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowDownWideNarrow,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Code2,
  Compass,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Flag,
  Globe2,
  Layers3,
  LayoutGrid,
  ListChecks,
  Menu,
  Play,
  Radar,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Table2,
  Target,
  TrendingUp,
  Video,
  Wallet,
  X,
  ShoppingBag,
  Film,
  BarChart3,
  Scale,
  BookOpen,
  RotateCcw,
} from "lucide-react";
import { EffortForm, Amount } from "./effort";
import {
  estimate,
  measured,
  preset,
  valid,
  won,
  type Outcome,
  type Assumption,
  type Sort,
} from "@/lib/effort";
import { Discovery, Verdict } from "./discovery";
import { ideas, pool, checked, type Idea } from "@/lib/data";
import { criteria, score, weights, type Mode } from "@/lib/ranking";

type View = "ranking" | "saved" | "sources" | "plans";
type DialogState =
  | { type: "idea"; idea: Idea; tab: "overview" | "plan" | "sources" }
  | { type: "method" }
  | { type: "profile" }
  | { type: "compare" }
  | null;
const modes: { id: Mode; label: string; desc: string }[] = [
  {
    id: "balanced",
    label: "사업성 추천",
    desc: "수요·고객 접근·수익 구조를 균형 있게 봅니다.",
  },
  {
    id: "first",
    label: "첫 매출 도전",
    desc: "작은 유료 상품과 고객 접근 가능성을 우선합니다.",
  },
  {
    id: "recurring",
    label: "반복 매출",
    desc: "고객이 다시 구매할 이유를 더 크게 반영합니다.",
  },
  {
    id: "trend",
    label: "성장 신호",
    desc: "시장·검색·플랫폼의 최근 변화에 더 무게를 둡니다.",
  },
];
const iconMap = {
  video: Video,
  table: Table2,
  code: Code2,
  globe: Globe2,
  bag: ShoppingBag,
  search: Search,
  film: Film,
  flag: Flag,
};
const categories = ["전체", ...new Set(ideas.map((idea) => idea.category))];
const skills = [
  "모든 역량",
  "기획·운영",
  "디자인·영상",
  "개발·데이터",
  "언어·리서치",
  "전문가 협업",
];
const storageKey = "idearadar-state-v1";
const sourceList = Array.from(
  new Map(pool.flatMap((i) => i.sources).map((s) => [s.url, s])).values(),
);

function IdeaIcon({ idea, size = 22 }: { idea: Idea; size?: number }) {
  const Icon = iconMap[idea.icon as keyof typeof iconMap] || Compass;
  return (
    <span className={`idea-icon ${idea.color}`}>
      <Icon size={size} />
    </span>
  );
}
function Evidence({ value }: { value: Idea["evidence"] }) {
  return (
    <span
      className={`evidence ${value === "높음" ? "high" : value === "보통" ? "medium" : "explore"}`}
    >
      <span />
      {value === "높음"
        ? "직접 수요 신호"
        : value === "보통"
          ? "간접 수요 신호"
          : "추가 검증 필요"}
    </span>
  );
}

function exportPlan(idea: Idea) {
  const content = `# ${idea.name}\n\n조사 기준: ${checked}\n평가 점수는 공개 기준에 따른 편집 평가이며 수익 예측이 아닙니다.\n\n## 주요 고객\n${idea.customer}\n\n## 판매 상품\n${idea.product}${idea.ai ? "\n\n## AI가 맡는 일\n" + idea.ai.task + "\n\n## 사람이 검수할 일\n" + idea.ai.review : ""}\n\n## 검증용 가격 가설\n${idea.price}\n${idea.scope}\n\n## 추천 이유\n${idea.reason}\n\n## 주요 위험\n${idea.risk}\n\n## 8주 실행 계획\n${idea.weeks.map((w, i) => `\n### ${i + 1}주차 — ${w[0]}\n${w[1]}\n완료 결과물: ${w[2]}\n`).join("")}\n## 수익 기록\n실제 입금액, 환불, 도구비, 외주비, 작업시간을 별도 기록합니다.\n순현금 결과 = 입금액 - 환불 - 직접 비용. 세전이며 본인 노동비·세금은 별도 검토합니다.\n관심 응답이나 희망 예산을 매출로 기록하지 않습니다.\n\n## 확대 판단\n유료 고객의 실제 이용과 재구매 의사, 작업시간을 확인합니다. 결제가 없으면 고객·문제·가격을 재검토하고 광고·개발비 확대를 보류합니다.\n\n## 근거 자료\n${idea.sources.map((s) => `- ${s.publisher} / ${s.title} / ${s.date}\n  ${s.url}\n  관찰: ${s.finding}\n  한계: ${s.limit}`).join("\n")}\n`;
  const url = URL.createObjectURL(
    new Blob([content], { type: "text/markdown;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `idearadar-${idea.id}-8week.md`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Home() {
  const [view, setView] = useState<View>("ranking");
  const [sort, setSort] = useState<Sort>("hourly");
  const [custom, setCustom] = useState<Record<string, Assumption>>({});
  const [actual, setActual] = useState<Record<string, Outcome>>({});
  const [mode, setMode] = useState<Mode>("balanced");
  const [pageRange, setPageRange] = useState<number | null>(0);
  const [planQuery, setPlanQuery] = useState("");
  const [onlyAI, setOnlyAI] = useState(false);
  const [category, setCategory] = useState("전체");
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [loaded, setLoaded] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [toast, setToast] = useState("");
  const [budget, setBudget] = useState(100);
  const [hours, setHours] = useState(40);
  const [skill, setSkill] = useState("모든 역량");
  const [profile, setProfile] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey) || "{}");
      if (Array.isArray(raw.saved))
        setSaved(
          raw.saved.filter(
            (x: unknown) =>
              typeof x === "string" && pool.some((i) => i.id === x),
          ),
        );
      if (Array.isArray(raw.done))
        setDone(raw.done.filter((x: unknown) => typeof x === "string"));
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ saved, done }));
      } catch {
        setToast(
          "브라우저 저장 공간에 기록할 수 없어요. 설정을 확인해 주세요.",
        );
      }
    }
  }, [saved, done, loaded]);
  useEffect(() => {
    if (dialog) {
      trigger.current = document.activeElement as HTMLElement;
      modal.current?.showModal();
    } else {
      modal.current?.close();
      trigger.current?.focus();
    }
  }, [!!dialog]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2400);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (dialog) return;
    const values: Record<string, Outcome> = {};
    for (const idea of pool) {
      try {
        const r = measured(
          JSON.parse(
            localStorage.getItem("idearadar-record-" + idea.id) || "null",
          ),
        );
        if (r) values[idea.id] = r;
      } catch {}
    }
    setActual(values);
  }, [dialog]);
  useEffect(() => {
    try {
      const store = JSON.parse(
        localStorage.getItem("idearadar-effort-v1") || "{}",
      );
      setCustom(
        Object.fromEntries(
          ideas
            .filter((i) => valid(store[i.id]))
            .map((i) => [i.id, store[i.id]]),
        ),
      );
    } catch {}
  }, []);
  function apply(id: string, a?: Assumption) {
    const next = { ...custom };
    if (a) next[id] = a;
    else delete next[id];
    setCustom(next);
    setPageRange(0);
    if (sort !== "balance") setSort("hourly");
    try {
      localStorage.setItem("idearadar-effort-v1", JSON.stringify(next));
      setToast(
        a
          ? "내 가정을 반영해 순위를 계산했습니다."
          : "기본 가정으로 복원했습니다.",
      );
    } catch {
      setToast("현재 창에만 적용했습니다.");
    }
    setDialog(null);
  }
  const amounts = useMemo(() => {
    const results: Record<string, Outcome> = {};
    if (sort === "actual") return actual;
    for (const i of ideas) {
      const a = custom[i.id] ?? preset(i);
      if (a) results[i.id] = estimate(a);
    }
    return results;
  }, [custom, sort, actual]);
  const basis =
    sort === "score"
      ? modes.find((m) => m.id === mode)!.label
      : sort === "hourly"
        ? "시간당 잔액"
        : sort === "balance"
          ? "건당 잔액"
          : "내 실적 시급";
  const filtered = useMemo(
    () =>
      (view === "saved" ? pool : ideas)
        .filter(
          (i) =>
            (sort !== "actual" || !!amounts[i.id]) &&
            (!onlyAI || !!i.ai) &&
            (view !== "saved" || saved.includes(i.id)) &&
            (category === "전체" || i.category === category) &&
            `${i.name} ${i.short} ${i.customer} ${i.skill} ${i.category} ${i.product} ${i.ai ? "AI " + i.ai.task : ""}`
              .toLowerCase()
              .includes(query.toLowerCase()) &&
            (!profile ||
              (i.budget <= budget &&
                i.hours <= hours &&
                (skill === "모든 역량" || i.skill === skill))),
        )
        .sort(
          (a, b) =>
            (sort === "score"
              ? 0
              : (amounts[b.id]?.[sort === "balance" ? "balance" : "hourly"] ??
                  -Infinity) -
                (amounts[a.id]?.[sort === "balance" ? "balance" : "hourly"] ??
                  -Infinity)) ||
            score(b.scores, mode) - score(a.scores, mode) ||
            a.id.localeCompare(b.id),
        ),
    [
      sort,
      amounts,
      view,
      onlyAI,
      saved,
      category,
      query,
      profile,
      budget,
      hours,
      skill,
      mode,
    ],
  );
  function toggleSaved(id: string) {
    setSaved((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
    );
  }
  function navigate(next: View) {
    setView(next);
    setPlanQuery("");
    setPageRange(0);
    setCategory("전체");
    setOnlyAI(false);
    setQuery("");
    setMobile(false);
  }
  function openIdea(
    idea: Idea,
    tab: "overview" | "plan" | "sources" = "overview",
  ) {
    setDialog({ type: "idea", idea, tab });
  }
  function toggleCompare(id: string) {
    setCompare((old) => {
      if (old.includes(id)) return old.filter((x) => x !== id);
      if (old.length >= 3) {
        setToast("아이템은 최대 3개까지 비교할 수 있어요.");
        return old;
      }
      return [...old, id];
    });
  }
  const browse =
    view === "ranking" &&
    sort !== "actual" &&
    !query &&
    !onlyAI &&
    !profile &&
    category === "전체";
  const start = browse && pageRange !== null ? pageRange : 0;
  const visible =
    browse && pageRange !== null ? filtered.slice(start, start + 10) : filtered;
  const plans = ideas.filter((i) =>
    [i.name, i.customer, i.category]
      .join(" ")
      .toLowerCase()
      .includes(planQuery.trim().toLowerCase()),
  );
  const highlights = filtered.filter((i) => i.ai);
  return (
    <div className="app-shell" data-ready={loaded}>
      <aside className={`sidebar ${mobile ? "is-open" : ""}`}>
        <a className="brand" href="/" aria-label="IdeaRadar 홈">
          <span className="brand-mark">
            <Radar size={25} />
          </span>
          <span>
            idea<span className="brand-light">radar</span>
            <small>아이디어레이더</small>
          </span>
        </a>
        <div className="workspace-label">YOUR NEXT OPPORTUNITY</div>
        <nav aria-label="주 메뉴">
          <button
            className={view === "ranking" ? "active" : ""}
            onClick={() => navigate("ranking")}
          >
            <Compass size={19} />
            아이템 탐색<span className="nav-count">{ideas.length}</span>
          </button>
          <button
            className={view === "saved" ? "active" : ""}
            onClick={() => navigate("saved")}
          >
            <Bookmark size={19} />
            저장한 아이템<span className="nav-count muted">{saved.length}</span>
          </button>
          <button
            className={view === "plans" ? "active" : ""}
            onClick={() => navigate("plans")}
          >
            <ListChecks size={19} />
            8주 실행 기획서
          </button>
          <button
            className={view === "sources" ? "active" : ""}
            onClick={() => navigate("sources")}
          >
            <BookOpen size={19} />
            근거 자료실
          </button>
        </nav>
        <div className="sidebar-divider" />
        <button
          className="method-nav"
          onClick={() => setDialog({ type: "method" })}
        >
          <Scale size={18} />
          평가 기준 알아보기
          <ArrowUpRight size={15} />
        </button>
        <div className="side-note">
          <span className="small-icon">
            <ShieldCheck size={19} />
          </span>
          <strong>근거가 있는 선택</strong>
          <p>
            인기만으로 순위를 매기지 않아요.
            <br />
            자료와 판단을 함께 공개합니다.
          </p>
          <button onClick={() => setDialog({ type: "method" })}>
            어떻게 평가하나요? <ArrowRight size={14} />
          </button>
        </div>
        <a className="site-plan-download" href="/business-plan.md" download>
          <Download size={15} />
          사업 기획서
        </a>
        <div className="sidebar-bottom">
          <span className="avatar">IR</span>
          <div>
            <strong>나의 아이템 노트</strong>
            <small>현재 브라우저에 저장</small>
          </div>
          <span className="status-dot" />
        </div>
      </aside>
      {mobile && (
        <button
          className="mobile-overlay"
          aria-label="메뉴 닫기"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-menu icon-button"
              aria-label="메뉴 열기"
              onClick={() => setMobile(true)}
            >
              <Menu size={21} />
            </button>
            <span>IdeaRadar</span>
            <ChevronRight size={14} />
            <strong>
              {view === "ranking"
                ? "아이템 탐색"
                : view === "saved"
                  ? "저장한 아이템"
                  : view === "sources"
                    ? "근거 자료실"
                    : "8주 실행 기획서"}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="research-date">
              <span />
              조사 기준 {checked}
            </span>
            <button
              className="icon-button"
              aria-label="평가 도움말"
              onClick={() => setDialog({ type: "method" })}
            >
              <CircleHelp size={19} />
            </button>
          </div>
        </header>
        <main id="main-content">
          <div className="asof">
            조사 기준 {checked} · 근거 자료 {sourceList.length}건
          </div>
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span />
                IDEA RADAR / 8 WEEK PLAYBOOK
              </div>
              <h1>
                {view === "ranking" ? (
                  <>
                    어떤 사업을 <span>시작할까요?</span>
                  </>
                ) : view === "saved" ? (
                  "가능성을 모아두세요."
                ) : view === "sources" ? (
                  "추천의 출처를 확인하세요."
                ) : (
                  "아이디어를 실행으로."
                )}
              </h1>
              <p>
                {view === "ranking"
                  ? "사업 50개의 시간당 잔액을 비교하고, 상세 화면에서 내 단가와 작업시간으로 바꿔보세요."
                  : view === "saved"
                    ? "저장한 아이템을 비교하고, 이번 주 실행할 하나를 골라보세요."
                    : view === "sources"
                      ? "발표일과 실제 관찰 기간, 자료가 말해주지 않는 한계까지 함께 봅니다."
                      : "고객 확인부터 첫 유료 제안까지, 8주 동안 할 일을 구체적으로 정리했어요."}
              </p>
            </div>
            <button
              className="button secondary profile-button"
              onClick={() => setDialog({ type: "profile" })}
            >
              <SlidersHorizontal size={16} />
              {profile ? "내 조건 수정" : "내 조건으로 찾기"}
            </button>
          </div>

          {view === "sources" ? (
            <div className="sources-view">
              <div className="info-banner">
                <ShieldCheck size={19} />
                <div>
                  <strong>
                    전체 후보에 공개 자료 {sourceList.length}개를 연결했습니다.
                  </strong>
                  <p>
                    수동으로 조사한 자료입니다. 실시간 순위나 자동 갱신 데이터가
                    아닙니다.
                  </p>
                </div>
              </div>
              {sourceList.map((s, i) => (
                <article className="source-card" key={s.url}>
                  <div className="source-top">
                    <span className="source-number">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="tag">{s.kind}</span>
                    <span>
                      {s.publisher} · {s.date}
                    </span>
                  </div>
                  <h2>{s.title}</h2>
                  <p>{s.finding}</p>
                  <div className="source-limit">
                    <strong>해석할 때 주의할 점</strong>
                    <p>{s.limit}</p>
                  </div>
                  <a
                    className="text-link"
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    원문 확인 <ExternalLink size={14} />
                  </a>
                </article>
              ))}
            </div>
          ) : view === "plans" ? (
            <>
              <div className="plan-banner">
                <div>
                  <span className="eyebrow">8 WEEKS, ONE REAL EXPERIMENT</span>
                  <h2>
                    배우기에서 끝내지 않고,
                    <br />
                    유료 제안까지.
                  </h2>
                  <p>
                    매주 실행할 일과 결과물을 확인하고 진행 상황을 기록하세요.
                  </p>
                </div>
                <div className="plan-steps">
                  <span>01 문제 확인</span>
                  <ArrowRight />
                  <span>02 샘플 제작</span>
                  <ArrowRight />
                  <span>03 유료 검증</span>
                  <ArrowRight />
                  <span>04 운영 개선</span>
                </div>
              </div>
              <div className="plan-search">
                <label className="search-input">
                  <Search size={16} />
                  <input
                    type="search"
                    aria-label="기획서 검색"
                    placeholder="기획서·고객·분야 검색"
                    value={planQuery}
                    onChange={(e) => setPlanQuery(e.target.value)}
                  />
                </label>
                <b>{plans.length}개 기획서</b>
              </div>
              {!plans.length && <p>일치하는 기획서가 없습니다.</p>}
              <div className="plan-grid">
                {plans.map((i) => {
                  const n = done.filter((x) => x.startsWith(i.id + ":")).length;
                  return (
                    <article className="plan-card" key={i.id}>
                      <IdeaIcon idea={i} />
                      <span className="tag">{i.category}</span>
                      <h2>{i.name}</h2>
                      <p>주요 고객 · {i.customer}</p>
                      <div className="plan-progress">
                        <span>나의 진행 상황</span>
                        <strong>{n} / 8주</strong>
                      </div>
                      <div className="progress-track">
                        <span style={{ width: `${(n / 8) * 100}%` }} />
                      </div>
                      <button
                        className="button secondary full"
                        onClick={() => openIdea(i, "plan")}
                      >
                        8주 기획서 열기
                        <ArrowRight size={16} />
                      </button>
                    </article>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              {view === "ranking" &&
                sort !== "actual" &&
                !query &&
                !profile &&
                category === "전체" &&
                !onlyAI && (
                  <section className="ai-feature">
                    <div>
                      <b>
                        <Sparkles size={17} /> AI 사업 추천
                      </b>
                      <h2>
                        {basis} {sort === "score" ? "기준" : "가정"}
                        <br />
                        AI 상위 3개
                      </h2>
                      <button
                        onClick={() => {
                          setOnlyAI(true);
                          window.scrollTo({ top: 0 });
                        }}
                      >
                        AI 아이템 {highlights.length}개 보기{" "}
                        <ArrowRight size={16} />
                      </button>
                    </div>
                    <ol>
                      {highlights.slice(0, 3).map((i, k) => (
                        <li key={i.id}>
                          <button onClick={() => openIdea(i)}>
                            <em>0{k + 1}</em>
                            <span>
                              {i.name}
                              <small>주요 고객 · {i.customer}</small>
                            </span>
                            <strong>
                              {sort === "score"
                                ? score(i.scores, mode) + "점"
                                : won(
                                    sort === "balance"
                                      ? amounts[i.id].balance
                                      : amounts[i.id].hourly,
                                  ) + (sort === "balance" ? "/건" : "/시간")}
                            </strong>
                            <ChevronRight size={17} />
                          </button>
                        </li>
                      ))}
                    </ol>
                  </section>
                )}
              {view === "ranking" && <Discovery open={(i) => openIdea(i)} />}
              <section className="ranking-section" aria-label="아이템 순위">
                <div className="section-heading">
                  <h2>
                    {view === "saved" ? "저장한 아이템" : "사업 아이템 순위"}
                    <span>{filtered.length}</span>
                  </h2>
                  <button
                    className="text-button"
                    onClick={() => setDialog({ type: "method" })}
                  >
                    순위는 어떻게 정하나요? <CircleHelp size={14} />
                  </button>
                </div>
                <div className="kind-tabs">
                  <button
                    aria-pressed={!onlyAI}
                    onClick={() => setOnlyAI(false)}
                  >
                    전체 아이템
                  </button>
                  <button aria-pressed={onlyAI} onClick={() => setOnlyAI(true)}>
                    <Sparkles size={15} /> AI 활용만 보기
                  </button>
                </div>
                <div className="money-modes">
                  {(["hourly", "balance", "actual"] as const).map(
                    (k, index) => (
                      <button
                        key={k}
                        aria-pressed={sort === k}
                        onClick={() => {
                          setSort(k);
                          setMode("balanced");
                          setPageRange(0);
                        }}
                      >
                        {["시간당 잔액", "건당 잔액", "내 실적 시급"][index]}
                      </button>
                    ),
                  )}
                </div>
                {sort !== "score" && (
                  <p className="money-help">
                    {sort === "actual"
                      ? "8주 기획서에 총시간을 입력한 내 기록만 표시합니다. (입금 − 환불 − 직접비) ÷ 총시간"
                      : "가정 시나리오 · (건당 판매가 − 직접비) ÷ 영업·제작·수정 시간. 수주 1건 기준이며 미수주 위험·초기 투자·세금은 제외합니다."}
                  </p>
                )}
                <div className="ranking-toolbar">
                  <div
                    className="mode-tabs"
                    role="tablist"
                    aria-label="추천 목적"
                  >
                    {modes.map((m) => (
                      <button
                        key={m.id}
                        role="tab"
                        aria-selected={sort === "score" && mode === m.id}
                        className={
                          sort === "score" && mode === m.id ? "selected" : ""
                        }
                        onClick={() => {
                          setSort("score");
                          setMode(m.id);
                          if (pageRange !== null) setPageRange(0);
                        }}
                      >
                        {m.id === "balanced" && <Sparkles size={14} />}{" "}
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <label className="search-input">
                    <Search size={17} />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="아이템, 고객, 역량 검색"
                      aria-label="아이템 검색"
                    />
                    {query && (
                      <button
                        className="icon-button"
                        aria-label="검색 지우기"
                        onClick={() => setQuery("")}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </label>
                </div>
                <div className="filter-row">
                  <div className="category-tabs" aria-label="분야 필터">
                    {categories.map((c) => (
                      <button
                        key={c}
                        aria-pressed={category === c}
                        className={category === c ? "selected" : ""}
                        onClick={() => setCategory(c)}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <span className="sort-label">
                    <ArrowDownWideNarrow size={14} />
                    {basis}순
                  </span>
                </div>
                {profile && (
                  <div className="profile-chip">
                    <SlidersHorizontal size={14} />
                    실험 예산 {budget}만 원 이하 · 주 {hours}시간 이하 · {skill}
                    <button
                      onClick={() => setProfile(false)}
                      aria-label="내 조건 해제"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}
                <div className="ranking-context">
                  <span>
                    {sort === "score"
                      ? modes.find((m) => m.id === mode)?.desc
                      : "동점은 사업성 점수순 · 금액은 원 단위 반올림"}
                  </span>
                  <span>
                    네 가지 순위 모두 60점 이상 · 가격은 제안 가설 · 점수는 편집
                    평가
                  </span>
                </div>
                {browse && (
                  <nav className="ranges" aria-label="순위 구간">
                    {[0, 10, 20, 30, 40, null].map((n) => (
                      <button
                        key={n ?? "all"}
                        aria-pressed={pageRange === n}
                        onClick={() => setPageRange(n)}
                      >
                        {n === null
                          ? "50개 전체"
                          : n + 1 + "–" + (n + 10) + "위"}
                      </button>
                    ))}
                  </nav>
                )}
                <div className="ranking-list">
                  {visible.map((i, index) => (
                    <article className="idea-row" key={i.id}>
                      <div
                        className={`rank ${start + index === 0 ? "first" : ""}`}
                      >
                        {String(start + index + 1).padStart(2, "0")}
                      </div>
                      <div className="row-type">
                        {i.ai && (
                          <b>
                            <Sparkles size={13} />
                            AI 활용
                          </b>
                        )}
                        {i.category}
                      </div>
                      <div className="idea-main">
                        <div className="idea-title-line">
                          <button
                            className="idea-title"
                            onClick={() => openIdea(i)}
                          >
                            {i.name}
                          </button>
                          <span className="category-pill">{i.category}</span>
                        </div>
                        <div className="buyer">
                          <b>주요 고객</b>
                          <span>{i.customer}</span>
                        </div>
                        <p>{i.short}</p>
                        {i.id === "sellerradar" && (
                          <a
                            style={{ marginBottom: 10 }}
                            className="text-link"
                            target="_blank"
                            rel="noreferrer"
                            href="/sellerradar.html"
                          >
                            가격 비교 시제품 열기 ↗
                          </a>
                        )}
                        <div className="offer-price">
                          {custom[i.id]
                            ? "내 가정 판매가 " + won(custom[i.id].price)
                            : i.price}
                        </div>
                        <Amount
                          result={amounts[i.id]}
                          custom={!!custom[i.id]}
                          actual={sort === "actual"}
                        />
                        <div className="idea-meta">
                          <Evidence value={i.evidence} />
                          <span className="meta-divider" />
                          <span>{i.sources.length}개 출처</span>
                          <span className="desktop-meta">· {i.skill}</span>
                        </div>
                      </div>
                      <div className="idea-resources">
                        <span>
                          <Wallet size={14} />
                          예산 {i.budget}만 원
                        </span>
                        <span>
                          <Clock3 size={14} />주 {i.hours}시간
                        </span>
                      </div>
                      <div className="score-cell">
                        <strong>
                          {score(i.scores, mode)}
                          <small>/100</small>
                        </strong>
                        <span>평가 점수</span>
                      </div>
                      <div className="row-actions">
                        <button
                          className={`icon-button bookmark-button ${saved.includes(i.id) ? "bookmarked" : ""}`}
                          aria-label={`${i.name} ${saved.includes(i.id) ? "저장 해제" : "저장"}`}
                          aria-pressed={saved.includes(i.id)}
                          onClick={() => toggleSaved(i.id)}
                        >
                          <Bookmark
                            size={19}
                            fill={
                              saved.includes(i.id) ? "currentColor" : "none"
                            }
                          />
                        </button>
                        <label className="compare-check">
                          <input
                            type="checkbox"
                            checked={compare.includes(i.id)}
                            onChange={() => toggleCompare(i.id)}
                          />
                          <span>비교</span>
                        </label>
                      </div>
                      <button
                        className="row-arrow icon-button"
                        aria-label={`${i.name} 상세 보기`}
                        onClick={() => openIdea(i)}
                      >
                        <ChevronRight size={19} />
                      </button>
                    </article>
                  ))}
                </div>
                {browse && pageRange !== null && (
                  <div className="range-footer">
                    <button
                      disabled={start === 0}
                      onClick={() => {
                        setPageRange(start - 10);
                        document.querySelector(".ranges")?.scrollIntoView();
                      }}
                    >
                      ← 이전 10개
                    </button>
                    <span>
                      {start + 1}–{start + visible.length} / {ideas.length}
                    </span>
                    <button
                      disabled={start + 10 >= ideas.length}
                      onClick={() => {
                        setPageRange(start + 10);
                        document.querySelector(".ranges")?.scrollIntoView();
                      }}
                    >
                      다음 10개 →
                    </button>
                  </div>
                )}
                {!filtered.length && (
                  <div className="empty-state">
                    <Search size={30} />
                    <h3>
                      {view === "saved" && !saved.length
                        ? "관심 있는 아이템을 저장해보세요."
                        : sort === "actual"
                          ? "조건에 맞는 실적이 없어요."
                          : "조건에 맞는 아이템이 없어요."}
                    </h3>
                    <p>
                      {view === "saved" && !saved.length
                        ? "아이템 옆 북마크를 누르면 이곳에서 다시 볼 수 있습니다."
                        : sort === "actual"
                          ? "아이템의 8주 실행 기획서에서 실제 입금과 총 작업시간을 기록하세요."
                          : "검색어 또는 예산·시간·분야 조건을 넓혀보세요."}
                    </p>
                    <button
                      className="button secondary"
                      onClick={() => {
                        if (sort === "actual") setSort("hourly");
                        setQuery("");
                        setCategory("전체");
                        setOnlyAI(false);
                        setProfile(false);
                        if (view === "saved" && !saved.length)
                          navigate("ranking");
                      }}
                    >
                      아이템 다시 보기
                    </button>
                  </div>
                )}
              </section>
              <div className="bottom-callout">
                <div className="callout-icon">
                  <ListChecks size={22} />
                </div>
                <div>
                  <h3>괜찮은 아이템을 찾았다면, 첫 주부터 시작하세요.</h3>
                  <p>
                    고객 확인 · 샘플 제작 · 유료 제안 · 운영 개선까지,
                    아이템마다 다른 8주 계획.
                  </p>
                </div>
                <button
                  className="button secondary"
                  onClick={() => navigate("plans")}
                >
                  실행 기획서 보기
                  <ArrowRight size={15} />
                </button>
              </div>
            </>
          )}
          <footer>
            <span className="footer-brand">
              <Radar size={16} />
              idearadar
            </span>
            <span>조사 기준 {checked} · 초기 편집판 · 자동 갱신 없음</span>
            <button onClick={() => setDialog({ type: "method" })}>
              평가 기준과 한계
            </button>
          </footer>
        </main>
      </div>
      {compare.length > 0 && (
        <div className="compare-bar">
          <div>
            <Scale size={19} />
            <strong>{compare.length}개 아이템 선택</strong>
            <span>최대 3개 비교</span>
          </div>
          <button className="text-button" onClick={() => setCompare([])}>
            선택 해제
          </button>
          <button
            className="button primary"
            onClick={() => setDialog({ type: "compare" })}
          >
            비교하기
            <ArrowRight size={15} />
          </button>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}
      <dialog
        ref={modal}
        className={`modal ${dialog?.type === "idea" ? "detail-modal" : ""}`}
        onCancel={() => setDialog(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDialog(null);
        }}
        aria-label={
          dialog?.type === "idea"
            ? dialog.idea.name
            : dialog?.type === "method"
              ? "평가 기준"
              : dialog?.type === "compare"
                ? "아이템 비교"
                : "내 조건 설정"
        }
      >
        {dialog && (
          <>
            <button
              className="modal-close icon-button"
              aria-label="닫기"
              onClick={() => setDialog(null)}
            >
              <X size={21} />
            </button>
            {dialog.type === "method" && (
              <div className="modal-content">
                <span className="eyebrow">OUR METHODOLOGY</span>
                <h2>아이템 발굴과 평가 기준</h2>
                <p className="modal-intro">
                  후보 {pool.length}개 중 네 가지 평가가 모두 60점 이상인
                  아이템을 사업성 순으로 50개 선정합니다. 금액 정렬은 선정된
                  50개에 한해 별도 적용합니다. 첫 화면은 시간당 잔액 가정순이며
                  실측 수익이나 성공률이 아닙니다. 아래 가중치는 현재 선택한
                  순위 기준입니다. 1인 사업자가 작은 유료 실험을 시작한다는
                  가정으로 평가했습니다. 자동 산출된 시장 통계나 성공 확률이
                  아닙니다.
                </p>
                <div className="method-formula">
                  항목별 0~5점 × 목적별 가중치 → 100점 환산
                </div>
                {criteria.map((c, index) => (
                  <div className="criteria-row" key={c.key}>
                    <span>{c.label}</span>
                    <p>{c.description}</p>
                    <strong>{weights[mode][index]}점</strong>
                  </div>
                ))}
                <div className="notice">
                  <strong>점수와 근거의 차이</strong>
                  <p>
                    항목 점수는 초기 편집 가설입니다. 원문의 통계가 아닙니다.
                    항목별 평가 이유는 각 아이템에서 확인할 수 있습니다. ‘첫
                    매출 도전’은 수요·고객 접근·시작 가능성, ‘반복 매출’은
                    재구매, ‘성장 신호’는 추세의 가중치를 높입니다.
                  </p>
                </div>
                <div className="notice">
                  <strong>자료의 신뢰도는 이렇게 봅니다.</strong>
                  <p>
                    직접 수요 신호: 관련 분야 거래·구인 자료가 있습니다. 간접
                    수요 신호: 검색·설문·플랫폼·시장 자료 중심입니다. 추가 검증
                    필요: 직접 구매 자료가 부족합니다. 어떤 등급도 해당 상품의
                    국내 구매나 수익을 보장하지 않습니다.
                  </p>
                </div>
                <p className="small-muted">
                  예산·시간·가격은 실험 설계용 가정입니다. 실측 평균이 아닙니다.
                  자료는 {checked}에 수동 확인했으며 이후 변경은 반영되지 않을
                  수 있습니다. 협찬 순위는 없습니다.
                </p>
              </div>
            )}
            {dialog.type === "profile" && (
              <div className="modal-content">
                <span className="eyebrow">FIND YOUR FIT</span>
                <h2>지금 할 수 있는 일부터.</h2>
                <p className="modal-intro">
                  선택한 예산·시간·주요 역량에 맞는 아이템만 표시합니다. 개인의
                  성공 확률을 계산하는 기능은 아닙니다.
                </p>
                <label className="form-label">
                  초기 실험 예산 <strong>{budget}만 원 이하</strong>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="10"
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                  />
                </label>
                <label className="form-label">
                  주당 투입 가능 시간<strong>{hours}시간 이하</strong>
                  <input
                    type="range"
                    min="5"
                    max="40"
                    step="5"
                    value={hours}
                    onChange={(e) => setHours(Number(e.target.value))}
                  />
                </label>
                <label className="form-label">
                  주요 역량
                  <select
                    value={skill}
                    onChange={(e) => setSkill(e.target.value)}
                  >
                    {skills.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <p className="small-muted">
                  예산은 고객 검증과 샘플 제작을 위한 가정이며 생활비·본인
                  인건비·세금은 포함하지 않습니다.
                </p>
                <button
                  className="button primary full"
                  onClick={() => {
                    setProfile(true);
                    setView("ranking");
                    setDialog(null);
                  }}
                >
                  이 조건으로 아이템 보기
                  <ArrowRight size={17} />
                </button>
              </div>
            )}
            {dialog.type === "compare" && (
              <div className="modal-content compare-content">
                <span className="eyebrow">SIDE BY SIDE</span>
                <h2>선택한 아이템 비교</h2>
                <p className="modal-intro">
                  같은 기준으로 고객·판매 상품·자원·위험을 비교하세요.
                </p>
                <div
                  className="compare-grid"
                  style={{
                    gridTemplateColumns: `repeat(${compare.length},minmax(230px,1fr))`,
                  }}
                >
                  {compare.map((id) => {
                    const i = pool.find((x) => x.id === id)!;
                    return (
                      <article key={id}>
                        <IdeaIcon idea={i} />
                        <h3>{i.name}</h3>
                        <Amount
                          result={amounts[i.id]}
                          custom={!!custom[i.id]}
                          actual={sort === "actual"}
                        />
                        <div className="compare-score">
                          {score(i.scores, mode)}
                          <small>/100 편집 평가</small>
                        </div>
                        <Evidence value={i.evidence} />
                        <h4>주요 고객</h4>
                        <p>{i.customer}</p>
                        <h4>무엇을 판매하나요?</h4>
                        <p>{i.product}</p>
                        {i.ai && (
                          <>
                            <h4>AI 활용</h4>
                            <p>{i.ai.task}</p>
                            <h4>사람이 검수할 일</h4>
                            <p>{i.ai.review}</p>
                          </>
                        )}
                        <h4>실험 자원 가정</h4>
                        <p>
                          {i.budget}만 원 · 주 {i.hours}시간 · {i.skill}
                        </p>
                        <h4>가격 가설</h4>
                        <p>{i.price}</p>
                        <h4>주요 위험</h4>
                        <p>{i.risk}</p>
                        <button
                          className="button secondary full"
                          onClick={() => openIdea(i, "plan")}
                        >
                          8주 계획 보기
                          <ArrowRight size={14} />
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
            {dialog.type === "idea" && (
              <>
                <div className="detail-header">
                  <div className="detail-eyebrow">
                    <IdeaIcon idea={dialog.idea} />
                    <span>{dialog.idea.category}</span>
                    <Evidence value={dialog.idea.evidence} />
                  </div>
                  <h2>{dialog.idea.name}</h2>
                  <p>{dialog.idea.short}</p>
                  <div className="detail-actions">
                    <button
                      className={`button secondary ${saved.includes(dialog.idea.id) ? "saved" : ""}`}
                      onClick={() => toggleSaved(dialog.idea.id)}
                    >
                      <Bookmark size={15} />
                      {saved.includes(dialog.idea.id)
                        ? "저장됨"
                        : "아이템 저장"}
                    </button>
                    <button
                      className="button secondary"
                      onClick={() => exportPlan(dialog.idea)}
                    >
                      <Download size={15} />
                      기획서 다운로드
                    </button>
                  </div>
                </div>
                <div
                  className="detail-tabs"
                  role="tablist"
                  aria-label="아이템 상세"
                >
                  <button
                    role="tab"
                    aria-selected={dialog.tab === "overview"}
                    className={dialog.tab === "overview" ? "selected" : ""}
                    onClick={() => setDialog({ ...dialog, tab: "overview" })}
                  >
                    추천 이유·사업 구조
                  </button>
                  <button
                    role="tab"
                    aria-selected={dialog.tab === "plan"}
                    className={dialog.tab === "plan" ? "selected" : ""}
                    onClick={() => setDialog({ ...dialog, tab: "plan" })}
                  >
                    8주 실행 기획서
                  </button>
                  <button
                    role="tab"
                    aria-selected={dialog.tab === "sources"}
                    className={dialog.tab === "sources" ? "selected" : ""}
                    onClick={() => setDialog({ ...dialog, tab: "sources" })}
                  >
                    근거 자료 {dialog.idea.sources.length}
                  </button>
                </div>
                <div className="detail-body">
                  {dialog.tab === "overview" && (
                    <>
                      <Verdict idea={dialog.idea} />
                      {preset(dialog.idea) && (
                        <EffortForm
                          key={dialog.idea.id}
                          initial={preset(dialog.idea)!}
                          custom={custom[dialog.idea.id]}
                          save={(a) => apply(dialog.idea.id, a)}
                        />
                      )}
                      {dialog.idea.id === "sellerradar" && (
                        <p style={{ marginBottom: 18 }}>
                          <a
                            className="button primary"
                            href="/sellerradar.html"
                            target="_blank"
                            rel="noreferrer"
                          >
                            가격 비교 시제품 열기 ↗
                          </a>{" "}
                          <a
                            className="button secondary"
                            download
                            href="/sellerradar.html"
                          >
                            오프라인용 저장
                          </a>
                        </p>
                      )}
                      <div className="business-summary">
                        <div>
                          <span>주요 고객</span>
                          <p>{dialog.idea.customer}</p>
                        </div>
                        <div>
                          <span>무엇을 제공하나요?</span>
                          <p>{dialog.idea.product}</p>
                        </div>
                        <div>
                          <span>어떻게 수익을 만드나요?</span>
                          <p>{dialog.idea.model}</p>
                        </div>
                      </div>
                      {dialog.idea.ai && (
                        <div className="workflow">
                          <div>
                            <b>AI가 맡는 일</b>
                            <p>{dialog.idea.ai.task}</p>
                          </div>
                          <div>
                            <b>사람이 검수할 일</b>
                            <p>{dialog.idea.ai.review}</p>
                          </div>
                        </div>
                      )}
                      <div className="recommendation-note">
                        <Sparkles size={18} />
                        <div>
                          <h3>이 아이템을 추천하는 이유</h3>
                          <p>{dialog.idea.reason}</p>
                        </div>
                      </div>
                      <div className="detail-two-column">
                        <div className="detail-panel">
                          <h3>
                            평가 점수{" "}
                            <span>{score(dialog.idea.scores, mode)} / 100</span>
                          </h3>
                          <p className="small-muted">
                            자료를 해석한 편집 평가입니다.
                          </p>
                          {criteria.map((c, index) => (
                            <div className="score-breakdown" key={c.key}>
                              <div>
                                <span>{c.label}</span>
                                <strong>{dialog.idea.scores[c.key]} / 5</strong>
                              </div>
                              <div className="progress-track">
                                <span
                                  style={{
                                    width: `${(dialog.idea.scores[c.key] / 5) * 100}%`,
                                  }}
                                />
                              </div>
                              <p>{dialog.idea.notes[index]}</p>
                            </div>
                          ))}
                        </div>
                        <div>
                          <div className="detail-panel">
                            <h3>작게 팔아볼 첫 상품</h3>
                            <span className="tag">
                              검증용 가격 가설 · 시장 평균 아님
                            </span>
                            <h4 className="price-hypothesis">
                              {dialog.idea.price}
                            </h4>
                            <p>{dialog.idea.scope}</p>
                            <div className="resource-pair">
                              <span>
                                실험 예산
                                <strong>{dialog.idea.budget}만 원</strong>
                              </span>
                              <span>
                                시간 가정
                                <strong>주 {dialog.idea.hours}시간</strong>
                              </span>
                            </div>
                            <p className="small-muted">
                              샘플·고객 검증을 위한 가정입니다. 실제 견적과
                              작업시간을 기록해 수정하세요.
                            </p>
                          </div>
                          <div className="risk-note">
                            <Flag size={18} />
                            <div>
                              <h3>시작 전 확인할 위험</h3>
                              <p>{dialog.idea.risk}</p>
                            </div>
                          </div>
                          <button
                            className="button primary full"
                            onClick={() =>
                              setDialog({ ...dialog, tab: "plan" })
                            }
                          >
                            첫 주에 할 일 확인하기
                            <ArrowRight size={16} />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                  {dialog.tab === "sources" && (
                    <>
                      <div className="notice">
                        <strong>자료가 뒷받침하는 범위를 확인하세요.</strong>
                        <p>
                          관련 시장의 성장과 이 상품의 구매 의사는 다릅니다. 첫
                          유료 실험으로 국내 고객 수요를 별도 확인해야 합니다.
                        </p>
                      </div>
                      {dialog.idea.sources.map((s) => (
                        <article className="source-card" key={s.url}>
                          <div className="source-top">
                            <span className="tag">{s.kind}</span>
                            <span>{s.publisher}</span>
                          </div>
                          <h3>{s.title}</h3>
                          <p className="small-muted">
                            자료 시점: {s.date} · 확인: {checked}
                          </p>
                          <h4>확인된 사실</h4>
                          <p>{s.finding}</p>
                          <div className="source-limit">
                            <strong>이 자료로 단정할 수 없는 것</strong>
                            <p>{s.limit}</p>
                          </div>
                          <a
                            href={s.url}
                            className="text-link"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            원문에서 직접 확인
                            <ExternalLink size={14} />
                          </a>
                        </article>
                      ))}
                    </>
                  )}
                  {dialog.tab === "plan" && (
                    <>
                      <div className="plan-intro">
                        <div>
                          <span className="eyebrow">YOUR 8-WEEK PLAYBOOK</span>
                          <h3>첫 고객부터, 반복 가능한 운영까지.</h3>
                          <p>
                            계획의 목표는 실제 구매 의사를 확인하는 것입니다.
                            아래 수치는 검증 목표이며 예상 실적이 아닙니다.
                          </p>
                        </div>
                        <button
                          className="button secondary"
                          onClick={() => exportPlan(dialog.idea)}
                        >
                          <Download size={15} />
                          전체 기획서
                        </button>
                      </div>
                      <div className="milestone-strip">
                        <span>
                          1–2주 <strong>문제·샘플</strong>
                        </span>
                        <span>
                          3–4주 <strong>유료 제안</strong>
                        </span>
                        <span>
                          5–6주 <strong>개선·재구매</strong>
                        </span>
                        <span>
                          7–8주 <strong>지속 판단</strong>
                        </span>
                      </div>
                      <div className="week-list">
                        {dialog.idea.weeks.map((w, index) => {
                          const key = `${dialog.idea.id}:${index}`;
                          const complete = done.includes(key);
                          return (
                            <article
                              className={`week-card ${complete ? "complete" : ""}`}
                              key={key}
                            >
                              <div className="week-number">
                                {String(index + 1).padStart(2, "0")}
                                <small>WEEK</small>
                              </div>
                              <div>
                                <h4>{w[0]}</h4>
                                <p>{w[1]}</p>
                                <div className="deliverable">
                                  <FileCheck2 size={14} />
                                  <strong>이번 주 결과물</strong>
                                  <span>{w[2]}</span>
                                </div>
                              </div>
                              <button
                                className="week-check"
                                aria-label={`${index + 1}주차 ${complete ? "완료 해제" : "완료 표시"}`}
                                aria-pressed={complete}
                                onClick={() =>
                                  setDone((old) =>
                                    old.includes(key)
                                      ? old.filter((x) => x !== key)
                                      : [...old, key],
                                  )
                                }
                              >
                                {complete ? (
                                  <CheckCircle2 size={23} />
                                ) : (
                                  <span />
                                )}
                              </button>
                            </article>
                          );
                        })}
                      </div>
                      <RevenueExperiment
                        idea={dialog.idea}
                        assumption={
                          custom[dialog.idea.id] ?? preset(dialog.idea)
                        }
                      />
                      <div className="notice">
                        <strong>결제가 없을 때의 다음 행동</strong>
                        <p>
                          기능을 더 만들기 전에 고객·문제·가격 중 무엇이 맞지
                          않았는지 확인하세요. 상담·클릭·희망 예산은 매출이
                          아닙니다. 8주 후 실제 입금·환불·직접
                          비용·작업시간·재구매를 함께 평가합니다.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}

function RevenueExperiment({
  idea,
  assumption,
}: {
  idea: Idea;
  assumption?: Assumption;
}) {
  const [price, setPrice] = useState(assumption?.price ?? 150000);
  const [count, setCount] = useState(assumption ? 1 : 3);
  const [cost, setCost] = useState(assumption?.cost ?? 100000);
  const revenue = price * count;
  return (
    <>
      <section className="revenue-experiment">
        <div>
          <span className="eyebrow">REVENUE SCENARIO</span>
          <h3>매출 목표를 숫자로 바꿔보세요.</h3>
          <p>
            입력값에 따른 단순 계산입니다. 예상 매출이나 달성 확률이 아닙니다.
          </p>
        </div>
        <div className="calculator-inputs">
          <label>
            판매 단가 (원)
            <input
              type="number"
              min="0"
              max="100000000"
              value={price}
              onChange={(e) =>
                setPrice(
                  Math.min(100000000, Math.max(0, Number(e.target.value) || 0)),
                )
              }
            />
          </label>
          <label>
            유료 판매 건수
            <input
              type="number"
              min="0"
              max="10000"
              value={count}
              onChange={(e) =>
                setCount(
                  Math.min(
                    10000,
                    Math.max(0, Math.floor(Number(e.target.value) || 0)),
                  ),
                )
              }
            />
          </label>
          <label>
            총 직접 비용 (원)
            <input
              type="number"
              min="0"
              max="1000000000"
              value={cost}
              onChange={(e) =>
                setCost(
                  Math.min(
                    1000000000,
                    Math.max(0, Number(e.target.value) || 0),
                  ),
                )
              }
            />
          </label>
        </div>
        <div className="calculator-results">
          <span>
            가정 매출<strong>{revenue.toLocaleString("ko-KR")}원</strong>
          </span>
          <span>
            직접 비용 차감 결과
            <strong className={revenue - cost < 0 ? "negative" : ""}>
              {(revenue - cost).toLocaleString("ko-KR")}원
            </strong>
          </span>
        </div>
        <p className="small-muted">
          초기 입력값은 예시입니다.{" "}
          {idea.category === "채널 운영"
            ? "채널 광고·제휴 수익은 이 건별 판매 계산과 다르므로 실제 수수료·정산 구조로 값을 바꿔야 합니다. "
            : ""}
          환불·수수료·외주비 등을 직접 비용에 포함하세요. 본인 인건비와 세금은
          별도이며 최종 순이익이 아닙니다.
        </p>
      </section>
      <ActualRecord key={idea.id} id={idea.id} />
    </>
  );
}

function ActualRecord({ id }: { id: string }) {
  const [record, setRecord] = useState({
    interviews: 0,
    offers: 0,
    customers: 0,
    received: 0,
    refunds: 0,
    costs: 0,
    hours: 0,
    note: "",
  });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(`idearadar-record-${id}`) || "null",
      );
      if (saved && typeof saved === "object") {
        setRecord((prev) => ({
          ...prev,
          ...Object.fromEntries(
            Object.keys(prev)
              .filter((k) => k in saved)
              .map((k) => [
                k,
                k === "note"
                  ? String(saved[k])
                  : Math.max(0, Number(saved[k]) || 0),
              ]),
          ),
        }));
      }
    } catch {}
    setReady(true);
  }, [id]);
  useEffect(() => {
    if (ready) {
      try {
        localStorage.setItem(`idearadar-record-${id}`, JSON.stringify(record));
      } catch {}
    }
  }, [record, ready, id]);
  const result = record.received - record.refunds - record.costs;
  const fields = [
    ["interviews", "고객 인터뷰 (명)"],
    ["offers", "유료 제안 (건)"],
    ["customers", "유료 고객 (명)"],
    ["received", "실제 입금 (원)"],
    ["refunds", "환불 (원)"],
    ["costs", "직접 비용 (원)"],
    ["hours", "총 작업시간"],
  ] as const;
  return (
    <section className="actual-record">
      <span className="eyebrow">YOUR ACTUAL RESULTS</span>
      <h3>실제로 일어난 일을 기록하세요.</h3>
      <p>
        직접 입력하는 실험 기록입니다. 결제 서비스와 연결되지 않으며 현재
        브라우저에 저장됩니다.
      </p>
      <div className="actual-fields">
        {fields.map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              type="number"
              min="0"
              value={record[key]}
              onChange={(e) =>
                setRecord((prev) => ({
                  ...prev,
                  [key]: Math.max(0, Number(e.target.value) || 0),
                }))
              }
            />
          </label>
        ))}
      </div>
      <label className="record-note">
        이번 주 배운 점·거절 이유
        <textarea
          value={record.note}
          maxLength={3000}
          onChange={(e) =>
            setRecord((prev) => ({ ...prev, note: e.target.value }))
          }
          placeholder="예: 고객은 기능보다 납기와 수정 범위를 먼저 물어봤어요."
        />
      </label>
      <div className="calculator-results">
        <span>
          입금 − 환불 − 직접 비용
          <strong>{result.toLocaleString("ko-KR")}원</strong>
        </span>
        <span>
          작업시간당 차감 결과
          <strong>
            {record.hours > 0
              ? `${Math.round(result / record.hours).toLocaleString("ko-KR")}원`
              : "시간을 입력하세요"}
          </strong>
        </span>
      </div>
      <p className="small-muted">
        세전·본인 인건비 차감 전입니다. 확정되지 않은 계약금액은 실제 입금에
        포함하지 마세요.
      </p>
    </section>
  );
}
