import { useEffect, useRef, useState } from 'react';
import DduktakLiveSimulator from './components/simulators/DduktakLiveSimulator';
import IdeamoryLiveSimulator from './components/simulators/IdeamoryLiveSimulator';

interface TerminalLog {
  text: string;
  cls: string;
}

type TerminalTab = 'trace' | 'sql';

const TERMINAL_LOGS: TerminalLog[] = [
  {
    text: '11:12:53 [LogTrace] [46fb28ea] [MemoService.aiSearchMemos] [ENTRY] args: [{"guestToken":"[MASKED]"},{"query":"내가 기록한 개발 메모 정리해줘"}]',
    cls: 'text-accent-violet',
  },
  {
    text: '11:12:53 [LogTrace] [46fb28ea] [RagService.searchAndBrief] [ENTRY] args: [{"guestToken":"[MASKED]"},{"query":"내가 기록한 개발 메모 정리해줘"}]',
    cls: 'text-sky-400',
  },
  {
    text: '11:12:53 [LogTrace] [46fb28ea] [AiService.generateTextWithInstruction] [EXIT] elapsed: 499.61ms result: ["개발 메모", "개발 기록", "메모 정리"]',
    cls: 'text-amber-300',
  },
  {
    text: '11:12:54 [LogTrace] [46fb28ea] [AiService.batchEmbedContents] [EXIT] elapsed: 405.37ms result: ["[vector(768)]","[vector(768)]","[vector(768)]"]',
    cls: 'text-accent-indigo',
  },
  {
    text: '11:12:54 [Drizzle] [46fb28ea] [Drizzle:Query] SQL: SELECT ... FTS + ILIKE + (1 - (m.embedding <=> $4::vector)) | PARAMS: ["개발 메모",...,"[MASKED]",0.45,30]',
    cls: 'text-sky-300',
  },
  {
    text: '11:12:54 [Drizzle] [46fb28ea] [Drizzle:Query] SQL: SELECT ... WHERE m.deleted_at IS NULL AND m.guest_token = $12 | PARAMS: ["개발 기록",...,"[MASKED]",0.45,30]',
    cls: 'text-sky-300',
  },
  {
    text: '11:12:54 [Drizzle] [46fb28ea] [Drizzle:Query] SQL: SELECT ... WHERE m.deleted_at IS NULL AND m.guest_token = $12 | PARAMS: ["메모 정리",...,"[MASKED]",0.45,30]',
    cls: 'text-sky-300',
  },
  {
    text: '11:12:57 [LogTrace] [46fb28ea] [AiService.generateTextWithInstruction] [EXIT] elapsed: 2966.48ms result: "**Next.js 15 기반의 UI 고도화와 백엔드 RAG 연동..."',
    cls: 'text-accent-mint',
  },
  {
    text: '11:12:57 [LogTrace] [46fb28ea] [RagService.searchAndBrief] [EXIT] elapsed: 4438.56ms sources: 5건',
    cls: 'text-accent-mint',
  },
  {
    text: '11:12:57 [HTTP] [46fb28ea] POST /api/v1/memos/ai-search 200 - 4441.77ms',
    cls: 'text-accent-mint font-semibold',
  },
];

const DRIZZLE_SQL_LINES: TerminalLog[] = [
  { text: '-- [Drizzle] [46fb28ea] [Drizzle:Query] (서브쿼리 3건 병렬 조회 중 1건)', cls: 'text-text-muted' },
  { text: 'SELECT m.id, m.content, c.name AS "categoryName",', cls: 'text-sky-300' },
  { text: '  LEAST(1.0, GREATEST(', cls: 'text-text-body' },
  { text: "    COALESCE(ts_rank_cd(to_tsvector('simple', m.content), plainto_tsquery('simple', $1)), 0.0),", cls: 'text-accent-violet' },
  { text: "    CASE WHEN m.content ILIKE $2 ESCAPE '!' THEN 0.5", cls: 'text-accent-violet' },
  { text: "         WHEN c.name ILIKE $3 ESCAPE '!' THEN 0.45 ELSE 0.0 END", cls: 'text-accent-violet' },
  { text: '  ))::float8 AS "ftsScore",', cls: 'text-text-body' },
  { text: '  GREATEST(0.0, LEAST(1.0, (1 - (m.embedding <=> $4::vector))))::float8 AS "vectorScore"', cls: 'text-accent-mint' },
  { text: 'FROM public.memos m', cls: 'text-sky-300' },
  { text: 'INNER JOIN public.categories c ON c.id = m.category_id', cls: 'text-sky-300' },
  { text: 'LEFT JOIN public.ogp_caches ogp ON ogp.id = m.ogp_id AND ogp.expires_at > NOW()', cls: 'text-sky-300' },
  { text: 'WHERE m.deleted_at IS NULL AND m.guest_token = $12', cls: 'text-amber-300' },
  { text: 'ORDER BY "tierRank" DESC, "finalScore" DESC, m.created_at DESC LIMIT $18', cls: 'text-sky-300' },
  { text: '-- PARAMS: ["개발 메모", "%개발 메모%", "%개발 메모%", "[-0.02246, ...]", "[MASKED]", 0.45, 30]', cls: 'text-text-muted' },
];

const DDUKTAK_PILLARS = [
  {
    code: '01 재고 무결성',
    title: '스마트 레시피 매칭 & 선입선출(FIFO) 자동 차감',
    description:
      '유통기한 임박 식재료를 우선 소진하도록 레시피를 추천하고, 조리 완료 시 보유 재료를 선입선출 방식으로 자동 차감해 재고 정합성을 유지합니다.',
  },
  {
    code: '02 AI 모델 선택',
    title: 'Gemini Flash Lite Vision 채택 (정확도 & 비용 최적화)',
    description:
      '일반 OCR 대비 비정형 영수증 추출 정확도가 높고 API 비용도 유리해, 별도 후처리 규칙 없이도 영수증 품목을 구조화해 추출하도록 구현했습니다.',
  },
  {
    code: '03 인프라 최적화',
    title: '브라우저 직접 업로드 & 512MB RAM 환경 대응',
    description:
      '브라우저에서 이미지를 WebP로 압축한 뒤 스토리지 버킷으로 직접 업로드하고 JVM SerialGC 튜닝을 적용해, 512MB RAM 무료 서버에서도 OOM 없이 안정적으로 운영했습니다.',
  },
];

