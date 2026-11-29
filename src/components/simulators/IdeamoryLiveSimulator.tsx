"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

interface OgpInfo {
  title: string;
  domain: string;
}

interface MemoItem {
  id: string;
  category: string;
  time: string;
  text: string;
  ogp?: OgpInfo;
  relatedIds?: string[];
  pending?: boolean;
}

interface BriefingResult {
  query: string;
  lead: string;
  bullets: Array<{ label: string; detail: string }>;
  sourceIds: string[];
}

type DisplayMode = "CACHE" | "GRAPH";

const INITIAL_MEMOS: MemoItem[] = [
  {
    id: "m1",
    category: "아키텍처",
    time: "12분 전",
    text: "OGP 크롤링은 target_url UNIQUE 기반 N:1 공유 캐시(14일 TTL)로 중복 네트워크 부하를 제거하고 SSRF를 차단한다.",
    ogp: {
      title: "Ideamory Engineering — OGP N:1 Cache & SSRF Guard",
      domain: "ideamory.vercel.app",
    },
    relatedIds: ["m2", "m3"],
  },
  {
    id: "m2",
    category: "RAG 검색",
    time: "1시간 전",
    text: "한국어 단문 유사도 희석 방지를 위해 LLM 서브쿼리 분해 + batchEmbedContents + RRF 빈도 가중치로 앵커 메모를 승격한다.",
    relatedIds: ["m1"],
  },
  {
    id: "m3",
    category: "인증/보안",
    time: "3시간 전",
    text: "Supabase Auth ECC(P-256) JWKS를 인메모리에 캐싱해 jose로 네트워크 왕복 없이 0ms 로컬 서명 검증을 수행한다.",
    relatedIds: ["m1"],
  },
];

const AI_EXAMPLE_PROMPTS = [
  "이번 주에 저장한 개발 관련 메모 요약해줘",
  "RAG 검색 정확도는 어떻게 개선했는지 정리해줘",
  "OGP 크롤링 부하와 보안은 어떻게 잡았지?",
] as const;

const GRAPH_NODES = [
  { id: "m1", label: "OGP N:1 캐시", x: 175, y: 120, color: "#E5A95C" },
  { id: "m2", label: "RAG RRF 검색", x: 92, y: 205, color: "#7CC6FE" },
  { id: "m3", label: "jose 0ms 인증", x: 256, y: 210, color: "#9FE870" },
] as const;

const GRAPH_EDGES = [
  { from: "m1", to: "m2", similarity: 0.86 },
  { from: "m1", to: "m3", similarity: 0.74 },
  { from: "m2", to: "m3", similarity: 0.65 },
] as const;

function parseDirective(raw: string): {
  explicitCategory: string | null;
  body: string;
} {
  const trimmed = raw.trim();
  const match = trimmed.match(/^@([^\s]+)\s+([\s\S]+)$/);
  if (match) {
    return {
      explicitCategory: match[1].slice(0, 10),
      body: match[2].trim(),
    };
  }
  return { explicitCategory: null, body: trimmed };
}

function inferCategory(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("rag") || lower.includes("검색") || lower.includes("벡터")) {
    return "RAG 검색";
  }
  if (lower.includes("api") || lower.includes("nest") || lower.includes("서버")) {
    return "아키텍처";
  }
  if (lower.includes("인증") || lower.includes("보안") || lower.includes("jwt")) {
    return "인증/보안";
  }
  return "아이디어";
}

