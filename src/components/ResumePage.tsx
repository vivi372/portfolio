import { useEffect } from 'react';

export type PortfolioRoleKey = 'k7x' | 'm4p' | 'v8n';

interface ResumeVariant {
  badge: string;
  subtitle: string;
  pageTitle: string;
  summaryLead: string;
  portfolioUrl: string;
  portfolioLabel: string;
  portfolioRoute: PortfolioRoleKey;
}

const RESUME_VARIANTS: Record<PortfolioRoleKey, ResumeVariant> = {
  k7x: {
    badge: 'AI Product Builder',
    subtitle: 'AI 프로덕트 빌더',
    pageTitle: '박근태 이력서 | AI 프로덕트 빌더',
    summaryLead:
      'AI로 개발 생산성을 극대화하되, 아키텍처와 품질 통제권은 직접 쥐는 AI 프로덕트 빌더입니다.',
    portfolioUrl: 'https://vivi372.github.io/portfolio/k7x',
    portfolioLabel: 'vivi372.github.io/portfolio/k7x',
    portfolioRoute: 'k7x',
  },
  m4p: {
    badge: 'Full-Stack Developer',
    subtitle: '풀스택 개발자',
    pageTitle: '박근태 이력서 | 풀스택 개발자',
    summaryLead:
      '프론트엔드부터 백엔드, DB 설계까지 직접 구현하고 끝까지 운영하는 풀스택 개발자입니다.',
    portfolioUrl: 'https://vivi372.github.io/portfolio/m4p',
    portfolioLabel: 'vivi372.github.io/portfolio/m4p',
    portfolioRoute: 'm4p',
  },
  v8n: {
    badge: 'Backend Developer',
    subtitle: '백엔드 개발자',
    pageTitle: '박근태 이력서 | 백엔드 개발자',
    summaryLead:
      '계층 분리된 서버 아키텍처와 관측 가능한 로그 파이프라인으로 안정적인 백엔드 시스템을 설계·운영하는 개발자입니다.',
    portfolioUrl: 'https://vivi372.github.io/portfolio/v8n',
    portfolioLabel: 'vivi372.github.io/portfolio/v8n',
    portfolioRoute: 'v8n',
  },
};

function buildSiblingHref(targetRoute: string): string {
  if (typeof window === 'undefined') return `/${targetRoute}`;
  const cleanPath = window.location.pathname.replace(/\/?(k7x|m4p|v8n|r7k|r4m|r8n)\/?$/i, '').replace(/\/$/, '');
  return `${cleanPath}/${targetRoute}`;
}

const RESUME_SCOPED_CSS = `
.resume-page-wrap {
  --resume-accent: #4338ca;
  --resume-accent-soft: #eef2ff;
  --resume-accent-border: #c7d2fe;
  font-family: 'Pretendard Variable', 'Pretendard', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif;
  background-color: #e2e8f0;
  color: #0f172a;
  min-height: 100vh;
  padding: 16px 0 36px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
}

@media (min-width: 640px) {
  .resume-page-wrap {
    padding: 36px 0;
  }
}

.resume-font-mono {
  font-family: 'JetBrains Mono', 'Pretendard Variable', 'Pretendard', monospace;
}

.resume-accent-text {
  color: var(--resume-accent);
}

.resume-accent-soft-bg {
  background-color: var(--resume-accent-soft);
}

.resume-accent-border {
  border-color: var(--resume-accent-border);
}

.resume-accent-left-border {
  border-left-color: var(--resume-accent);
}

.resume-a4-sheet {
  width: 210mm;
  min-height: 297mm;
  margin: 0 auto;
  background: #ffffff;
  box-shadow: 0 20px 45px -12px rgba(15, 23, 42, 0.14), 0 4px 14px -4px rgba(15, 23, 42, 0.06);
  padding: 15mm 17mm;
  box-sizing: border-box;
}

@media screen and (max-width: 820px) {
  .resume-page-wrap {
    background-color: #ffffff;
    padding: 0;
  }
  .resume-a4-sheet {
    width: 100%;
    min-height: auto;
    padding: 24px 18px;
    box-shadow: none;
  }
}

.resume-section-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.92rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #0f172a;
  padding-bottom: 0.45rem;
  border-bottom: 1.5px solid #e2e8f0;
  margin-bottom: 0.9rem;
  break-after: avoid;
  page-break-after: avoid;
}

.resume-section-bar {
  width: 4px;
  height: 15px;
  border-radius: 2px;
  background-color: var(--resume-accent);
  display: inline-block;
  flex-shrink: 0;
}

.resume-code-inline {
  font-family: 'JetBrains Mono', 'Pretendard Variable', 'Pretendard', monospace;
  font-size: 0.78em;
  background-color: #f1f5f9;
  color: #334155;
  padding: 0.08rem 0.35rem;
  border-radius: 4px;
  border: 1px solid #e2e8f0;
}

@page {
  size: A4 portrait;
  margin: 0;
}

@media print {
  html,
  body {
    background: #ffffff !important;
    margin: 0 !important;
    padding: 0 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  .resume-page-wrap {
    background: #ffffff !important;
    padding: 0 !important;
    min-height: auto !important;
  }

  .no-print {
    display: none !important;
  }

  .resume-a4-sheet {
    width: 100% !important;
    min-height: auto !important;
    margin: 0 !important;
    padding: 12mm 14mm !important;
    box-shadow: none !important;
    border-radius: 0 !important;
  }

  .avoid-break {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .print-page-break {
    break-before: page;
    page-break-before: always;
    padding-top: 12mm !important;
  }

  .resume-a4-sheet a {
    text-decoration: none !important;
  }
}
`;