const IDEAMORY_PILLARS = [
  {
    code: '01 즉시 캡처 & 자동 분류',
    title: '게스트 토큰 낙관적 등록 & 비동기 AI 카테고리 분류',
    description:
      '회원가입 없이 단말 고유 게스트 토큰을 발급해 진입 장벽을 없애고, 낙관적 등록으로 메모를 입력하자마자 화면에 먼저 반영합니다. 이후 비동기 파이프라인에서 AI가 본문 문맥을 해석해 알맞은 카테고리로 자동 분류합니다.',
  },
  {
    code: '02 하이브리드 검색 & RAG',
    title: 'FTS ILIKE pgvector 가중 합산 & 서브쿼리 RAG',
    description:
      "일반 검색은 PostgreSQL FTS(to_tsvector/ts_rank_cd)와 한국어 부분 일치를 보완하는 본문 카테고리 ILIKE/strpos 조회, 그리고 pgvector 코사인 유사도를 결합해 (FTS 0.4 + 벡터 0.6) 가중 합산으로 순위를 매깁니다. RAG 브리핑에서는 질문을 LLM이 2~3개 검색어로 분해해 각각 임베딩 조회한 뒤 RRF 빈도 가중치로 합산해 답변을 생성합니다.",
  },
  {
    code: '03 인증 & 보안',
    title: 'jose 로컬 JWKS 서명 검증 & SSRF 차단 OGP 캐시',
    description:
      '매 요청마다 인증 서버를 왕복하지 않도록 jose로 JWKS 공개키를 메모리에 캐싱해 로컬에서 JWT를 검증하고, 링크 미리보기(OGP) 크롤링 시 내부망 IP DNS 접근을 차단하는 SSRF 가드와 14일 공유 캐시를 적용했습니다.',
  },
  {
    code: '04 지식 연결망',
    title: '임베딩 유사도 기반 제텔카스텐 2D 그래프',
    description:
      '저장된 메모 간 임베딩 유사도를 바탕으로 연관 메모를 자동으로 연결하고, react-force-graph-2d를 활용해 메모들의 관계를 2D 그래프 형태로 탐색할 수 있게 구현했습니다.',
  },
];

type RoleKey = 'k7x' | 'm4p';

interface RoleProfile {
  label: string;
  brandSuffix: string;
  pageTitle: string;
  heroTitlePrefix: string;
  heroHighlight: string;
  heroTitleSuffix: string;
  heroDescription: 'builder' | 'fullstack';
  contactDescription: string;
  resumeTitle: string;
  resumeRoleSummary: string;
}

const ROLE_PROFILES: Record<RoleKey, RoleProfile> = {
  k7x: {
    label: 'AI 프로덕트 빌더',
    brandSuffix: '.builder()',
    pageTitle: '박근태.builder() | AI 프로덕트 빌더',
    heroTitlePrefix: '생활 속 불편함을 ',
    heroHighlight: '직접 동작하는 웹앱 서비스',
    heroTitleSuffix: '로 만들어냅니다.',
    heroDescription: 'builder',
    contactDescription:
      '프로덕트 엔지니어링, AI 파이프라인 구축, 풀스택 포지션 제안 등 편하게 연락해 주세요.',
    resumeTitle: '박근태 AI 프로덕트 빌더 이력서',
    resumeRoleSummary: '기획 디자인 풀스택 개발 AI 연동을 직접 수행하는 프로덕트 빌더',
  },
  m4p: {
    label: '풀스택 개발자',
    brandSuffix: '.dev()',
    pageTitle: '박근태.dev() | 풀스택 개발자',
    heroTitlePrefix: '프론트엔드부터 백엔드, DB 설계까지 ',
    heroHighlight: '직접 구현하고 끝까지 운영하는',
    heroTitleSuffix: ' 풀스택 개발자입니다.',
    heroDescription: 'fullstack',
    contactDescription:
      '웹 프론트엔드, 백엔드 API 설계, 풀스택 개발 포지션 제안 등 편하게 연락해 주세요.',
    resumeTitle: '박근태 풀스택 개발자 이력서',
    resumeRoleSummary:
      '프론트엔드(React Next.js) 백엔드(Spring Boot 3 NestJS) DB 설계 및 서비스 배포 운영을 직접 수행하는 풀스택 개발자',
  },
};

function resolveRoleKey(): RoleKey | null {
  if (typeof window === 'undefined') return null;
  const lastSegment = window.location.pathname.split('/').filter(Boolean).pop()?.toLowerCase();
  if (lastSegment === 'm4p' || lastSegment === 'k7x') return lastSegment;

  const queryRole = new URLSearchParams(window.location.search).get('v')?.toLowerCase();
  if (queryRole === 'm4p' || queryRole === 'k7x') return queryRole;

  const hashRole = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (hashRole === 'm4p' || hashRole === 'k7x') return hashRole;

  return null;
}