function buildMockBriefing(question: string, memos: MemoItem[]): BriefingResult {
  const q = question.toLowerCase();

  if (q.includes("rag") || q.includes("검색")) {
    return {
      query: question,
      lead: "질문을 2~3개 서브쿼리로 분해하고 RRF 빈도 가중치를 적용해 한국어 단문 검색 정확도를 끌어올렸습니다.",
      bullets: [
        {
          label: "서브쿼리 + 일괄 임베딩",
          detail: "긴 자연어 질문의 수식어 잡음을 줄여 단문 코사인 유사도 희석을 방지했습니다.",
        },
        {
          label: "복합어 카테고리 매칭",
          detail: "strpos 기반 매칭으로 0건 폴백을 차단하고 핵심 앵커 메모를 우선 승격했습니다.",
        },
      ],
      sourceIds: memos.filter((m) => m.id === "m2" || m.category === "RAG 검색").map((m) => m.id),
    };
  }

  if (q.includes("ogp") || q.includes("크롤링") || q.includes("보안")) {
    return {
      query: question,
      lead: "URL 단위 N:1 공유 캐시와 14일 TTL 스케줄러로 중복 크롤링 부하를 없애고 SSRF 가드를 구축했습니다.",
      bullets: [
        {
          label: "N:1 공유 캐시",
          detail: "ogp_caches.target_url UNIQUE 제약으로 동일 링크 메타데이터를 재사용합니다.",
        },
        {
          label: "SSRF 방어",
          detail: "사설 IP · DNS Rebinding · 내부망 302 리다이렉트를 차단합니다.",
        },
      ],
      sourceIds: ["m1"],
    };
  }

  return {
    query: question,
    lead: "최근 기록은 하이브리드 RAG 정교화, N:1 OGP 캐싱, jose 0ms 오프라인 JWT 검증에 집중되어 있습니다.",
    bullets: [
      {
        label: "성능 · 레이턴시",
        detail: "인메모리 JWKS 검증과 UUIDv7 선발급으로 인증·DB 삽입 오버헤드를 최소화했습니다.",
      },
      {
        label: "Single-Briefing Replace",
        detail: "새 질문을 보내면 이전 브리핑이 즉시 1건으로 교체되어 빠르게 핵심만 파악할 수 있습니다.",
      },
    ],
    sourceIds: memos.slice(0, 2).map((m) => m.id),
  };
}