export default function ResumePage({ roleKey }: { roleKey: PortfolioRoleKey }) {
  const variant = RESUME_VARIANTS[roleKey];
  const isBackend = roleKey === 'v8n';
  const portfolioHref = buildSiblingHref(variant.portfolioRoute);

  useEffect(() => {
    document.title = variant.pageTitle;
  }, [variant.pageTitle]);

  return (
    <div className="resume-page-wrap">
      <style>{RESUME_SCOPED_CSS}</style>

      {/* Top Utility Toolbar (Hidden on Print) */}
      <div className="no-print max-w-[210mm] mx-auto mb-4 px-4 sm:px-0 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <a
          href={portfolioHref}
          className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl border border-slate-200/90 shadow-sm transition"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          포트폴리오로 돌아가기
        </a>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
            />
          </svg>
          PDF로 저장 / 인쇄
        </button>
      </div>

      {/* A4 Main Resume Document */}
      <main className="resume-a4-sheet rounded-none sm:rounded-2xl">
        {/* ==================== HEADER ==================== */}
        <header className="pb-5 mb-6 border-b-2 border-slate-900 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase resume-accent-text resume-accent-soft-bg border resume-accent-border px-2.5 py-0.5 rounded-md mb-2">
              {variant.badge}
            </div>
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h1 className="text-[28px] sm:text-[30px] font-extrabold tracking-tight text-slate-900 leading-none">
                박근태
              </h1>
              <span className="text-sm font-semibold text-slate-500">{variant.subtitle}</span>
            </div>
          </div>

          {/* Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1 text-[11.5px] text-slate-600 resume-font-mono">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-sans font-semibold text-[11px] w-14 sm:w-auto">Email</span>
              <span className="text-slate-800">ym970825@naver.com</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-sans font-semibold text-[11px] w-14 sm:w-auto">Phone</span>
              <span className="text-slate-800">010-4178-3799</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-sans font-semibold text-[11px] w-14 sm:w-auto">GitHub</span>
              <a
                href="https://github.com/vivi372"
                target="_blank"
                rel="noopener noreferrer"
                className="resume-accent-text font-medium hover:underline"
              >
                vivi372 ↗
              </a>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-sans font-semibold text-[11px] w-14 sm:w-auto">Portfolio</span>
              <a
                href={portfolioHref}
                className="resume-accent-text font-medium hover:underline"
              >
                포트폴리오 보기 ↗
              </a>
            </div>
          </div>
        </header>

        {/* ==================== 1. SUMMARY ==================== */}
        <section className="mb-6 avoid-break">
          <h2 className="resume-section-title">
            <span className="resume-section-bar" />
            직무 요약 <span className="text-slate-400 font-semibold text-xs ml-0.5">Summary</span>
          </h2>

          <div className="bg-slate-50/90 border border-slate-200/80 border-l-4 resume-accent-left-border rounded-r-xl rounded-l-sm p-4">
            <p className="text-[13.5px] font-semibold text-slate-900 mb-2.5 leading-snug">
              {variant.summaryLead}
            </p>
            <ul className="flex flex-col gap-1.5 text-[12.5px] text-slate-700 leading-relaxed">
              <li className={`flex items-start gap-2 ${isBackend ? 'order-3' : 'order-1'}`}>
                <span className="resume-accent-text font-bold mt-[1px]">▪</span>
                <span>
                  <strong className="text-slate-900">AI 협업 통제 및 월권 방지:</strong> 에이전트가 캐시를 과신하거나 기획 개발 검증의 경계를 넘어 월권하지 않도록, Gemini Notebook에 단일 명세를 고정하고 구현 에이전트와 테스터 에이전트를 분리해 운영합니다.
                </span>
              </li>
              <li className={`flex items-start gap-2 ${isBackend ? 'order-1' : 'order-2'}`}>
                <span className="resume-accent-text font-bold mt-[1px]">▪</span>
                <span>
                  <strong className="text-slate-900">전 계층 아키텍처 일관성 유지:</strong> Controller–Service–Repository 3계층 분리와 도메인 격리를 원칙으로 두고, <code className="resume-code-inline">INV_WARN_*</code>이나 <code className="resume-code-inline">SYS_ERROR_*</code>처럼 규격화한 백엔드 에러 코드와 프론트엔드 UI 처리를 일대일로 연동해 예외 흐름을 통제합니다.
                </span>
              </li>
              <li className={`flex items-start gap-2 ${isBackend ? 'order-2' : 'order-3'}`}>
                <span className="resume-accent-text font-bold mt-[1px]">▪</span>
                <span>
                  <strong className="text-slate-900">로그와 시각 증적 중심의 검증:</strong> <code className="resume-code-inline">X-Trace-Id</code> 기반의 전 계층 로깅으로 장애 원인을 빠르게 추적하며, 실브라우저 통합 테스트 GIF와 Trace 로그, 그리고 직접 실사용 검증을 통과한 코드만 프로덕션에 배포합니다.
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* ==================== 2. TECH STACK ==================== */}
        <section className="mb-6 avoid-break">
          <h2 className="resume-section-title">
            <span className="resume-section-bar" />
            기술 스택 <span className="text-slate-400 font-semibold text-xs ml-0.5">Tech Stack</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12px]">
            <div className="border border-slate-200/90 rounded-lg px-3.5 py-2.5 bg-white">
              <div className="text-[11px] font-bold uppercase tracking-wider resume-accent-text mb-1.5">
                백엔드 &amp; 아키텍처
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Spring Boot 3</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Spring Framework(Legacy)</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">NestJS</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">MyBatis</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Drizzle ORM</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Node.js</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Rust</span>
              </div>
            </div>

            <div className="border border-slate-200/90 rounded-lg px-3.5 py-2.5 bg-white">
              <div className="text-[11px] font-bold uppercase tracking-wider resume-accent-text mb-1.5">
                데이터 &amp; AI
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">PostgreSQL</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Oracle DB</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Supabase</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">pgvector</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Gemini Vision / Embedding API</span>
              </div>
            </div>

            <div className={`border border-slate-200/90 rounded-lg px-3.5 py-2.5 bg-white ${isBackend ? 'order-4' : 'order-3'}`}>
              <div className="text-[11px] font-bold uppercase tracking-wider resume-accent-text mb-1.5">
                프론트엔드 &amp; 모바일
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">React</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Next.js</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">TypeScript</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Vite</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Tailwind CSS</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">JSP</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Capacitor</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Tauri</span>
              </div>
            </div>

            <div className={`border border-slate-200/90 rounded-lg px-3.5 py-2.5 bg-white ${isBackend ? 'order-3' : 'order-4'}`}>
              <div className="text-[11px] font-bold uppercase tracking-wider resume-accent-text mb-1.5">
                관측성 &amp; 배포
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Docker</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">AOP &amp; MDC 로그</span>
                <span className="resume-font-mono text-[11px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">Sentry</span>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 3. EXPERIENCE ==================== */}
        <section className="mb-6 avoid-break">
          <h2 className="resume-section-title">
            <span className="resume-section-bar" />
            업무 경력 <span className="text-slate-400 font-semibold text-xs ml-0.5">Experience</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-5 px-1">
            <div className="sm:col-span-3">
              <div className="text-[14.5px] font-extrabold text-slate-900">프로와이즈</div>
              <div className="text-xs font-semibold resume-accent-text mt-0.5">SI 개발자</div>
              <div className="text-[11.5px] resume-font-mono text-slate-500 mt-1">2024.11 ~ 2025.04</div>
            </div>
            <div className="sm:col-span-9 sm:border-l sm:border-slate-200 sm:pl-5">
              <div className="text-[13px] font-bold text-slate-800 mb-1.5">
                은행 모바일 앱 웹뷰 및 어드민 페이지 개발 운영
              </div>
              <ul className="space-y-1.5 text-[12.5px] text-slate-700 leading-relaxed list-disc list-outside ml-4">
                <li>은행 모바일 앱 내 하이브리드 웹뷰 화면 개발 및 단말 UI/예외 처리 검수 대응</li>
                <li>내부 운영 관리용 어드민 백오피스 페이지(JSP) 및 데이터 조회 수정(CRUD) 기능 구현</li>
                <li>레거시 Spring MVC 환경에서 요구사항에 맞춘 화면 구성, 백엔드 로직 작성 및 SQL 쿼리 개발</li>
              </ul>
            </div>
          </div>
        </section>

        {/* ==================== 4. EDUCATION ==================== */}
        <section className="mb-6 avoid-break">
          <h2 className="resume-section-title">
            <span className="resume-section-bar" />
            학력 및 교육 이력 <span className="text-slate-400 font-semibold text-xs ml-0.5">Education</span>
          </h2>

          <div className="space-y-2 px-1 text-[12.5px]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 py-1 border-b border-slate-100">
              <div>
                <span className="font-bold text-slate-900">안양대학교</span>
                <span className="text-slate-400 mx-1.5">·</span>
                <span className="text-slate-700">전기전자공학과 학사 졸업</span>
              </div>
              <span className="text-[11.5px] resume-font-mono text-slate-500">2016.03 ~ 2020.02</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 py-1">
              <div>
                <span className="font-bold text-slate-900">이젠컴퓨터학원</span>
                <span className="text-slate-400 mx-1.5">·</span>
                <span className="text-slate-700">풀스택 개발자 수료</span>
              </div>
              <span className="text-[11.5px] resume-font-mono text-slate-500">2024.04 ~ 2024.10</span>
            </div>
          </div>
        </section>

        {/* ==================== 5. CORE PROJECTS ==================== */}
        <section className="print-page-break">
          <h2 className="resume-section-title">
            <span className="resume-section-bar" />
            핵심 프로젝트 <span className="text-slate-400 font-semibold text-xs ml-0.5">Projects</span>
          </h2>

          <div className="flex flex-col gap-5">
            {/* Project 1: Ideamory */}
            <article className={`border border-slate-200/90 rounded-xl p-4 bg-white avoid-break ${isBackend ? 'order-2' : 'order-1'}`}>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs resume-font-mono font-bold resume-accent-text">{isBackend ? '02' : '01'}</span>
                    <h3 className="text-[16px] font-extrabold text-slate-900">Ideamory (아이디모리)</h3>
                    <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      2026.11 · 1인 개발
                    </span>
                  </div>
                  <p className="text-[12.5px] text-slate-600 mt-1 font-medium">
                    별도 정리 없이 기록하면 AI가 맥락을 분류 연결해 주는 모바일 지식 서재
                  </p>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] resume-font-mono shrink-0">
                  <a
                    href="https://ideamory.vercel.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 resume-accent-soft-bg resume-accent-text border resume-accent-border px-2 py-0.5 rounded font-semibold hover:opacity-80"
                  >
                    Live Demo ↗
                  </a>
                  <a
                    href="https://github.com/vivi372/ideamory"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded font-semibold hover:bg-slate-200/70"
                  >
                    GitHub ↗
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 mb-3">
                <span className="text-[10.5px] font-bold text-slate-400 uppercase mr-1">Stack</span>
                {['NestJS', 'Next.js', 'React', 'TypeScript', 'PostgreSQL', 'pgvector', 'Drizzle ORM', 'Supabase', 'Gemini API', 'Capacitor', 'Docker'].map(
                  (stack) => (
                    <span
                      key={stack}
                      className="text-[10.5px] resume-font-mono bg-slate-50 border border-slate-200/80 text-slate-700 px-1.5 py-0.5 rounded"
                    >
                      {stack}
                    </span>
                  )
                )}
              </div>

              <ul className="flex flex-col gap-2 text-[12.5px] text-slate-700 leading-relaxed list-disc list-outside ml-4">
                <li className={isBackend ? 'order-3' : 'order-1'}>
                  <strong className="text-slate-900">무가입 즉시 진입 및 비동기 AI 분류:</strong> 단말 고유 게스트 토큰과 낙관적 UI를 적용해 회원가입 없이 앱 진입 직후 메모를 저장하고, 백그라운드 AI 문맥 분석으로 카테고리를 자동 분류하는 파이프라인을 구축했습니다.
                </li>
                <li className={isBackend ? 'order-1' : 'order-2'}>
                  <strong className="text-slate-900">인증 지연 제거 및 쿼리 직접 제어:</strong> 무거운 Supabase SDK 대신 <code className="resume-code-inline">jose</code> 기반 인메모리 JWKS 로컬 서명 검증으로 외부 인증 왕복을 없앴으며, Drizzle ORM을 채택해 <code className="resume-code-inline">pgvector</code> 연산자와 FTS 전문 검색 쿼리를 직접 제어했습니다.
                </li>
                <li className={isBackend ? 'order-2' : 'order-3'}>
                  <strong className="text-slate-900">문장형 질문을 위한 하이브리드 RAG 튜닝:</strong> 긴 문장형 질문에서 코사인 유사도가 낮아지는 문제를 해결하기 위해 초경량 LLM으로 질문을 2~3개 서브쿼리로 분해하고, FTS와 벡터 검색 결과에 RRF 가중치를 적용해 검색 정확도를 높였습니다.
                </li>
                <li className="order-4">
                  <strong className="text-slate-900">명세 기반 AI 협업 및 PR 코드리뷰 파이프라인:</strong> Gemini Notebook에 단일 명세를 고정해 에이전트의 월권을 막고, 구현과 테스터 에이전트를 분리해 <strong>약 55건의 PR 코드리뷰</strong>를 거치며 누락된 기능과 엣지 케이스, 계층 분리 위반을 사전에 걸러냈습니다.
                </li>
              </ul>
            </article>

            {/* Project 2: 오늘의 뚝딱 (Dduktak) */}
            <article className={`border border-slate-200/90 rounded-xl p-4 bg-white avoid-break ${isBackend ? 'order-1' : 'order-2'}`}>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs resume-font-mono font-bold resume-accent-text">{isBackend ? '01' : '02'}</span>
                    <h3 className="text-[16px] font-extrabold text-slate-900">오늘의 뚝딱 (Dduktak)</h3>
                    <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      2026.10 ~ 2026.11 · 1인 개발
                    </span>
                  </div>
                  <p className="text-[12.5px] text-slate-600 mt-1 font-medium">
                    1인 가구를 위한 냉장고 식재료 관리 및 선입선출 기반 레시피 추천 서비스
                  </p>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] resume-font-mono shrink-0">
                  <a
                    href="https://dduktak-one.vercel.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 resume-accent-soft-bg resume-accent-text border resume-accent-border px-2 py-0.5 rounded font-semibold hover:opacity-80"
                  >
                    Live Demo ↗
                  </a>
                  <a
                    href="https://github.com/vivi372/dduktak"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded font-semibold hover:bg-slate-200/70"
                  >
                    GitHub ↗
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 mb-3">
                <span className="text-[10.5px] font-bold text-slate-400 uppercase mr-1">Stack</span>
                {['Spring Boot 3', 'Java', 'MyBatis', 'React', 'Vite', 'TypeScript', 'Gemini Flash Lite Vision', 'Supabase', 'Capacitor', 'Docker'].map(
                  (stack) => (
                    <span
                      key={stack}
                      className="text-[10.5px] resume-font-mono bg-slate-50 border border-slate-200/80 text-slate-700 px-1.5 py-0.5 rounded"
                    >
                      {stack}
                    </span>
                  )
                )}
              </div>

              <ul className="space-y-2 text-[12.5px] text-slate-700 leading-relaxed list-disc list-outside ml-4">
                <li>
                  <strong className="text-slate-900">512MB RAM 제약 극복 및 고아 파일 보상 로직:</strong> Render 무료 인스턴스의 메모리 한계를 피하기 위해 브라우저에서 WebP 압축 후 스토리지로 직접 업로드하는 구조를 택했고, DB와 스토리지 간 트랜잭션 불일치로 생기는 고아 파일을 회수하는 보상 로직을 구현했습니다.
                </li>
                <li>
                  <strong className="text-slate-900">AI 교차 추론을 통한 선입선출 재고 및 예외 처리:</strong> 유통기한 임박 재료 우선 소진 알고리즘을 설계하고, AI와의 브레인스토밍으로 엣지케이스 후보를 추린 뒤 직접 검증해 수량 초과 차감이나 기한 경과 재료 처리 규칙을 정의했습니다.
                </li>
                <li>
                  <strong className="text-slate-900">비정형 영수증 처리를 위한 Gemini Flash Lite Vision 도입:</strong> 고정 템플릿 위주인 기존 무료 OCR 대신 Gemini Flash Lite Vision을 도입해, 마트마다 양식이 다른 영수증에서 정규식 파서 없이 정형 JSON 데이터를 추출했습니다.
                </li>
                <li>
                  <strong className="text-slate-900">백엔드 주도 에러 UI 규격화 및 전 계층 로깅:</strong> 백엔드 에러 코드에 모달 토스트 노출 여부와 색상 기준을 매핑해 프론트엔드가 일괄 렌더링하도록 설계하고, Spring AOP MDC 기반 <code className="resume-code-inline">X-Trace-Id</code>로 전 계층 요청 흐름을 추적했습니다.
                </li>
              </ul>
            </article>
          </div>
        </section>

        {/* ==================== 6. SUB PROJECTS ==================== */}
        <section className="mt-6 avoid-break">
          <h2 className="resume-section-title">
            <span className="resume-section-bar" />
            서브 프로젝트 <span className="text-slate-400 font-semibold text-xs ml-0.5">Sub Projects</span>
          </h2>

          <article className="border border-slate-200/90 rounded-xl p-4 bg-white avoid-break">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-2 mb-2.5 border-b border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[15px] font-extrabold text-slate-900">JobPilot</h3>
                <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                  1인 개발
                </span>
                <span className="text-[12px] text-slate-500 font-medium">
                  지원 반복 작업 자동화 데스크톱 앱
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] resume-font-mono shrink-0">
                <a
                  href="https://github.com/vivi372/JobPilot/releases"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 resume-accent-soft-bg resume-accent-text border resume-accent-border px-2 py-0.5 rounded font-semibold hover:opacity-80"
                >
                  Releases ↗
                </a>
                <a
                  href="https://github.com/vivi372/JobPilot"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded font-semibold hover:bg-slate-200/70"
                >
                  GitHub ↗
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
              <span className="text-[10.5px] font-bold text-slate-400 uppercase mr-1">Stack</span>
              {['Tauri', 'Rust', 'TypeScript', 'React', 'Vite', 'Zustand', 'SQLite', 'Axum'].map((stack) => (
                <span
                  key={stack}
                  className="text-[10.5px] resume-font-mono bg-slate-50 border border-slate-200/80 text-slate-700 px-1.5 py-0.5 rounded"
                >
                  {stack}
                </span>
              ))}
            </div>

            <ul className="space-y-1.5 text-[12.5px] text-slate-700 leading-relaxed list-disc list-outside ml-4">
              <li>
                <strong className="text-slate-900">비동기 수집 파이프라인 및 RRF 랭킹:</strong> Tauri와 Rust 기반 비동기 파이프라인으로 3사 채용 공고를 수집하고, RRF 랭킹 알고리즘을 구현해 공고 우선순위를 로컬 SQLite에 캐싱함.
              </li>
              <li>
                <strong className="text-slate-900">로컬 HTTP 브리지 및 지원 이력 동기화:</strong> 로컬 HTTP 브리지와 유저스크립트로 브라우저 지원 폼의 이력서 자동 선택을 보조하고 실제 물리 클릭 시에만 지원 이력을 동기화함.
              </li>
            </ul>
          </article>
        </section>
      </main>
    </div>
  );
}