function NotFoundPage() {
  useEffect(() => {
    document.title = '404 | 페이지를 찾을 수 없습니다';
  }, []);

  return (
    <div className="min-h-screen relative flex items-center justify-center px-4">
      <div className="fixed inset-0 pointer-events-none z-0 bg-grid-pattern bg-[size:48px_48px]" />
      <div className="fixed inset-0 pointer-events-none z-0 bg-hero-glow" />
      <div className="relative z-10 glass-card max-w-md w-full rounded-2xl p-8 text-center space-y-3 border border-white/10">
        <p className="font-mono text-sm font-bold text-accent-violet tracking-widest">404</p>
        <h1 className="text-xl sm:text-2xl font-bold text-text-heading">페이지를 찾을 수 없습니다</h1>
        <p className="text-sm text-text-body leading-relaxed break-keep">
          요청하신 주소가 올바르지 않거나 접근할 수 없는 페이지입니다.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const roleKey = resolveRoleKey();
  if (!roleKey) {
    return <NotFoundPage />;
  }

  return <PortfolioPage role={ROLE_PROFILES[roleKey]} />;
}

function PortfolioPage({ role }: { role: RoleProfile }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('');
  const [visibleLogs, setVisibleLogs] = useState<TerminalLog[]>([]);
  const [terminalTab, setTerminalTab] = useState<TerminalTab>('trace');
  const [dduktakPillar, setDduktakPillar] = useState(0);
  const [ideamoryPillar, setIdeamoryPillar] = useState(0);
  const [activeModal, setActiveModal] = useState<'contact' | 'resume' | null>(null);
  const [toast, setToast] = useState<{ visible: boolean; message: string }>({
    visible: false,
    message: '',
  });

  const terminalRef = useRef<HTMLDivElement>(null);
  const terminalTimersRef = useRef<number[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (message: string) => {
    setToast({ visible: true, message });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2800);
  };

  const runTerminalAnimation = () => {
    terminalTimersRef.current.forEach((id) => window.clearTimeout(id));
    terminalTimersRef.current = [];
    setVisibleLogs([]);

    TERMINAL_LOGS.forEach((log, idx) => {
      const timerId = window.setTimeout(() => {
        setVisibleLogs((prev) => [...prev, log]);
      }, idx * 480);
      terminalTimersRef.current.push(timerId);
    });
  };

  useEffect(() => {
    document.title = role.pageTitle;
  }, [role.pageTitle]);

  useEffect(() => {
    runTerminalAnimation();
    return () => {
      terminalTimersRef.current.forEach((id) => window.clearTimeout(id));
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [visibleLogs]);

  useEffect(() => {
    const updateScrollspy = () => {
      const sections = ['projects', 'workflow', 'about'];
      const scrollPos = window.scrollY + 180;
      let current = '';

      sections.forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollPos) {
          current = id;
        }
      });

      setActiveNav(current);
    };

    updateScrollspy();
    window.addEventListener('scroll', updateScrollspy, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollspy);
  }, []);

  useEffect(() => {
    if (!activeModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveModal(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal]);

  const copyEmail = async (email: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = email;
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      showToast(`이메일 주소(${email})가 클립보드에 복사되었습니다.`);
    } catch {
      showToast('복사에 실패했습니다. 직접 선택해 복사해 주세요.');
    }
  };

  const navLinkClass = (id: string) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      activeNav === id
        ? 'text-text-heading bg-white/[0.07]'
        : 'text-text-body hover:text-text-heading hover:bg-white/[0.04]'
    }`;

  return (
    <div className="min-h-screen relative">
      {/* Background Subtle Grid & Top Ambient Glow */}
      <div className="fixed inset-0 pointer-events-none z-0 bg-grid-pattern bg-[size:48px_48px]" />
      <div className="fixed inset-0 pointer-events-none z-0 bg-hero-glow" />

      {/* ===================================================================== */}
      {/* [SECTION 1] HEADER & NAVIGATION (GNB)                                 */}
      {/* ===================================================================== */}
      <header className="sticky top-0 z-50 w-full border-b border-white/[0.08] bg-bg-deep/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Left: Brand Logo */}
          <a href="#top" className="flex items-center gap-2.5 group focus:outline-none">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-mint opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-accent-mint" />
            </span>
            <span className="font-mono text-sm sm:text-base font-bold tracking-tight text-text-heading">
              박근태<span className="text-accent-violet">{role.brandSuffix}</span>
            </span>
            <span className="hidden xl:inline-block text-xs font-mono text-text-muted border-l border-white/10 pl-2.5">
              {role.label}
            </span>
          </a>

          {/* Right: Desktop Navigation with Scrollspy */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2">
            <a href="#projects" className={navLinkClass('projects')}>
              프로젝트
            </a>
            <a href="#workflow" className={navLinkClass('workflow')}>
              개발 방식
            </a>
            <a href="#about" className={navLinkClass('about')}>
              소개
            </a>
            <button
              type="button"
              onClick={() => setActiveModal('contact')}
              className="px-3 py-2 rounded-lg text-sm font-medium text-text-body hover:text-text-heading hover:bg-white/[0.04] transition-colors"
            >
              연락처
            </button>
            <div className="h-4 w-px bg-white/10 mx-1.5" />
            <button
              type="button"
              onClick={() => setActiveModal('resume')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-mono font-semibold text-text-heading bg-accent-indigo/15 border border-accent-indigo/60 hover:bg-accent-indigo/25 transition-all shadow-lg shadow-accent-indigo/15"
            >
              <svg className="w-3.5 h-3.5 text-accent-violet" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              이력서 (PDF)
            </button>
          </nav>

          {/* Mobile Menu Button */}
          <button
            type="button"
            aria-label="메뉴 열기"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2.5 rounded-lg text-text-body hover:text-text-heading hover:bg-white/[0.06] transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/[0.08] bg-bg-base/95 backdrop-blur-xl px-4 py-4 space-y-1.5">
            <a
              href="#projects"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-text-body hover:text-text-heading hover:bg-white/[0.05]"
            >
              프로젝트
            </a>
            <a
              href="#workflow"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-text-body hover:text-text-heading hover:bg-white/[0.05]"
            >
              개발 방식
            </a>
            <a
              href="#about"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-text-body hover:text-text-heading hover:bg-white/[0.05]"
            >
              소개
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setActiveModal('contact');
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-text-body hover:text-text-heading hover:bg-white/[0.05]"
            >
              연락처
            </button>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setActiveModal('resume');
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-mono font-semibold text-text-heading bg-accent-indigo/20 border border-accent-indigo/60"
              >
                이력서 (PDF) 10초 요약
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="top" className="relative z-10">
        {/* ===================================================================== */}
        {/* [SECTION 2] HERO SECTION                                              */}
        {/* ===================================================================== */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Identity Typography & CTAs */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-accent-violet/35 bg-accent-violet/10 backdrop-blur-md text-accent-violet text-xs sm:text-sm font-mono font-medium">
                <svg className="w-3.5 h-3.5 text-accent-mint shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m8 9 3 3-3 3m5 0h3M5 20h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2Z" />
                </svg>
                <span>{role.label}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl xl:text-[2.65rem] font-extrabold text-text-heading tracking-tight leading-[1.4] sm:leading-[1.38] break-keep">
                {role.heroTitlePrefix}
                <span className="bg-gradient-to-r from-accent-indigo via-accent-violet to-accent-mint bg-clip-text text-transparent">
                  {role.heroHighlight}
                </span>
                {role.heroTitleSuffix}
              </h1>

              {role.heroDescription === 'builder' ? (
                <p className="text-base sm:text-lg text-text-body leading-relaxed break-keep">
                  냉장고 속 식재료를 관리하는 <strong className="text-text-heading font-semibold">오늘의 뚝딱</strong>과, 떠오른 생각을 0.1초 만에 남기는{' '}
                  <strong className="text-text-heading font-semibold">Ideamory</strong>를 기획부터 배포까지 1인 빌더로 완성했습니다. 설명 대신 아래 시뮬레이터에서 바로 체험해 보실 수 있습니다.
                </p>
              ) : (
                <p className="text-base sm:text-lg text-text-body leading-relaxed break-keep">
                  React와 Next.js 기반의 웹앱 UI부터 Spring Boot 3, NestJS 백엔드, PostgreSQL과 AI 파이프라인 연동까지 서비스 전 계층을 직접 개발하고 배포했습니다. 아래 시뮬레이터에서{' '}
                  <strong className="text-text-heading font-semibold">오늘의 뚝딱</strong>과{' '}
                  <strong className="text-text-heading font-semibold">Ideamory</strong>의 실제 동작을 바로 확인해 보세요.
                </p>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <a
                  href="#projects"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm text-text-heading bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-110 transition-all shadow-lg shadow-indigo-600/25"
                >
                  <span>프로젝트 체험하기</span>
                  <span className="font-mono">↓</span>
                </a>
                <a
                  href="https://github.com/vivi372"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm text-text-heading border border-white/15 bg-white/[0.03] hover:bg-white/[0.07] hover:border-white/25 transition-all"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                    />
                  </svg>
                  <span>GitHub 바로가기</span>
                </a>
              </div>
            </div>

            {/* Right Column: Real-Time IDE / Terminal Telemetry Graphic */}
            <div className="lg:col-span-6">
              <div className="glass-card rounded-2xl overflow-hidden shadow-2xl shadow-black/60 border border-white/10">
                <div className="flex items-center justify-between px-4 py-3 bg-bg-base/90 border-b border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#FF5F56]" />
                    <span className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                    <span className="w-3 h-3 rounded-full bg-[#27C93F]" />
                    <span className="ml-2 font-mono text-xs text-text-muted">engine-telemetry.stream</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-accent-mint/10 border border-accent-mint/25 font-mono text-xs text-accent-mint">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent-mint animate-pulse" />
                      실시간 로그
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        runTerminalAnimation();
                        showToast('실시간 엔진 로그 애니메이션을 다시 재생합니다.');
                      }}
                      title="로그 다시 재생"
                      className="p-1.5 rounded-md text-text-muted hover:text-text-heading hover:bg-white/[0.06] transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1 px-3 py-1.5 bg-bg-deep/70 border-b border-white/[0.06] font-mono text-xs overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setTerminalTab('trace')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      terminalTab === 'trace'
                        ? 'bg-surface-card text-text-heading border border-white/[0.08]'
                        : 'text-text-muted hover:text-text-heading'
                    }`}
                  >
                    sentry-trace.log
                  </button>
                  <button
                    type="button"
                    onClick={() => setTerminalTab('sql')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      terminalTab === 'sql'
                        ? 'bg-surface-card text-text-heading border border-white/[0.08]'
                        : 'text-text-muted hover:text-text-heading'
                    }`}
                  >
                    drizzle-pgvector.sql
                  </button>
                </div>

                <div
                  ref={terminalRef}
                  className="p-4 sm:p-5 font-mono text-xs sm:text-[13px] leading-relaxed h-[320px] sm:h-[340px] overflow-y-auto space-y-2 bg-[#0D0D12]"
                >
                  {(terminalTab === 'trace' ? visibleLogs : DRIZZLE_SQL_LINES).map((log, index) => (
                    <div key={`${terminalTab}-${index}`} className={`${log.cls} break-all`}>
                      {log.text}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-bg-base/90 border-t border-white/[0.08] font-sans text-xs text-text-muted">
                  <div className="flex items-center gap-3">
                    <span className="text-accent-mint font-medium">● <span className="font-mono">X-Trace-Id</span> 추적 활성</span>
                    <span>
                      토큰 마스킹: <strong className="text-text-heading">적용됨</strong>
                    </span>
                  </div>
                  <div>
                    <span>
                      <span className="font-mono">Sentry MCP</span>: <strong className="text-accent-mint">연동됨</strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* [SECTION 3] OVERVIEW METRICS (4-COLUMN BENTO GRID)                    */}
        {/* ===================================================================== */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 sm:pb-28">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-accent-violet mb-2">
                주요 구현 기준
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-text-heading tracking-tight leading-[1.35]">
                4가지 엔지니어링 포인트
              </h2>
            </div>
            <p className="text-sm text-text-muted font-mono">
              실서비스 운영 및 테스트 검증 기반
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {/* Metric 1: Latency */}
            <div className="glass-card glass-card-hover rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-xs font-semibold tracking-wider text-accent-violet bg-accent-violet/10 px-2.5 py-1 rounded-md border border-accent-violet/20">
                    입력 반응
                  </span>
                  <svg className="w-5 h-5 text-accent-violet" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div className="font-mono text-3xl sm:text-4xl font-bold text-text-heading tracking-tight">
                  0.1초
                  <span className="block font-sans text-sm font-medium text-accent-mint mt-1.5">선할당 즉시 반영</span>
                </div>
                <h3 className="mt-4 text-sm font-bold text-text-heading leading-snug break-keep">
                  무가입 즉시 캡처 &amp; 낙관적 UI
                </h3>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-text-body break-keep">
                회원가입 없이 게스트 토큰과 UUIDv7을 선발급해, 메모를 입력하자마자 대기 없이 화면에 즉시 등록되도록 구현했습니다.
              </p>
            </div>

            {/* Metric 2: Memory Optimization */}
            <div className="glass-card glass-card-hover rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-xs font-semibold tracking-wider text-accent-indigo bg-accent-indigo/10 px-2.5 py-1 rounded-md border border-accent-indigo/20">
                    리소스 최적화
                  </span>
                  <svg className="w-5 h-5 text-accent-indigo" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                  </svg>
                </div>
                <div className="font-mono text-3xl sm:text-4xl font-bold text-text-heading tracking-tight">
                  512 MB
                  <span className="block font-sans text-sm font-medium text-text-body mt-1.5">저사양 서버 환경 대응</span>
                </div>
                <h3 className="mt-4 text-sm font-bold text-text-heading leading-snug break-keep">
                  브라우저 WebP 압축 &amp; 스토리지 직접 업로드
                </h3>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-text-body break-keep">
                이미지 업로드 시 백엔드 서버를 경유하지 않고 브라우저에서 WebP로 압축해 스토리지 버킷에 직접 업로드합니다. 덕분에 512MB RAM 환경에서도 메모리 부담을 줄여 안정적으로 운영했습니다.
              </p>
            </div>

            {/* Metric 3: Traceability */}
            <div className="glass-card glass-card-hover rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-xs font-semibold tracking-wider text-accent-mint bg-accent-mint/10 px-2.5 py-1 rounded-md border border-accent-mint/20">
                    분산 추적 &amp; 로깅
                  </span>
                  <svg className="w-5 h-5 text-accent-mint" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div className="font-mono text-2xl sm:text-3xl font-bold text-text-heading tracking-tight">
                  X-Trace-Id
                  <span className="block font-sans text-sm font-medium text-accent-mint mt-1.5">전 구간 로그 Sentry 연동</span>
                </div>
                <h3 className="mt-4 text-sm font-bold text-text-heading leading-snug break-keep">
                  프론트부터 DB까지 1:1 요청 추적 및 자동 마스킹
                </h3>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-text-body break-keep">
                프론트엔드에서 <code className="font-mono text-text-heading">X-Trace-Id</code>를 발급해 API 헤더로 전달하고, 백엔드 컨트롤러 서비스 레포지토리 DB 전 계층에 객체 함수명, 파라미터, 반환값, 쿼리까지 로깅했습니다. 토큰 등 민감 정보는 마스킹 처리하고 Sentry와 에이전트 MCP를 연결해 디버깅에 활용했습니다.
              </p>
            </div>

            {/* Metric 4: Verification */}
            <div className="glass-card glass-card-hover rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-xs font-semibold tracking-wider text-accent-mint bg-accent-mint/10 px-2.5 py-1 rounded-md border border-accent-mint/20">
                    검증 체계
                  </span>
                  <svg className="w-5 h-5 text-accent-mint" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div className="font-mono text-2xl sm:text-3xl font-bold text-text-heading tracking-tight">
                  20건 &amp; 128건
                  <span className="block font-sans text-sm font-semibold text-accent-mint mt-1.5">시나리오 단위 테스트 통과</span>
                </div>
                <h3 className="mt-4 text-sm font-bold text-text-heading leading-snug break-keep">
                  화면 녹화 + Trace + DB 상태 교차 검증
                </h3>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-text-body break-keep">
                주요 사용자 시나리오 20건과 단위 테스트 128건을 기준으로, 실제 화면 동작 서버 로그 DB 전후 데이터를 함께 대조하며 검증했습니다.
              </p>
            </div>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* [SECTION 4] FEATURED PROJECTS (2 MAJOR PRODUCTS SHOWCASE)             */}
        {/* ===================================================================== */}
        <section id="projects" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/[0.06]">
          <div className="mb-12">
            <p className="font-mono text-xs uppercase tracking-widest text-accent-violet mb-2">
              대표 출시 프로젝트
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-text-heading tracking-tight leading-[1.35]">
              대표 프로덕트 2선
            </h2>
            <p className="mt-3 text-text-body max-w-2xl break-keep">
              외부 링크로 이동하거나 별도 창을 열지 않고도, 이 화면에서 바로 실제 동작하는 시뮬레이터와 설계 포인트를 확인하실 수 있습니다.
            </p>
          </div>

          <div className="space-y-14">
            {/* =============================================================== */}
            {/* PROJECT A: 오늘의 뚝딱 (Dduktak)                                 */}
            {/* =============================================================== */}
            <article className="glass-card glass-card-hover rounded-3xl overflow-hidden border border-white/10">
              {/* Top Header */}
              <div className="p-6 sm:p-8 lg:p-10 border-b border-white/[0.08] bg-gradient-to-br from-accent-indigo/[0.08] via-transparent to-transparent">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  <div className="space-y-3 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-accent-indigo/20 text-accent-violet border border-accent-indigo/30">
                        프로젝트 1
                      </span>
                      <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/[0.05] text-text-body border border-white/[0.08]">
                        모바일 하이브리드 앱
                      </span>
                      <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/[0.05] text-text-body border border-white/[0.08]">
                        모노레포
                      </span>
                      <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/[0.05] text-text-body border border-white/[0.08]">
                        Spring Boot 3
                      </span>
                      <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/[0.05] text-text-body border border-white/[0.08]">
                        Gemini Vision
                      </span>
                      <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/[0.05] text-text-body border border-white/[0.08]">
                        Supabase
                      </span>
                      <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-accent-mint/10 text-accent-mint border border-accent-mint/25">
                        선입선출 재고 관리
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-mono text-accent-violet font-medium">
                      1인 가구를 위한 냉장고 관리 및 스마트 맞춤 요리 솔루션
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-extrabold text-text-heading tracking-tight leading-snug">
                      오늘의 뚝딱 <span className="font-mono text-lg sm:text-xl font-medium text-text-muted">(Dduktak)</span>
                    </h3>
                    <p className="text-base sm:text-lg text-text-heading/95 font-medium leading-relaxed break-keep">
                      &quot;냉장고에 뭐가 남았지?&quot; — 잔반 최소화, 식비 절감, 선입선출 기반 스마트 레시피 매칭 플랫폼
                    </p>
                  </div>

                  {/* Links */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <a
                      href="https://dduktak-one.vercel.app"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-text-heading bg-indigo-600 hover:bg-indigo-500 transition-colors"
                    >
                      <span>웹 서비스 보기</span>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                    <a
                      href="https://dduktak-one.vercel.app/download"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-accent-mint border border-accent-mint/35 bg-accent-mint/10 hover:bg-accent-mint/20 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v12m0 0-4-4m4 4 4-4M4 20h16" />
                      </svg>
                      <span>Android APK</span>
                    </a>
                    <a
                      href="https://github.com/vivi372/dduktak"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-text-heading border border-white/15 bg-white/[0.03] hover:bg-white/[0.08] transition-colors"
                    >
                      <span>GitHub 코드 보기 -&gt;</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Split Body: Left Inline Live Simulator + Right 3-Tab Technical Deep-Dive */}
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Left: Inline Dduktak Live Simulator (1-Depth, No Modal) */}
                <div
                  id="dduktak-sim"
                  className="lg:col-span-6 p-4 sm:p-6 lg:p-8 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-bg-deep/60 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3 px-1">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-accent-mint">
                        <span className="w-2 h-2 rounded-full bg-accent-mint animate-pulse" />
                        라이브 시뮬레이터 2단계 매칭 &amp; 선입선출 차감
                      </span>
                      <span className="font-mono text-xs text-text-muted">직접 눌러보기</span>
                    </div>

                    <div className="flex justify-center">
                      <DduktakLiveSimulator />
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between font-mono text-xs text-text-muted">
                    <span>WebP 직접 업로드 512MB RAM</span>
                    <span className="text-accent-mint">선입선출 차감 낙관적 락</span>
                  </div>
                </div>

                {/* Right: 3-Tab Technical Showcase */}
                <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="font-mono text-xs text-text-muted tracking-wider">
                      핵심 설계 포인트 (항목을 눌러 확인)
                    </div>

                    <div className="space-y-3" role="tablist" aria-label="오늘의 뚝딱 3대 기술 축">
                      {DDUKTAK_PILLARS.map((pillar, idx) => {
                        const isActive = dduktakPillar === idx;
                        return (
                          <div
                            key={pillar.code}
                            className={`rounded-2xl border transition-all ${
                              isActive
                                ? 'border-accent-violet/50 bg-accent-violet/[0.07]'
                                : 'border-white/[0.08] bg-bg-deep/50 hover:border-white/20'
                            }`}
                          >
                            <button
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              onClick={() => setDduktakPillar(idx)}
                              className="w-full text-left p-4 sm:p-5 flex items-start justify-between gap-3"
                            >
                              <div>
                                <span
                                  className={`font-mono text-xs font-semibold ${
                                    isActive ? 'text-accent-violet' : 'text-text-muted'
                                  }`}
                                >
                                  {pillar.code}
                                </span>
                                <h4 className="text-base font-bold text-text-heading mt-0.5 leading-snug">{pillar.title}</h4>
                              </div>
                              <span
                                className={`font-mono text-xs mt-1 shrink-0 ${
                                  isActive ? 'text-accent-violet' : 'text-text-muted'
                                }`}
                              >
                                {isActive ? '선택됨' : '+'}
                              </span>
                            </button>
                            {isActive && (
                              <div className="px-4 sm:px-5 pb-4 sm:pb-5 text-sm text-text-body leading-relaxed break-keep">
                                {pillar.description}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-text-muted">
                    <span>Capacitor 안드로이드 뒤로가기 제어</span>
                    <span className="text-accent-mint">JVM: -XX:+UseSerialGC</span>
                  </div>
                </div>
              </div>
            </article>

            {/* =============================================================== */}
            {/* PROJECT B: Ideamory (아이디모리)                                 */}
            {/* =============================================================== */}
            <article className="glass-card glass-card-hover rounded-3xl overflow-hidden border border-white/10">
              {/* Top Header */}
              <div className="p-6 sm:p-8 lg:p-10 border-b border-white/[0.08] bg-gradient-to-br from-accent-mint/[0.07] via-transparent to-transparent">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  <div className="space-y-3 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-accent-mint/15 text-accent-mint border border-accent-mint/30">
                        프로젝트 2
                      </span>
                      <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/[0.05] text-text-body border border-white/[0.08]">
                        모바일 퍼스트
                      </span>
                      <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/[0.05] text-text-body border border-white/[0.08]">
                        Turborepo
                      </span>
                      <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/[0.05] text-text-body border border-white/[0.08]">
                        NestJS
                      </span>
                      <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/[0.05] text-text-body border border-white/[0.08]">
                        Drizzle ORM
                      </span>
                      <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/[0.05] text-text-body border border-white/[0.08]">
                        pgvector
                      </span>
                      <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-accent-violet/15 text-accent-violet border border-accent-violet/30">
                        하이브리드 RAG
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-mono text-accent-mint font-medium">
                      모바일 퍼스트 AI 지식 서재
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-extrabold text-text-heading tracking-tight leading-snug">
                      Ideamory <span className="font-mono text-lg sm:text-xl font-medium text-text-muted">(아이디모리)</span>
                    </h3>
                    <p className="text-base sm:text-lg text-text-heading/95 font-medium leading-relaxed break-keep">
                      &quot;생각이 떠올랐을 때, 정리하지 말고 0.1초 만에 담아두세요.&quot; 폴더 태그 정리의 강박을 없애고, Gemini 768차원 임베딩 하이브리드 RAG 제텔카스텐 지식망이 메모를 자동으로 분류 연결 브리핑해 주는 모바일 퍼스트 AI 지식 서재입니다.
                    </p>
                  </div>

                  {/* Links */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <a
                      href="https://ideamory.vercel.app"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-bg-deep bg-accent-mint hover:brightness-110 transition-all"
                    >
                      <span>웹 서비스 보기</span>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                    <a
                      href="https://ideamory.vercel.app/download"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-accent-mint border border-accent-mint/35 bg-accent-mint/10 hover:bg-accent-mint/20 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v12m0 0-4-4m4 4 4-4M4 20h16" />
                      </svg>
                      <span>Android APK</span>
                    </a>
                    <a
                      href="https://github.com/vivi372/ideamory"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-text-heading border border-white/15 bg-white/[0.03] hover:bg-white/[0.08] transition-colors"
                    >
                      <span>GitHub 코드 보기 -&gt;</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Split Body: Left Inline Live Simulator + Right 3-Tab Technical Deep-Dive */}
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Left: Inline Ideamory Live Simulator (1-Depth, No Modal) */}
                <div
                  id="ideamory-sim"
                  className="lg:col-span-6 p-4 sm:p-6 lg:p-8 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-bg-deep/60 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3 px-1">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-accent-mint">
                        <span className="w-2 h-2 rounded-full bg-accent-mint animate-pulse" />
                        라이브 시뮬레이터 0.1초 캡처 &amp; RAG 브리핑
                      </span>
                      <span className="font-mono text-xs text-text-muted">게스트 토큰 + UUIDv7</span>
                    </div>

                    <div className="flex justify-center">
                      <IdeamoryLiveSimulator />
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between font-mono text-xs text-text-muted">
                    <span>JWKS 로컬 검증: 0ms</span>
                    <span className="text-accent-mint">벡터 유사도 검색 768차원</span>
                  </div>
                </div>

                {/* Right: 3-Tab Technical Showcase */}
                <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="font-mono text-xs text-text-muted tracking-wider">
                      핵심 설계 포인트 (항목을 눌러 확인)
                    </div>

                    <div className="space-y-3" role="tablist" aria-label="Ideamory 핵심 설계 포인트">
                      {IDEAMORY_PILLARS.map((pillar, idx) => {
                        const isActive = ideamoryPillar === idx;
                        return (
                          <div
                            key={pillar.code}
                            className={`rounded-2xl border transition-all ${
                              isActive
                                ? 'border-accent-mint/50 bg-accent-mint/[0.07]'
                                : 'border-white/[0.08] bg-bg-deep/50 hover:border-white/20'
                            }`}
                          >
                            <button
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              onClick={() => setIdeamoryPillar(idx)}
                              className="w-full text-left p-4 sm:p-5 flex items-start justify-between gap-3"
                            >
                              <div>
                                <span
                                  className={`font-mono text-xs font-semibold ${
                                    isActive ? 'text-accent-mint' : 'text-text-muted'
                                  }`}
                                >
                                  {pillar.code}
                                </span>
                                <h4 className="text-base font-bold text-text-heading mt-0.5 leading-snug">{pillar.title}</h4>
                              </div>
                              <span
                                className={`font-mono text-xs mt-1 shrink-0 ${
                                  isActive ? 'text-accent-mint' : 'text-text-muted'
                                }`}
                              >
                                {isActive ? '선택됨' : '+'}
                              </span>
                            </button>
                            {isActive && (
                              <div className="px-4 sm:px-5 pb-4 sm:pb-5 text-sm text-text-body leading-relaxed break-keep">
                                {pillar.description}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-text-muted">
                    <span>Drizzle ORM 네이티브 pgvector (&lt;=&gt;)</span>
                    <span className="text-accent-mint">SSRF IP/DNS 차단 적용</span>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* [SECTION 5] AI GOVERNANCE & ENGINEERING                               */}
        {/* ===================================================================== */}
        <section id="workflow" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/[0.06]">
          <div id="about" className="scroll-mt-24 max-w-4xl mb-12">
            <p className="font-mono text-xs uppercase tracking-widest text-accent-mint mb-2">
              개발 방식과 원칙
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-text-heading tracking-tight leading-[1.4] sm:leading-[1.38] break-keep">
              &quot;코드는 AI가 짤 수 있어도, 에이전트가 움직일 궤도와 디버깅 환경은 엔지니어가 설계해야 한다고 생각합니다.&quot;
            </h2>
            <p className="mt-4 text-base sm:text-lg text-text-body leading-relaxed break-keep">
              기획 기반의 계층 분리 예외 처리 규칙으로 에이전트 출력을 제한하고, 전 구간 X-TRACE-ID와 Sentry MCP로 디버깅 루프까지 연결했습니다.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
            <div className="rounded-3xl p-6 sm:p-8 bg-bg-base/80 border border-rose-500/20">
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs font-semibold px-3 py-1 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/25">
                  AI 기본 제안에 맡겼을 때
                </span>
                <span className="font-mono text-xs text-rose-400/80">기술 부채 누적</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-text-heading mb-4 leading-snug">
                에이전트 기본 제안에 의존할 때 발생하는 한계
              </h3>
              <ul className="space-y-3 text-sm text-text-body">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-rose-400 mt-0.5">✕</span>
                  <span className="break-keep">
                    컨텍스트가 길어질수록 이전 설계 규칙을 잊고 기존 코드를 덮어쓰는{' '}
                    <strong className="text-text-heading">설계 이탈 및 회귀 버그</strong>
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-rose-400 mt-0.5">✕</span>
                  <span className="break-keep">
                    무거운 ORM 외부 인증 왕복 UUIDv4 남용으로 인한{' '}
                    <strong className="text-text-heading">인덱스 파편화 및 응답 지연</strong>
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-rose-400 mt-0.5">✕</span>
                  <span className="break-keep">
                    UI 컴포넌트 내부에 DB/비즈니스 로직이 뒤섞이는{' '}
                    <strong className="text-text-heading">계층 혼재</strong>
                  </span>
                </li>
              </ul>
            </div>

            <div className="glass-card rounded-3xl p-6 sm:p-8 border border-accent-mint/30 bg-gradient-to-br from-accent-mint/[0.06] via-transparent to-accent-indigo/[0.05]">
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs font-semibold px-3 py-1 rounded-full bg-accent-mint/15 text-accent-mint border border-accent-mint/30">
                  기준을 세우고 AI를 활용했을 때
                </span>
                <span className="font-mono text-xs text-accent-mint">설계 통제</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-text-heading mb-4 leading-snug">
                직접 세운 기준 위에서 AI를 실행 도구로 활용
              </h3>
              <ul className="space-y-3 text-sm text-text-body">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-accent-mint mt-0.5">✓</span>
                  <span className="break-keep">
                    <strong className="text-text-heading">제미나이 노트북(Gemini Notebook) + MCP 연동</strong>으로 여러 AI와 코딩 에이전트가 동일한 명세를 바라보도록 동기화
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-accent-mint mt-0.5">✓</span>
                  <span className="break-keep">
                    <strong className="text-text-heading">Drizzle ORM jose 로컬 검증 UUIDv7</strong> 등 성능과 비용에 맞는 기술 직접 선택
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-accent-mint mt-0.5">✓</span>
                  <span className="break-keep">
                    <strong className="text-text-heading">규칙과 아키텍처 컨벤션 기반의 명확한 계층 분리</strong>로 유지보수에 필요한 컨텍스트와 토큰 소모 절감
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mb-6 flex items-center gap-2.5">
            <span className="text-lg">🛡️</span>
            <h3 className="text-xl sm:text-2xl font-bold text-text-heading leading-snug">4가지 엔지니어링 원칙</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-card glass-card-hover rounded-2xl p-6 sm:p-7 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-accent-violet bg-accent-violet/10 px-2.5 py-1 rounded-md border border-accent-violet/25">
                  원칙 01
                </span>
                <span className="font-mono text-xs text-accent-mint">전 구간 추적</span>
              </div>
              <h4 className="text-lg font-bold text-text-heading leading-snug break-keep">
                전 계층 로그 &amp; <code className="font-mono text-accent-violet">X-Trace-Id</code> 기반 디버깅
              </h4>
              <p className="text-sm text-text-body leading-relaxed break-keep">
                프론트엔드에서 발급한 <code className="font-mono text-text-heading">X-Trace-Id</code>를 기준으로 컨트롤러 서비스 레포지토리 DB까지 객체 함수명, 파라미터, 반환값, 쿼리를 남기고 민감 토큰은 마스킹합니다. 이 로그를 Sentry와 연동하고 Sentry MCP를 에이전트에 연결해 에러뿐만 아니라 비정상적인 출력에도 원인을 추적합니다.
              </p>
            </div>

            <div className="glass-card glass-card-hover rounded-2xl p-6 sm:p-7 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-accent-indigo bg-accent-indigo/10 px-2.5 py-1 rounded-md border border-accent-indigo/25">
                  원칙 02
                </span>
                <span className="font-mono text-xs text-accent-mint">불필요한 구조 배제</span>
              </div>
              <h4 className="text-lg font-bold text-text-heading leading-snug break-keep">
                관성적인 보일러플레이트 거부 &amp; 기술 직접 선택
              </h4>
              <p className="text-sm text-text-body leading-relaxed break-keep">
                AI가 습관적으로 추천하는 무거운 구조를 그대로 쓰지 않고 서비스 특성에 맞는 기술을 직접 골랐습니다:
              </p>
              <ul className="space-y-2 text-sm text-text-body pt-1">
                <li className="flex items-start gap-2">
                  <span className="text-accent-mint font-mono">•</span>
                  <span className="break-keep">
                    Prisma 대신 복잡한 <code className="font-mono text-text-heading">pgvector</code> 코사인 연산자(
                    <code className="font-mono text-accent-violet">&lt;=&gt;</code>)와 네이티브 SQL 제어가 쉬운{' '}
                    <strong className="text-text-heading">Drizzle ORM</strong>을 채택했습니다.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-mint font-mono">•</span>
                  <span className="break-keep">
                    매 요청마다 인증 서버를 왕복하는 기본 SDK 대신,{' '}
                    <strong className="text-text-heading">jose 인메모리 JWKS 로컬 서명 검증</strong>을 직접 구현했습니다.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-mint font-mono">•</span>
                  <span className="break-keep">
                    도메인 특성에 맞춰 복잡한 비즈니스 로직과 트랜잭션 처리가 필요한 백엔드에는{' '}
                    <strong className="text-text-heading">Spring Boot</strong>를, API와 DB AI 파이프라인 연결에 집중하는 환경에는{' '}
                    <strong className="text-text-heading">NestJS</strong>를 직접 선택했습니다.
                  </span>
                </li>
              </ul>
            </div>

            <div className="glass-card glass-card-hover rounded-2xl p-6 sm:p-7 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-accent-mint bg-accent-mint/10 px-2.5 py-1 rounded-md border border-accent-mint/25">
                  원칙 03
                </span>
                <span className="font-mono text-xs text-accent-mint">계층 분리</span>
              </div>
              <h4 className="text-lg font-bold text-text-heading leading-snug break-keep">
                계층 역할 분리 &amp; 코드 컨벤션 유지
              </h4>
              <div className="p-2.5 rounded-xl bg-bg-deep border border-white/[0.08] font-mono text-xs text-text-heading text-center">
                컨트롤러 (검증/라우팅) ➔ 서비스 (비즈니스/트랜잭션) ➔ 레포지토리 (DB 입출력)
              </div>
              <p className="text-sm text-text-body leading-relaxed break-keep">
                계층 간 침범을 막고 REST API로 책임을 명확히 나눕니다. 중복 함수와 불필요한 추상화를 정리해 코드가 복잡해지는 것을 방지하고, 에이전트가 읽고 수정할 때 드는 토큰 소모도 함께 줄였습니다.
              </p>
            </div>

            <div className="glass-card glass-card-hover rounded-2xl p-6 sm:p-7 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-accent-violet bg-accent-violet/10 px-2.5 py-1 rounded-md border border-accent-violet/25">
                  원칙 04
                </span>
                <span className="font-mono text-xs text-accent-mint">MCP + 실브라우저 검증</span>
              </div>
              <h4 className="text-lg font-bold text-text-heading leading-snug break-keep">
                플랜 기반 단계별 명세 질의 &amp; 3단계 작업 흐름
              </h4>
              <p className="text-sm text-text-body leading-relaxed break-keep">
                기획 설계 단계에서 작업 단위별 플랜을 작성하고 <code className="font-mono text-text-heading">Gemini Notebook</code>에 코드 구현 금지 등 아키텍트 수칙을 저장합니다. 에이전트가 플랜 항목별(예: 4-2 개발 단계)로 질의해 필요한 명세만 받아 3단계로 진행합니다.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-mono text-xs">
                <div className="p-2.5 rounded-xl bg-bg-deep border border-white/[0.08]">
                  <div className="text-accent-indigo font-bold">1. 개발 단계</div>
                  <div className="text-text-body font-sans text-[13px] mt-1">브랜치 경로 DTO DDL 가드레일 기반 구현</div>
                </div>
                <div className="p-2.5 rounded-xl bg-bg-deep border border-white/[0.08]">
                  <div className="text-accent-violet font-bold">2. 검증 QA 단계</div>
                  <div className="text-text-body font-sans text-[13px] mt-1">실브라우저 에이전트 직접 테스트 및 빌드 검증</div>
                </div>
                <div className="p-2.5 rounded-xl bg-bg-deep border border-accent-mint/25">
                  <div className="text-accent-mint font-bold">3. 상태 관리 PR</div>
                  <div className="text-text-body font-sans text-[13px] mt-1">develop 머지 후 main PR 및 플랜 갱신</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* [SECTION 6] TECH STACK & CAPABILITIES                                 */}
        {/* ===================================================================== */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-white/[0.06]">
          <div className="mb-10">
            <p className="font-mono text-xs uppercase tracking-widest text-accent-violet mb-2">
              사용 기술
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-text-heading tracking-tight leading-[1.35]">
              프로젝트에 사용한 기술 스택
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="glass-card glass-card-hover rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-accent-violet" />
                  <h3 className="text-base font-bold text-text-heading">프론트엔드 &amp; 모바일</h3>
                </div>
                <span className="font-mono text-xs text-text-muted">즉시 반응 UI &amp; 하이브리드 앱</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/react/61DAFB" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  React
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/nextdotjs/FFFFFF" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Next.js
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/typescript/3178C6" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  TypeScript
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/vite/646CFF" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Vite
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/tailwindcss/06B6D4" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Tailwind CSS
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/openjdk/FFFFFF" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  JSP
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-violet/15 border border-accent-violet/30 font-mono text-xs text-accent-violet">
                  <img src="https://cdn.simpleicons.org/capacitor/53B9FF" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Capacitor
                </span>
              </div>
            </div>

            <div className="glass-card glass-card-hover rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-accent-indigo" />
                  <h3 className="text-base font-bold text-text-heading">백엔드 &amp; 아키텍처</h3>
                </div>
                <span className="font-mono text-xs text-text-muted">계층 분리 &amp; 저사양 튜닝</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-indigo/15 border border-accent-indigo/30 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/springboot/6DB33F" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Spring Boot 3
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-indigo/15 border border-accent-indigo/30 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/nestjs/E0234E" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  NestJS
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <svg className="w-3.5 h-3.5 text-rose-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <ellipse cx="12" cy="5" rx="9" ry="3" />
                    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
                    <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3" />
                  </svg>
                  MyBatis
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/drizzle/C5F74F" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Drizzle ORM
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/nodedotjs/5FA04E" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Node.js
                </span>
              </div>
            </div>

            <div className="glass-card glass-card-hover rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-accent-mint" />
                  <h3 className="text-base font-bold text-text-heading">데이터 &amp; AI</h3>
                </div>
                <span className="font-mono text-xs text-text-muted">하이브리드 RAG &amp; 멀티모달</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/postgresql/4169E1" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  PostgreSQL
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/oracle/oracle-original.svg" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Oracle DB
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/supabase/3FCF8E" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Supabase
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-mint/15 border border-accent-mint/30 font-mono text-xs text-accent-mint">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="6" cy="6" r="2.5" />
                    <circle cx="18" cy="6" r="2.5" />
                    <circle cx="12" cy="18" r="2.5" />
                    <path d="M8.2 7.5 10.7 15.8M15.8 7.5 13.3 15.8M8.5 6h7" />
                  </svg>
                  pgvector
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-mint/15 border border-accent-mint/30 font-mono text-xs text-accent-mint">
                  <img src="https://cdn.simpleicons.org/googlegemini/8E75B2" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Gemini Vision / Embedding API
                </span>
              </div>
            </div>

            <div className="glass-card glass-card-hover rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                  <h3 className="text-base font-bold text-text-heading">관측성 &amp; 배포</h3>
                </div>
                <span className="font-mono text-xs text-text-muted">전 구간 로깅 &amp; 자동 배포</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/docker/2496ED" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Docker
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-mint/15 border border-accent-mint/30 font-mono text-xs text-accent-mint">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 12h4l3-7 4 14 3-7h4" />
                  </svg>
                  AOP &amp; MDC 로그
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/sentry/FFFFFF" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Sentry
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/vercel/FFFFFF" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Vercel
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <svg className="w-3.5 h-3.5 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2 3 7v10l9 5 9-5V7l-9-5Z" />
                    <path d="M12 22V12M21 7l-9 5-9-5" />
                  </svg>
                  Northflank
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 font-mono text-xs text-text-heading">
                  <img src="https://cdn.simpleicons.org/render/46E3B7" alt="" className="w-3.5 h-3.5" loading="lazy" />
                  Render
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ===================================================================== */}
      {/* [SECTION 7] FOOTER & CONTACT                                          */}
      {/* ===================================================================== */}
      <footer className="relative z-10 bg-bg-base/60">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-accent-violet/50 to-transparent" />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-accent-mint mb-3">
            감사합니다
          </p>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-text-heading tracking-tight break-keep leading-[1.45]">
            &quot;포트폴리오를 끝까지 봐주셔서 감사합니다. 궁금한 점은 편하게 연락 주세요.&quot;
          </h2>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => copyEmail('ym970825@naver.com')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-text-heading font-mono text-sm font-semibold hover:brightness-110 transition-all shadow-lg shadow-indigo-600/25"
            >
              <span>이메일</span>
              <span className="text-xs opacity-80">(ym970825@naver.com)</span>
            </button>

            <a
              href="https://github.com/vivi372"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] text-text-heading font-mono text-sm font-semibold transition-colors"
            >
              <span>GitHub</span>
              <span>↗</span>
            </a>

            <button
              type="button"
              onClick={() => setActiveModal('resume')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-accent-indigo/50 bg-accent-indigo/10 hover:bg-accent-indigo/20 text-text-heading font-mono text-sm font-semibold transition-colors"
            >
              <span>이력서 (PDF)</span>
            </button>
          </div>

          <p className="mt-12 text-xs font-mono text-text-muted">
            © 2026 박근태{role.brandSuffix} {role.label}
          </p>
        </div>
      </footer>

      {/* ===================================================================== */}
      {/* MODAL 1: CONTACT MODAL                                                */}
      {/* ===================================================================== */}
      {activeModal === 'contact' && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-card w-full max-w-md rounded-2xl p-6 sm:p-7 border border-white/15 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-text-heading">연락처 협업 및 채용 문의</h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-heading hover:bg-white/[0.06]"
              >
                ✕
              </button>
            </div>
            <p className="text-sm text-text-body mb-5">
              {role.contactDescription}
            </p>
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => copyEmail('ym970825@naver.com')}
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-bg-deep border border-white/10 hover:border-accent-violet/50 transition-colors"
              >
                <div className="text-left">
                  <div className="text-xs font-mono text-text-muted">이메일 (클릭하여 복사)</div>
                  <div className="text-sm font-mono font-semibold text-text-heading">
                    ym970825@naver.com
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-accent-indigo/20 text-accent-violet font-mono text-xs">
                  복사
                </span>
              </button>
              <a
                href="https://github.com/vivi372"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-bg-deep border border-white/10 hover:border-white/25 transition-colors"
              >
                <div>
                  <div className="text-xs font-mono text-text-muted">GitHub</div>
                  <div className="text-sm font-mono font-semibold text-text-heading">github.com/vivi372</div>
                </div>
                <span className="text-text-muted text-sm">↗</span>
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-bg-deep border border-white/10 hover:border-white/25 transition-colors"
              >
                <div>
                  <div className="text-xs font-mono text-text-muted">LinkedIn</div>
                  <div className="text-sm font-mono font-semibold text-text-heading">linkedin.com/in/vivi372</div>
                </div>
                <span className="text-text-muted text-sm">↗</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: 10-SECOND SUMMARY RESUME MODAL                               */}
      {/* ===================================================================== */}
      {activeModal === 'resume' && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-card w-full max-w-lg rounded-2xl p-6 sm:p-7 border border-white/15 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="font-mono text-xs text-accent-mint uppercase">
                  10초 핵심 요약
                </span>
                <h3 className="text-lg font-bold text-text-heading">{role.resumeTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-heading hover:bg-white/[0.06]"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-text-body bg-bg-deep p-4 rounded-xl border border-white/[0.08]">
              <p>
                <strong className="text-text-heading">주요 역할:</strong> {role.resumeRoleSummary}
              </p>
              <p>
                <strong className="text-text-heading">대표 출시작:</strong> 오늘의 뚝딱 (Spring Boot 3 + Gemini Vision), Ideamory (NestJS + pgvector 하이브리드 RAG)
              </p>
              <p>
                <strong className="text-text-heading">핵심 구현:</strong> 0.1초 즉시 캡처 UX, 브라우저 WebP 압축 직접 업로드(512MB RAM 대응), X-Trace-Id 전 계층 로깅 마스킹, 시나리오 20건 &amp; 단위 128건 테스트 통과
              </p>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-text-heading text-sm font-semibold hover:brightness-110"
              >
                PDF로 인쇄 / 저장
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  showToast('Notion 요약 이력서 링크가 준비되었습니다.');
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] text-text-heading text-sm font-semibold hover:bg-white/[0.08]"
              >
                Notion 이력서 보기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TOAST NOTIFICATION CONTAINER                                          */}
      {/* ===================================================================== */}
      <div
        className={`fixed bottom-6 right-6 z-50 pointer-events-none transition-all duration-300 ${
          toast.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
        }`}
      >
        <div className="glass-card px-4 py-3 rounded-xl border border-accent-mint/40 bg-bg-base/95 shadow-2xl flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-accent-mint" />
          <span className="text-xs sm:text-sm font-medium text-text-heading">{toast.message}</span>
        </div>
      </div>
    </div>
  );
}