const SCOPED_CSS = `
.im-sim-root {
  --im-bg: #121110;
  --im-surface: #1A1816;
  --im-surface-elevated: #221F1C;
  --im-drawer-bg: #161412;
  --im-border: rgba(235, 225, 212, 0.10);
  --im-border-accent: rgba(229, 169, 92, 0.28);
  --im-text: #F4EFEA;
  --im-text-secondary: #D4CCC2;
  --im-text-muted: #A69D93;
  --im-accent: #E5A95C;
  --im-accent-bright: #F0BE78;
  --im-accent-soft: rgba(229, 169, 92, 0.14);
  --im-accent-ink: #1C150C;

  font-family: 'Wanted Sans Variable', 'Wanted Sans', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
  color: var(--im-text);
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 24px 16px;
  background: transparent;
  box-sizing: border-box;
}

.im-sim-root *,
.im-sim-root *::before,
.im-sim-root *::after {
  box-sizing: border-box;
}

.im-sim-root button,
.im-sim-root input {
  font: inherit;
}

.im-sim-root button {
  cursor: pointer;
}

.im-sim-device {
  width: 390px;
  max-width: 100%;
  flex-shrink: 0;
  height: 700px;
  background: var(--im-bg);
  border: 1px solid rgba(235, 225, 212, 0.14);
  border-radius: 32px;
  box-shadow:
    0 28px 70px rgba(0, 0, 0, 0.55),
    0 0 0 1px rgba(229, 169, 92, 0.08);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  clip-path: inset(0 round 32px);
  isolation: isolate;
  position: relative;
}

/* Topbar (Real Ideamory Header) */
.im-sim-topbar {
  height: 62px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid var(--im-border);
  border-top-left-radius: 31px;
  border-top-right-radius: 31px;
  background: rgba(18, 17, 16, 0.92);
  backdrop-filter: blur(18px);
  flex-shrink: 0;
  z-index: 20;
}

.im-sim-icon-btn {
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--im-text-muted);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  position: relative;
  transition: background 0.18s, color 0.18s;
}

.im-sim-icon-btn:hover {
  background: var(--im-accent-soft);
  color: var(--im-text);
}

.im-sim-logo-mark {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: linear-gradient(135deg, rgba(229, 169, 92, 0.22), rgba(229, 169, 92, 0.06));
  border: 1px solid var(--im-border-accent);
  display: grid;
  place-items: center;
  color: var(--im-accent-bright);
  font-size: 13px;
  font-weight: 800;
  letter-spacing: -0.04em;
  flex-shrink: 0;
}

.im-sim-header-search {
  flex: 1;
  min-width: 0;
  height: 38px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 5px 0 11px;
  border: 1px solid var(--im-border);
  border-radius: 999px;
  background: var(--im-surface-elevated);
  color: var(--im-text-muted);
}

.im-sim-header-search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--im-text);
  font-size: 12px;
}

.im-sim-header-search input::placeholder {
  color: var(--im-text-muted);
}

.im-sim-search-submit {
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--im-accent), var(--im-accent-bright));
  color: var(--im-accent-ink);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.im-sim-view-toggle {
  height: 38px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--im-border);
  background: var(--im-surface-elevated);
  color: var(--im-text-secondary);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 600;
  flex-shrink: 0;
  transition: border-color 0.16s, background 0.16s, color 0.16s;
}

.im-sim-view-toggle:hover,
.im-sim-view-toggle.is-graph {
  border-color: var(--im-border-accent);
  background: var(--im-accent-soft);
  color: var(--im-accent-bright);
}

/* AI Focus Header */
.im-sim-focus-header {
  justify-content: space-between;
}

.im-sim-focus-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--im-text);
  font-size: 14px;
  font-weight: 700;
}

.im-sim-focus-title svg {
  color: var(--im-accent-bright);
}

.im-sim-focus-spacer {
  width: 38px;
  flex-shrink: 0;
}

/* Graph Floating Topbar */
.im-sim-graph-top {
  height: 62px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  position: relative;
  z-index: 20;
  flex-shrink: 0;
}

.im-sim-threshold-pill {
  flex: 1;
  min-width: 0;
  height: 38px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--im-border);
  background: rgba(34, 31, 28, 0.92);
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  color: var(--im-text-secondary);
}

.im-sim-threshold-pill strong {
  color: var(--im-accent-bright);
  font-variant-numeric: tabular-nums;
}

.im-sim-threshold-pill input[type="range"] {
  flex: 1;
  min-width: 0;
  accent-color: var(--im-accent);
  cursor: pointer;
}

/* Main Content Wrap */
.im-sim-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 16px 20px;
  scrollbar-width: thin;
  scrollbar-color: rgba(229, 169, 92, 0.35) transparent;
}

.im-sim-body::-webkit-scrollbar {
  width: 5px;
}

.im-sim-body::-webkit-scrollbar-thumb {
  background: rgba(229, 169, 92, 0.35);
  border-radius: 99px;
}

/* Timeline Label */
.im-sim-timeline-label {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--im-text-secondary);
  font-size: 11px;
  font-weight: 700;
  margin-bottom: 14px;
}

.im-sim-timeline-line {
  flex: 1;
  height: 1px;
  background: var(--im-border);
}

.im-sim-sort-label {
  color: var(--im-text-muted);
  font-weight: 500;
}

/* Filter Banner */
.im-sim-filter-banner {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding: 6px 8px 6px 11px;
  border: 1px solid var(--im-border-accent);
  border-radius: 999px;
  background: var(--im-accent-soft);
  color: var(--im-text);
  font-size: 11.5px;
}

.im-sim-filter-banner button {
  width: 20px;
  height: 20px;
  border: 0;
  border-radius: 50%;
  background: rgba(229, 169, 92, 0.22);
  color: var(--im-accent-bright);
  display: grid;
  place-items: center;
  font-size: 11px;
}

/* Note Card (Real .note-card) */
.im-sim-timeline {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.im-sim-note-card {
  padding: 16px 16px 14px;
  border: 1px solid var(--im-border);
  border-radius: 15px;
  background: var(--im-surface);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.24);
  animation: im-stage-enter 200ms cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes im-stage-enter {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

.im-sim-note-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: var(--im-text-muted);
  font-size: 11px;
  margin-bottom: 9px;
}

.im-sim-note-meta-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.im-sim-category-label {
  border: 0;
  color: var(--im-accent-bright);
  background: var(--im-accent-soft);
  border-radius: 5px;
  height: 23px;
  display: inline-flex;
  align-items: center;
  padding: 0 8px;
  font-size: 11px;
  font-weight: 600;
}

.im-sim-category-label.is-pending {
  border: 1px solid rgba(229, 169, 92, 0.42);
  background: linear-gradient(
    90deg,
    rgba(229, 169, 92, 0.12) 0%,
    rgba(229, 169, 92, 0.32) 50%,
    rgba(229, 169, 92, 0.12) 100%
  );
  background-size: 200% 100%;
  animation: im-shimmer 1.5s ease-in-out infinite;
}

@keyframes im-shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.im-sim-trash-btn {
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--im-text-muted);
  display: grid;
  place-items: center;
}

.im-sim-trash-btn:hover {
  color: var(--im-accent-bright);
  background: var(--im-surface-elevated);
}

.im-sim-note-copy {
  color: var(--im-text);
  font-size: 13.5px;
  line-height: 1.68;
  word-break: break-word;
}

.im-sim-ogp-card {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  padding: 10px 11px;
  border: 1px solid var(--im-border);
  border-radius: 10px;
  background: var(--im-surface-elevated);
}

.im-sim-ogp-icon {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: var(--im-accent-soft);
  color: var(--im-accent);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.im-sim-ogp-text {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.im-sim-ogp-text strong {
  font-size: 11.5px;
  color: var(--im-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.im-sim-ogp-text small {
  font-size: 10px;
  color: var(--im-accent);
}

.im-sim-related-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
}

.im-sim-related-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--im-border-accent);
  border-radius: 999px;
  background: var(--im-surface-elevated);
  color: var(--im-text-secondary);
  padding: 5px 10px;
  font-size: 10.5px;
  transition: border-color 0.18s, background 0.18s, color 0.18s;
}

.im-sim-related-chip:hover {
  border-color: var(--im-accent);
  background: var(--im-accent-soft);
  color: var(--im-text);
}

.im-sim-related-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--im-accent);
  box-shadow: 0 0 0 3px rgba(229, 169, 92, 0.16);
}

/* AI Idle State */
.im-sim-ai-idle {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 20px 6px;
  animation: im-stage-enter 200ms cubic-bezier(0.16, 1, 0.3, 1);
}

.im-sim-ai-idle-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--im-accent-soft);
  border: 1px solid var(--im-border-accent);
  color: var(--im-accent-bright);
  display: grid;
  place-items: center;
  margin-bottom: 14px;
}

.im-sim-ai-idle-title {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 700;
  color: var(--im-text);
}

.im-sim-ai-idle-sub {
  margin: 0 0 20px;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--im-text-muted);
}

.im-sim-ai-examples {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.im-sim-ai-example-chip {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 13px;
  border: 1px solid var(--im-border-accent);
  border-radius: 12px;
  background: var(--im-surface-elevated);
  color: var(--im-text-secondary);
  font-size: 12px;
  text-align: left;
  transition: border-color 0.18s, background 0.18s, color 0.18s;
}

.im-sim-ai-example-chip:hover {
  border-color: var(--im-accent);
  background: var(--im-accent-soft);
  color: var(--im-text);
}

.im-sim-ai-example-chip svg {
  color: var(--im-accent-bright);
  flex-shrink: 0;
}

/* AI Briefing Card & Source List */
.im-sim-ai-briefing-card {
  margin-bottom: 18px;
  padding: 16px 18px;
  border: 1px solid var(--im-border-accent);
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(229, 169, 92, 0.08), rgba(28, 25, 23, 0.92));
  animation: im-stage-enter 220ms cubic-bezier(0.16, 1, 0.3, 1);
}

.im-sim-ai-briefing-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(229, 169, 92, 0.16);
  color: var(--im-accent-bright);
  font-size: 11px;
  font-weight: 700;
  margin-bottom: 8px;
}

.im-sim-ai-briefing-query {
  margin: 0 0 10px;
  color: var(--im-text-muted);
  font-size: 12px;
  line-height: 1.45;
}

.im-sim-ai-briefing-lead {
  margin: 0 0 8px;
  color: var(--im-text);
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.55;
}

.im-sim-ai-briefing-list {
  margin: 6px 0 0;
  padding-left: 17px;
  color: var(--im-text-secondary);
  font-size: 13px;
  line-height: 1.6;
}

.im-sim-ai-briefing-list li {
  margin-bottom: 5px;
}

.im-sim-ai-briefing-list strong {
  color: var(--im-accent-bright);
}

.im-sim-sources-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--im-text-muted);
}

.im-sim-skeleton-line {
  height: 12px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.09);
  margin-top: 8px;
  animation: im-skeleton-pulse 1.2s ease-in-out infinite;
}

@keyframes im-skeleton-pulse {
  0%, 100% { opacity: 0.45; }
  50% { opacity: 0.9; }
}

/* Graph Canvas */
.im-sim-graph-wrap {
  position: relative;
  height: 100%;
  border-radius: 18px;
  border: 1px solid var(--im-border);
  background: radial-gradient(circle at 50% 45%, rgba(229, 169, 92, 0.06), #121110 70%);
  overflow: hidden;
}

.im-sim-graph-node {
  position: absolute;
  transform: translate(-50%, -50%);
  padding: 7px 11px;
  border-radius: 999px;
  border: 1px solid var(--im-border);
  background: var(--im-surface-elevated);
  color: var(--im-text);
  font-size: 11px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.38);
  transition: border-color 0.16s, transform 0.16s;
}

.im-sim-graph-node.is-selected {
  border-color: var(--im-accent-bright);
  transform: translate(-50%, -50%) scale(1.06);
}

.im-sim-graph-sheet {
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 10px;
  padding: 13px 14px;
  border-radius: 15px;
  border: 1px solid var(--im-border-accent);
  background: rgba(26, 24, 22, 0.96);
  backdrop-filter: blur(12px);
  animation: im-stage-enter 180ms ease-out;
}

/* Bottom Thumbzone Capture Bar (Real .capture-zone / .capture-box) */
.im-sim-capture-zone {
  padding: 10px 14px 14px;
  background: linear-gradient(to top, rgba(18, 17, 16, 0.98) 68%, rgba(18, 17, 16, 0));
  flex-shrink: 0;
}

.im-sim-capture-box {
  min-height: 54px;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 6px 6px 8px;
  border: 1px solid var(--im-border);
  border-radius: 999px;
  background: var(--im-surface-elevated);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.32);
  transition: border-color 0.18s;
}

.im-sim-capture-box.is-ai-mode {
  border-color: var(--im-border-accent);
}

.im-sim-ai-toggle {
  height: 36px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--im-border);
  background: var(--im-surface);
  color: var(--im-text-muted);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
  transition: all 0.18s ease;
}

.im-sim-ai-toggle.is-active {
  border-color: var(--im-accent);
  background: var(--im-accent-soft);
  color: var(--im-accent-bright);
}

.im-sim-capture-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--im-text);
  font-size: 13px;
}

.im-sim-capture-input::placeholder {
  color: var(--im-text-muted);
}

.im-sim-voice-btn {
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 50%;
  background: var(--im-accent-soft);
  color: var(--im-accent-bright);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.im-sim-save-btn {
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--im-accent), var(--im-accent-bright));
  color: var(--im-accent-ink);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  box-shadow: 0 4px 14px rgba(229, 169, 92, 0.22);
}
`;

function SparkIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
    </svg>
  );
}

export function IdeamoryLiveSimulator() {
  const [displayMode, setDisplayMode] = useState<DisplayMode>("CACHE");
  const [isAiMode, setIsAiMode] = useState(false);
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [briefingResult, setBriefingResult] = useState<BriefingResult | null>(null);

  const [memos, setMemos] = useState<MemoItem[]>(INITIAL_MEMOS);
  const [searchQuery, setSearchQuery] = useState("");
  const [relatedFilterId, setRelatedFilterId] = useState<string | null>(null);
  const [captureInput, setCaptureInput] = useState("");

  const [graphThreshold, setGraphThreshold] = useState(72);
  const [selectedGraphId, setSelectedGraphId] = useState<string>("m1");

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const scheduleTimer = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const visibleMemos = useMemo(() => {
    let list = memos;
    if (relatedFilterId) {
      const anchor = memos.find((m) => m.id === relatedFilterId);
      const relatedSet = new Set(anchor?.relatedIds ?? []);
      list = list.filter((m) => m.id === relatedFilterId || relatedSet.has(m.id));
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (m) =>
          m.text.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
      );
    }
    return list;
  }, [memos, relatedFilterId, searchQuery]);

  const handleCreateMemo = (rawText: string) => {
    const { explicitCategory, body } = parseDirective(rawText);
    if (!body) return;

    const id = `m-${Date.now()}`;
    const newMemo: MemoItem = {
      id,
      category: explicitCategory ?? "분류 중...",
      pending: !explicitCategory,
      time: "방금 전",
      text: body,
      relatedIds: ["m1"],
    };

    setMemos((prev) => [newMemo, ...prev]);
    setCaptureInput("");
    setDisplayMode("CACHE");

    if (!explicitCategory) {
      scheduleTimer(() => {
        setMemos((prev) =>
          prev.map((m) =>
            m.id === id ? { ...m, category: inferCategory(body), pending: false } : m
          )
        );
      }, 750);
    }
  };

  const handleAskAi = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || isAiSearching) return;

    setDisplayMode("CACHE");
    setIsAiMode(true);
    setIsAiSearching(true);
    setCaptureInput("");

    scheduleTimer(() => {
      setIsAiSearching(false);
      setBriefingResult(buildMockBriefing(trimmed, memos));
    }, 520);
  };

  const handleSubmitCapture = () => {
    if (isAiMode) {
      handleAskAi(captureInput);
    } else {
      handleCreateMemo(captureInput);
    }
  };

  const selectedGraphMemo = memos.find((m) => m.id === selectedGraphId);

  return (
    <div className="im-sim-root">
      <style>{SCOPED_CSS}</style>
      <div className="im-sim-device" role="region" aria-label="Ideamory 라이브 인터랙션 시뮬레이터">
        {/* Topbar: FocusHeader (AI Mode) | GraphFloatingTop | Standard Topbar */}
        {isAiMode ? (
          <header className="im-sim-topbar im-sim-focus-header">
            <button
              type="button"
              className="im-sim-icon-btn"
              aria-label="타임라인으로 돌아가기"
              onClick={() => {
                setIsAiMode(false);
                setIsAiSearching(false);
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="im-sim-focus-title">
              <SparkIcon size={15} />
              <span>AI 검색</span>
            </div>
            <div className="im-sim-focus-spacer" />
          </header>
        ) : displayMode === "GRAPH" ? (
          <div className="im-sim-graph-top">
            <button
              type="button"
              className="im-sim-icon-btn"
              aria-label="타임라인 보기"
              onClick={() => setDisplayMode("CACHE")}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="im-sim-threshold-pill">
              <span>연결</span>
              <input
                type="range"
                min={55}
                max={90}
                value={graphThreshold}
                onChange={(e) => setGraphThreshold(Number(e.target.value))}
                aria-label="지식망 연결 강도"
              />
              <strong>{(graphThreshold / 100).toFixed(2)}</strong>
            </div>
            <button
              type="button"
              className="im-sim-view-toggle is-graph"
              onClick={() => setDisplayMode("CACHE")}
            >
              <span>타임라인</span>
            </button>
          </div>
        ) : (
          <header className="im-sim-topbar">
            <button
              type="button"
              className="im-sim-icon-btn"
              aria-label="필터 초기화"
              onClick={() => {
                setSearchQuery("");
                setRelatedFilterId(null);
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <div className="im-sim-logo-mark" title="IDEAMORY">I</div>

            <div className="im-sim-header-search">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="생각이나 키워드 검색..."
                aria-label="메모 검색"
              />
              <button
                type="button"
                className="im-sim-search-submit"
                aria-label="검색"
                onClick={() => {}}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </button>
            </div>

            <button
              type="button"
              className="im-sim-view-toggle"
              onClick={() => setDisplayMode("GRAPH")}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
              </svg>
              <span>지식망</span>
            </button>
          </header>
        )}

        {/* Main Viewport */}
        <main className="im-sim-body">
          {isAiMode ? (
            isAiSearching ? (
              <div className="im-sim-ai-briefing-card">
                <span className="im-sim-ai-briefing-badge">
                  <SparkIcon size={12} />
                  <span>AI 브리핑 생성 중...</span>
                </span>
                <div className="im-sim-skeleton-line" style={{ width: "90%", height: 15 }} />
                <div className="im-sim-skeleton-line" style={{ width: "76%" }} />
                <div className="im-sim-skeleton-line" style={{ width: "60%" }} />
              </div>
            ) : briefingResult ? (
              <>
                <section className="im-sim-ai-briefing-card" aria-label="AI 요약 브리핑">
                  <span className="im-sim-ai-briefing-badge">
                    <SparkIcon size={12} />
                    <span>AI 브리핑</span>
                  </span>
                  <p className="im-sim-ai-briefing-query">{briefingResult.query}</p>
                  <p className="im-sim-ai-briefing-lead">{briefingResult.lead}</p>
                  <ul className="im-sim-ai-briefing-list">
                    {briefingResult.bullets.map((b) => (
                      <li key={b.label}>
                        <strong>{b.label}</strong>: {b.detail}
                      </li>
                    ))}
                  </ul>
                </section>

                <div className="im-sim-sources-header">
                  <span>참고한 메모 ({briefingResult.sourceIds.length})</span>
                </div>
                <div className="im-sim-timeline">
                  {memos
                    .filter((m) => briefingResult.sourceIds.includes(m.id))
                    .map((memo) => (
                      <article key={memo.id} className="im-sim-note-card">
                        <div className="im-sim-note-meta">
                          <time>{memo.time}</time>
                          <span className="im-sim-category-label">{memo.category}</span>
                        </div>
                        <div className="im-sim-note-copy">{memo.text}</div>
                      </article>
                    ))}
                </div>
              </>
            ) : (
              <section className="im-sim-ai-idle">
                <div className="im-sim-ai-idle-icon">
                  <SparkIcon size={20} />
                </div>
                <h2 className="im-sim-ai-idle-title">내 메모에 대해 무엇이든 물어보세요</h2>
                <p className="im-sim-ai-idle-sub">
                  저장해 둔 메모와 링크를 바탕으로 핵심만 1장 브리핑으로 정리해 드려요.
                </p>
                <div className="im-sim-ai-examples">
                  {AI_EXAMPLE_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="im-sim-ai-example-chip"
                      onClick={() => handleAskAi(prompt)}
                    >
                      <SparkIcon size={13} />
                      <span>{prompt}</span>
                    </button>
                  ))}
                </div>
              </section>
            )
          ) : displayMode === "GRAPH" ? (
            <div className="im-sim-graph-wrap">
              <svg width="100%" height="100%" viewBox="0 0 350 380" aria-label="제텔카스텐 지식망">
                {GRAPH_EDGES.map((edge) => {
                  const visible = edge.similarity * 100 >= graphThreshold;
                  if (!visible) return null;
                  const from = GRAPH_NODES.find((n) => n.id === edge.from)!;
                  const to = GRAPH_NODES.find((n) => n.id === edge.to)!;
                  return (
                    <line
                      key={`${edge.from}-${edge.to}`}
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      stroke="#E5A95C"
                      strokeOpacity={0.55}
                      strokeWidth={2}
                    />
                  );
                })}
              </svg>
              {GRAPH_NODES.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedGraphId(node.id)}
                  className={`im-sim-graph-node${selectedGraphId === node.id ? " is-selected" : ""}`}
                  style={{ left: `${(node.x / 350) * 100}%`, top: `${(node.y / 380) * 100}%` }}
                >
                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: node.color }} />
                  <span>{node.label}</span>
                </button>
              ))}
              {selectedGraphMemo ? (
                <div className="im-sim-graph-sheet">
                  <div className="im-sim-note-meta">
                    <time>{selectedGraphMemo.time}</time>
                    <span className="im-sim-category-label">{selectedGraphMemo.category}</span>
                  </div>
                  <div className="im-sim-note-copy" style={{ fontSize: 12.5 }}>
                    {selectedGraphMemo.text}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <div className="im-sim-timeline-label">
                <span>{relatedFilterId ? "연관 메모 필터" : "전체 메모"}</span>
                <span className="im-sim-timeline-line" />
                <span className="im-sim-sort-label">최신순</span>
              </div>

              {relatedFilterId ? (
                <div className="im-sim-filter-banner">
                  <span>연관 메모 모아보는 중</span>
                  <button
                    type="button"
                    aria-label="필터 해제"
                    onClick={() => setRelatedFilterId(null)}
                  >
                    ✕
                  </button>
                </div>
              ) : null}

              <div className="im-sim-timeline">
                {visibleMemos.map((memo) => (
                  <article key={memo.id} className="im-sim-note-card">
                    <div className="im-sim-note-meta">
                      <time>{memo.time}</time>
                      <div className="im-sim-note-meta-actions">
                        <span
                          className={`im-sim-category-label${memo.pending ? " is-pending" : ""}`}
                        >
                          {memo.category}
                        </span>
                        <button
                          type="button"
                          className="im-sim-trash-btn"
                          aria-label="메모 삭제"
                          onClick={() =>
                            setMemos((prev) => prev.filter((item) => item.id !== memo.id))
                          }
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <div className="im-sim-note-copy">{memo.text}</div>

                    {memo.ogp ? (
                      <div className="im-sim-ogp-card">
                        <div className="im-sim-ogp-icon">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="10" />
                            <path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
                          </svg>
                        </div>
                        <div className="im-sim-ogp-text">
                          <strong>{memo.ogp.title}</strong>
                          <small>{memo.ogp.domain}</small>
                        </div>
                      </div>
                    ) : null}

                    {memo.relatedIds && memo.relatedIds.length > 0 ? (
                      <div className="im-sim-related-row">
                        <button
                          type="button"
                          className="im-sim-related-chip"
                          onClick={() =>
                            setRelatedFilterId((prev) => (prev === memo.id ? null : memo.id))
                          }
                        >
                          <span className="im-sim-related-dot" />
                          <span>연관 {memo.relatedIds.length}</span>
                        </button>
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            </>
          )}
        </main>

        {/* Bottom Thumbzone Capture Bar */}
        <footer className="im-sim-capture-zone">
          <div className={`im-sim-capture-box${isAiMode ? " is-ai-mode" : ""}`}>
            <button
              type="button"
              className={`im-sim-ai-toggle${isAiMode ? " is-active" : ""}`}
              aria-pressed={isAiMode}
              onClick={() => {
                setIsAiMode((prev) => !prev);
                setIsAiSearching(false);
              }}
            >
              <SparkIcon size={12} />
              <span>AI</span>
            </button>

            <input
              type="text"
              className="im-sim-capture-input"
              value={captureInput}
              onChange={(e) => setCaptureInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  handleSubmitCapture();
                }
              }}
              placeholder={
                isAiMode
                  ? "내 메모에 대해 무엇이든 물어보세요..."
                  : "지금 떠오른 생각을 기록하세요..."
              }
              aria-label={isAiMode ? "AI 질문 입력" : "메모 입력"}
            />

            <button
              type="button"
              className="im-sim-save-btn"
              onClick={handleSubmitCapture}
              aria-label={isAiMode ? "AI 검색" : "메모 저장"}
            >
              {isAiMode ? (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              )}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default IdeamoryLiveSimulator;