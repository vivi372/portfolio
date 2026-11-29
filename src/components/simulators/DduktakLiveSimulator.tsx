import React, { useState, useMemo } from 'react';

/**
 * 오늘의 뚝딱 (Dduktak) - 포트폴리오용 라이브 인터랙션 시뮬레이터 (현행 UI/UX 100% 동기화 버전)
 *
 * [포함된 현행 핵심 화면 및 기능]
 * 1. 공통 레이아웃: Header (로고 + 테마 토글 + 초기화) & BottomNav (홈/내 냉장고/+FAB/레시피/마이)
 * 2. 내 냉장고 (InventoryPage): 보관장소 필터 + 2-Tier 아코디언 카드 (인스턴스별 소비기한 임박순 정렬)
 * 3. 레시피 피드 & 상세 (RecipeCard + IngredientBadgeList): 100% 뚝딱 매칭 배지 + 4색 신호등 재료 배지
 * 4. 2-Step 요리 완료 모달 (CookConfirmationModal):
 *    - STEP 1: [재료 자동으로 차감하고 요리하기(추천)] vs [차감 없이 기록만 하기]
 *    - STEP 2: 인분 조절 스텝퍼, 연필(✏️) 수량 직접 편집, 양념류 차감 제외 점선 카드, 선입선출(FIFO) 차감 확정
 *
 * [포트폴리오 CSS 격리]
 * - 모든 CSS는 `.ddt-sim-root` 네임스페이스 내부로 완전히 격리되어 호스트 사이트 CSS와 충돌하지 않습니다.
 * - 외부 UI 라이브러리(Tailwind, Lucide 등) 의존성 없이 순수 React만으로 즉시 실행됩니다.
 */

// ==========================================
// 1. 타입 정의
// ==========================================

type TabType = 'HOME' | 'INVENTORY' | 'RECIPES' | 'MYPAGE';
type StorageType = 'ALL' | 'REFRIGERATED' | 'FROZEN' | 'ROOM_TEMP';

interface InventoryItem {
  ingredientId: number;
  masterIngredientId: number;
  name: string;
  categoryName: string;
  storageType: 'REFRIGERATED' | 'FROZEN' | 'ROOM_TEMP';
  quantity: number;
  unit: string;
  expireDate: string;
  dDay: number;
  isSeasoning: boolean;
}

interface RecipeIngredient {
  masterIngredientId: number;
  name: string;
  quantity: number;
  unit: string;
  typeCode: 'MAIN' | 'SUB';
  isSeasoning: boolean;
}

interface MockRecipe {
  recipeId: number;
  title: string;
  description: string;
  categoryName: string;
  cookingTime: number;
  difficulty: string;
  servings: number;
  likeCount: number;
  cookedCount: number;
  authorNickname: string;
  thumbnailUrl: string;
  ingredients: RecipeIngredient[];
}

interface DeductionPlanItem {
  masterIngredientId: number;
  name: string;
  unit: string;
  isSeasoning: boolean;
  currentStock: number;
  toDeductQuantity: number;
  remainingStock: number;
  isPartial: boolean;
}

// ==========================================
// 2. 현행과 동일한 초기 목업 데이터
// ==========================================

const STORAGE_LABEL: Record<'REFRIGERATED' | 'FROZEN' | 'ROOM_TEMP', string> = {
  REFRIGERATED: '냉장',
  FROZEN: '냉동',
  ROOM_TEMP: '실온',
};

const INITIAL_INVENTORY: InventoryItem[] = [
  {
    ingredientId: 101,
    masterIngredientId: 2,
    name: '계란',
    categoryName: '정육/계란',
    storageType: 'REFRIGERATED',
    quantity: 2,
    unit: '개',
    expireDate: '2026-11-28',
    dDay: 1,
    isSeasoning: false,
  },
  {
    ingredientId: 102,
    masterIngredientId: 2,
    name: '계란',
    categoryName: '정육/계란',
    storageType: 'REFRIGERATED',
    quantity: 4,
    unit: '개',
    expireDate: '2026-12-11',
    dDay: 14,
    isSeasoning: false,
  },
  {
    ingredientId: 103,
    masterIngredientId: 3,
    name: '대파',
    categoryName: '채소/과일',
    storageType: 'REFRIGERATED',
    quantity: 1,
    unit: '단',
    expireDate: '2026-11-30',
    dDay: 3,
    isSeasoning: false,
  },
  {
    ingredientId: 104,
    masterIngredientId: 10,
    name: '버터',
    categoryName: '유제품',
    storageType: 'REFRIGERATED',
    quantity: 1,
    unit: '개',
    expireDate: '2026-12-20',
    dDay: 23,
    isSeasoning: false,
  },
  {
    ingredientId: 105,
    masterIngredientId: 50,
    name: '식용유',
    categoryName: '양념/소스',
    storageType: 'ROOM_TEMP',
    quantity: 2,
    unit: '통',
    expireDate: '2027-06-01',
    dDay: 186,
    isSeasoning: true,
  },
  {
    ingredientId: 106,
    masterIngredientId: 51,
    name: '진간장',
    categoryName: '양념/소스',
    storageType: 'ROOM_TEMP',
    quantity: 1,
    unit: '통',
    expireDate: '2027-04-15',
    dDay: 139,
    isSeasoning: true,
  },
];

const INITIAL_RECIPES: MockRecipe[] = [
  {
    recipeId: 2,
    title: '파기름 계란볶음밥',
    description: '파기름 + 간장 한 스푼으로 중화풍 감칠맛을 살린 볶음밥',
    categoryName: '한그릇/밥',
    cookingTime: 10,
    difficulty: '쉬움',
    servings: 1,
    likeCount: 24,
    cookedCount: 12,
    authorNickname: '자취셰프#1024',
    thumbnailUrl: 'https://hefryhbaoovrhgzevfad.supabase.co/storage/v1/object/public/recipes/thumbnails/recipe_2.png',
    ingredients: [
      { masterIngredientId: 2, name: '계란', quantity: 2, unit: '개', typeCode: 'MAIN', isSeasoning: false },
      { masterIngredientId: 3, name: '대파', quantity: 0.5, unit: '단', typeCode: 'MAIN', isSeasoning: false },
      { masterIngredientId: 50, name: '식용유', quantity: 1, unit: '스푼', typeCode: 'SUB', isSeasoning: true },
      { masterIngredientId: 51, name: '진간장', quantity: 1, unit: '스푼', typeCode: 'SUB', isSeasoning: true },
    ],
  },
  {
    recipeId: 1,
    title: '버터 간장계란밥',
    description: '5분 컷, 자취생 영원한 기본 소울푸드',
    categoryName: '한그릇/밥',
    cookingTime: 5,
    difficulty: '쉬움',
    servings: 1,
    likeCount: 41,
    cookedCount: 19,
    authorNickname: '뚝딱이#0412',
    thumbnailUrl: 'https://hefryhbaoovrhgzevfad.supabase.co/storage/v1/object/public/recipes/thumbnails/recipe_1.png',
    ingredients: [
      { masterIngredientId: 2, name: '계란', quantity: 1, unit: '개', typeCode: 'MAIN', isSeasoning: false },
      { masterIngredientId: 10, name: '버터', quantity: 1, unit: '개', typeCode: 'MAIN', isSeasoning: false },
      { masterIngredientId: 51, name: '진간장', quantity: 1, unit: '스푼', typeCode: 'SUB', isSeasoning: true },
    ],
  },
  {
    recipeId: 3,
    title: '스팸 김치볶음밥',
    description: '단짠 스팸과 신김치의 정석 조합',
    categoryName: '한그릇/밥',
    cookingTime: 15,
    difficulty: '쉬움',
    servings: 1,
    likeCount: 18,
    cookedCount: 7,
    authorNickname: '자취요정#8821',
    thumbnailUrl: 'https://hefryhbaoovrhgzevfad.supabase.co/storage/v1/object/public/recipes/thumbnails/recipe_3.png',
    ingredients: [
      { masterIngredientId: 99, name: '스팸', quantity: 1, unit: '캔', typeCode: 'MAIN', isSeasoning: false },
      { masterIngredientId: 2, name: '계란', quantity: 1, unit: '개', typeCode: 'SUB', isSeasoning: false },
      { masterIngredientId: 50, name: '식용유', quantity: 1, unit: '스푼', typeCode: 'SUB', isSeasoning: true },
    ],
  },
];

// ==========================================
// 3. 인라인 SVG 아이콘 (외부 의존성 ZERO)
// ==========================================

const Icons = {
  Home: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </svg>
  ),
  Fridge: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 6a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6Z" />
      <path d="M5 10h14" />
      <path d="M15 7v6" />
    </svg>
  ),
  Plus: () => (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  ),
  ChefHat: ({ size = 20 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z" />
      <path d="M6 17h12" />
    </svg>
  ),
  User: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  ArrowLeft: () => (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </svg>
  ),
  ArrowRight: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  ),
  Sparkles: ({ size = 12 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
    </svg>
  ),
  Clock: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  Heart: ({ filled }: { filled?: boolean }) => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill={filled ? '#F43F5E' : 'none'} stroke="#F43F5E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  ),
  ChevronDown: ({ rotated }: { rotated?: boolean }) => (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transform: rotated ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  ),
  Pencil: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    </svg>
  ),
  Moon: () => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  ),
  Sun: () => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />
    </svg>
  ),
  Bell: () => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  ),
  X: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18" /><path d="m6 6 12 12" />
    </svg>
  ),
};

// ==========================================
// 4. 현행 디자인 토큰 기반 격리된 CSS
// ==========================================

const SCOPED_CSS = `
@import url('https://cdn.jsdelivr.net/gh/fonts-archive/YanoljaYache/YanoljaYache.css');
@import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');

.ddt-sim-root {
  --ddt-bg: #FFFDF7;
  --ddt-fg: #321C17;
  --ddt-card: #FFFFFF;
  --ddt-muted: #F6F0E6;
  --ddt-muted-fg: #75625D;
  --ddt-border: #ECE2D4;
  --ddt-brand-50: #FFF3F1;
  --ddt-brand-100: #FFE4E0;
  --ddt-brand-200: #FFC9C1;
  --ddt-brand-500: #FF8A7A;
  --ddt-brand-600: #E5604F;
  --ddt-brand-fg: #4A1F18;
  --ddt-mint-50: #EDFBFA;
  --ddt-mint-400: #6EE0D7;
  --ddt-mint-500: #4ECDC4;
  --ddt-mint-700: #25857E;

  font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 12px;
  -webkit-font-smoothing: antialiased;
}

.ddt-sim-root.is-dark {
  --ddt-bg: #14100E;
  --ddt-fg: #F5EFE6;
  --ddt-card: #221B19;
  --ddt-muted: #2E2522;
  --ddt-muted-fg: #B3A49D;
  --ddt-border: #3D322E;
  --ddt-brand-50: #331B17;
  --ddt-brand-100: #4A251F;
}

.ddt-sim-root *, .ddt-sim-root *::before, .ddt-sim-root *::after {
  box-sizing: border-box;
}

.ddt-phone {
  position: relative;
  width: 390px;
  max-width: 100%;
  flex-shrink: 0;
  height: 780px;
  background-color: var(--ddt-bg);
  color: var(--ddt-fg);
  border-radius: 42px;
  border: 8px solid #1C1917;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.38);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: background-color 0.2s ease, color 0.2s ease;
}

/* 상단 노치 */
.ddt-notch {
  position: absolute;
  top: 8px;
  left: 50%;
  transform: translateX(-50%);
  width: 100px;
  height: 22px;
  background: #1C1917;
  border-radius: 9999px;
  z-index: 60;
}

/* Header (현행 Header.tsx 기반) */
.ddt-header {
  position: sticky;
  top: 0;
  z-index: 30;
  padding: 36px 12px 10px;
  border-bottom: 1px solid var(--ddt-border);
  background: var(--ddt-bg);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ddt-header-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-left: 4px;
}

.ddt-logo-circle {
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  background: linear-gradient(135deg, #FF9C8C, #FF8A7A);
  border: 2px solid var(--ddt-brand-200);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #4A1F18;
  font-weight: 900;
  font-size: 14px;
}

.ddt-wordmark {
  font-family: 'Yanolja Yache', 'Pretendard', sans-serif;
  font-size: 23px;
  font-weight: 800;
  color: var(--ddt-brand-600);
  letter-spacing: -0.02em;
}
.is-dark .ddt-wordmark {
  color: #FFAD9F;
}

.ddt-header-actions {
  display: flex;
  align-items: center;
  gap: 2px;
}

.ddt-icon-btn {
  width: 36px;
  height: 36px;
  border-radius: 9999px;
  border: none;
  background: transparent;
  color: var(--ddt-muted-fg);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
}
.ddt-icon-btn:hover {
  background: var(--ddt-muted);
  color: var(--ddt-fg);
}

.ddt-reset-pill {
  padding: 4px 9px;
  margin-left: 4px;
  border-radius: 9999px;
  border: 1px solid var(--ddt-border);
  background: var(--ddt-card);
  color: var(--ddt-muted-fg);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.ddt-reset-pill:hover {
  border-color: var(--ddt-brand-500);
  color: var(--ddt-brand-600);
}

/* 메인 스크롤 영역 */
.ddt-main {
  flex: 1;
  overflow-y: auto;
  padding: 16px 14px 96px;
}
.ddt-main::-webkit-scrollbar { width: 4px; }
.ddt-main::-webkit-scrollbar-thumb {
  background: rgba(150, 140, 130, 0.3);
  border-radius: 9999px;
}

/* 타이틀 & 배지 */
.ddt-h1 {
  font-family: 'Yanolja Yache', 'Pretendard', sans-serif;
  font-size: 24px;
  font-weight: 800;
  margin: 0;
  letter-spacing: -0.015em;
}

.ddt-sub {
  font-size: 12px;
  color: var(--ddt-muted-fg);
  margin: 4px 0 0;
}

/* 레시피 카드 (RecipeCard.tsx variant='list' 그대로) */
.ddt-recipe-card {
  display: flex;
  gap: 12px;
  padding: 12px;
  border-radius: 16px;
  border: 1px solid var(--ddt-border);
  background: var(--ddt-card);
  box-shadow: 0 2px 12px -2px rgba(74, 31, 24, 0.08);
  cursor: pointer;
  transition: border-color 0.15s ease, transform 0.12s ease;
  margin-bottom: 12px;
}
.ddt-recipe-card:hover {
  border-color: #FFAD9F;
}
.ddt-recipe-card:active {
  transform: scale(0.985);
}

.ddt-thumb-box {
  position: relative;
  width: 96px;
  height: 96px;
  border-radius: 12px;
  overflow: hidden;
  background: var(--ddt-muted);
  flex-shrink: 0;
}
.ddt-thumb-box img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.ddt-match-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border-radius: 9999px;
  background: #4ECDC4;
  color: #0F172A;
  padding: 3px 9px;
  font-size: 10.5px;
  font-weight: 900;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
}
.ddt-match-pill.is-zero {
  background: var(--ddt-muted);
  color: var(--ddt-muted-fg);
}

/* 보관장소 필터 탭 */
.ddt-filter-tabs {
  display: flex;
  gap: 6px;
  margin: 12px 0;
  padding: 4px;
  background: var(--ddt-muted);
  border-radius: 12px;
}
.ddt-filter-tab {
  flex: 1;
  padding: 7px 0;
  border: none;
  border-radius: 9px;
  background: transparent;
  color: var(--ddt-muted-fg);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.ddt-filter-tab.is-active {
  background: var(--ddt-card);
  color: var(--ddt-fg);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

/* 2-Tier 아코디언 카드 (InventoryAccordionItem.tsx) */
.ddt-acc-card {
  border-radius: 16px;
  border: 1px solid var(--ddt-border);
  background: var(--ddt-card);
  box-shadow: 0 2px 10px -2px rgba(74, 31, 24, 0.06);
  overflow: hidden;
  margin-bottom: 10px;
}
.ddt-acc-btn {
  width: 100%;
  min-height: 64px;
  padding: 13px 14px;
  border: none;
  background: transparent;
  color: var(--ddt-fg);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  text-align: left;
  cursor: pointer;
}
.ddt-acc-body {
  border-top: 1px solid var(--ddt-border);
  background: rgba(120, 100, 90, 0.04);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ddt-instance-card {
  border-radius: 12px;
  border: 1px solid var(--ddt-border);
  background: var(--ddt-card);
  padding: 10px 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.ddt-badge-mint {
  border-radius: 9999px;
  background: var(--ddt-mint-50);
  color: var(--ddt-mint-700);
  border: 1px solid rgba(78, 205, 196, 0.35);
  padding: 2px 7px;
  font-size: 10px;
  font-weight: 800;
}
.ddt-dday {
  border-radius: 9999px;
  padding: 3px 8px;
  font-size: 11px;
  font-weight: 800;
}
.ddt-dday-urgent { background: #FEE2E2; color: #DC2626; }
.ddt-dday-safe { background: #D1FAE5; color: #059669; }

/* 상세 페이지 CTA & 배지 */
.ddt-detail-cta {
  width: 100%;
  min-height: 48px;
  border-radius: 14px;
  border: none;
  background: #FF8A7A;
  color: #4A1F18;
  font-size: 14px;
  font-weight: 900;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  box-shadow: 0 4px 16px -2px rgba(255, 138, 122, 0.45);
  margin-top: 16px;
}
.ddt-detail-cta:hover {
  background: #FF7A68;
}

/* BottomNav (BottomNav.tsx 100% 재현) */
.ddt-bottom-nav {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 68px;
  background: var(--ddt-bg);
  border-top: 1px solid var(--ddt-border);
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  z-index: 35;
}

.ddt-nav-tab {
  position: relative;
  border: none;
  background: transparent;
  color: var(--ddt-muted-fg);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
}
.ddt-nav-tab.is-active {
  color: var(--ddt-brand-600);
}
.is-dark .ddt-nav-tab.is-active {
  color: #FFAD9F;
}

.ddt-nav-indicator {
  position: absolute;
  top: 0;
  width: 30px;
  height: 3.5px;
  border-bottom-left-radius: 9999px;
  border-bottom-right-radius: 9999px;
  background: #FF8A7A;
}

.ddt-fab-wrap {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 8px;
}

.ddt-fab-btn {
  position: absolute;
  top: -18px;
  width: 52px;
  height: 52px;
  border-radius: 9999px;
  border: 4px solid var(--ddt-bg);
  background: linear-gradient(135deg, #FF9C8C, #FF8A7A);
  color: #4A1F18;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 8px 20px -4px rgba(255, 138, 122, 0.7);
}

/* 중앙 팝업 모달 (CookConfirmationModal.tsx 100% 그대로) */
.ddt-modal-overlay {
  position: absolute;
  inset: 0;
  z-index: 50;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
}

.ddt-modal-card {
  position: relative;
  width: 100%;
  border-radius: 24px;
  border: 1px solid var(--ddt-border);
  background: var(--ddt-card);
  color: var(--ddt-fg);
  padding: 18px;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.25);
  max-height: 86%;
  overflow-y: auto;
}

.ddt-option-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  border-radius: 16px;
  border: 1px solid var(--ddt-border);
  background: var(--ddt-bg);
  cursor: pointer;
  margin-bottom: 10px;
}
.ddt-option-card.is-mint-active {
  border-color: #4ECDC4;
  background: rgba(78, 205, 196, 0.12);
}
.ddt-option-card.is-brand-active {
  border-color: #FF8A7A;
  background: rgba(255, 138, 122, 0.12);
}

.ddt-radio-dot {
  width: 18px;
  height: 18px;
  border-radius: 9999px;
  border: 2px solid var(--ddt-muted-fg);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
}
.ddt-radio-dot.is-mint {
  border-color: #4ECDC4;
  background: #4ECDC4;
}
.ddt-radio-dot.is-brand {
  border-color: #FF8A7A;
  background: #FF8A7A;
}

.ddt-btn-mint {
  flex: 1;
  min-height: 44px;
  border-radius: 12px;
  border: none;
  background: #4ECDC4;
  color: #0F172A;
  font-size: 13px;
  font-weight: 900;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.ddt-btn-mint:hover {
  background: #6EE0D7;
}

.ddt-btn-outline {
  min-height: 44px;
  padding: 0 14px;
  border-radius: 12px;
  border: 1px solid var(--ddt-border);
  background: var(--ddt-bg);
  color: var(--ddt-muted-fg);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

/* Step 2 차감 카드 */
.ddt-step2-item {
  border-radius: 14px;
  border: 1px solid var(--ddt-border);
  background: var(--ddt-card);
  padding: 11px 12px;
  margin-bottom: 8px;
  font-size: 12px;
}
.ddt-step2-item.is-sauce {
  border-style: dashed;
  background: rgba(120, 100, 90, 0.05);
  opacity: 0.85;
}

.ddt-edit-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 8px;
  border: 1px solid var(--ddt-border);
  background: var(--ddt-bg);
  color: var(--ddt-brand-600);
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}

/* Sonner Toast */
.ddt-toast {
  position: absolute;
  top: 42px;
  left: 14px;
  right: 14px;
  z-index: 70;
  background: #1C1917;
  color: #FFFFFF;
  padding: 11px 14px;
  border-radius: 14px;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  gap: 8px;
}
`;

// ==========================================
// 5. 메인 시뮬레이터 컴포넌트
// ==========================================

export function DduktakLiveSimulator() {
  const [isDark, setIsDark] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('RECIPES');
  const [storageFilter, setStorageFilter] = useState<StorageType>('ALL');
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [recipes, setRecipes] = useState<MockRecipe[]>(INITIAL_RECIPES);
  const [selectedRecipeId, setSelectedRecipeId] = useState<number | null>(null);
  const [openGroupIds, setOpenGroupIds] = useState<Record<number, boolean>>({ 2: true });

  // CookConfirmationModal 상태
  const [cookModalOpen, setCookModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<1 | 2>(1);
  const [deductOption, setDeductOption] = useState<'AUTO' | 'RECORD_ONLY'>('AUTO');
  const [servings, setServings] = useState<number>(1);
  const [customQuantities, setCustomQuantities] = useState<Record<number, number>>({});
  const [editingMasterId, setEditingMasterId] = useState<number | null>(null);

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3600);
  };

  // 마스터 재료별 보유 합계 계산
  const stockByMasterId = useMemo(() => {
    const map = new Map<number, number>();
    inventory.forEach((item) => {
      if (item.quantity > 0) {
        map.set(item.masterIngredientId, (map.get(item.masterIngredientId) || 0) + item.quantity);
      }
    });
    return map;
  }, [inventory]);

  // 레시피별 실시간 매칭률 계산
  const getMatchRate = (recipe: MockRecipe) => {
    const nonSauce = recipe.ingredients.filter((i) => !i.isSeasoning);
    if (nonSauce.length === 0) return 100;
    const matched = nonSauce.filter((i) => (stockByMasterId.get(i.masterIngredientId) || 0) >= i.quantity).length;
    return Math.round((matched / nonSauce.length) * 100);
  };

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.recipeId === selectedRecipeId) || null,
    [recipes, selectedRecipeId],
  );

  // 2-Tier 아코디언 그룹화 (InventoryPage 로직)
  const groupedInventory = useMemo(() => {
    const filtered = inventory.filter(
      (i) => i.quantity > 0 && (storageFilter === 'ALL' || i.storageType === storageFilter),
    );
    const groups = new Map<
      number,
      {
        masterIngredientId: number;
        name: string;
        categoryName: string;
        storageType: 'REFRIGERATED' | 'FROZEN' | 'ROOM_TEMP';
        primaryUnit: string;
        totalQuantity: number;
        mostUrgentDDay: number;
        items: InventoryItem[];
      }
    >();

    filtered.forEach((item) => {
      const existing = groups.get(item.masterIngredientId);
      if (!existing) {
        groups.set(item.masterIngredientId, {
          masterIngredientId: item.masterIngredientId,
          name: item.name,
          categoryName: item.categoryName,
          storageType: item.storageType,
          primaryUnit: item.unit,
          totalQuantity: item.quantity,
          mostUrgentDDay: item.dDay,
          items: [item],
        });
      } else {
        existing.totalQuantity = Number((existing.totalQuantity + item.quantity).toFixed(1));
        existing.mostUrgentDDay = Math.min(existing.mostUrgentDDay, item.dDay);
        existing.items.push(item);
      }
    });

    return Array.from(groups.values()).sort((a, b) => a.mostUrgentDDay - b.mostUrgentDDay);
  }, [inventory, storageFilter]);

  // Step 2: FIFO 차감 검수 목록 계산
  const deductionItems = useMemo<DeductionPlanItem[]>(() => {
    if (!selectedRecipe) return [];
    return selectedRecipe.ingredients.map((req) => {
      if (req.isSeasoning) {
        return {
          masterIngredientId: req.masterIngredientId,
          name: req.name,
          unit: req.unit,
          isSeasoning: true,
          currentStock: 0,
          toDeductQuantity: 0,
          remainingStock: 0,
          isPartial: false,
        };
      }
      const currentStock = stockByMasterId.get(req.masterIngredientId) || 0;
      const defaultNeed = Number((req.quantity * servings).toFixed(1));
      const customVal = customQuantities[req.masterIngredientId];
      const targetDeduct =
        customVal !== undefined
          ? Math.min(currentStock, Math.max(0, customVal))
          : Math.min(currentStock, defaultNeed);
      const remainingStock = Number(Math.max(0, currentStock - targetDeduct).toFixed(1));

      return {
        masterIngredientId: req.masterIngredientId,
        name: req.name,
        unit: req.unit,
        isSeasoning: false,
        currentStock,
        toDeductQuantity: targetDeduct,
        remainingStock,
        isPartial: currentStock > 0 && remainingStock === 0,
      };
    });
  }, [selectedRecipe, servings, stockByMasterId, customQuantities]);

  // 모달 열기
  const openCookModal = () => {
    setModalStep(1);
    setDeductOption('AUTO');
    setServings(1);
    setCustomQuantities({});
    setEditingMasterId(null);
    setCookModalOpen(true);
  };

  // Step 1 제출 (기록 전용 또는 Step 2 이동)
  const handleStep1Submit = () => {
    if (deductOption === 'RECORD_ONLY' && selectedRecipe) {
      setRecipes((prev) =>
        prev.map((r) => (r.recipeId === selectedRecipe.recipeId ? { ...r, cookedCount: r.cookedCount + 1 } : r)),
      );
      setCookModalOpen(false);
      showToast('요리 완료가 기록되었습니다! (재료 차감 없음)');
    } else {
      setModalStep(2);
    }
  };

  // Step 2 최종 확정 (선입선출 FIFO 차감 실행)
  const handleFinalConfirm = () => {
    if (!selectedRecipe) return;

    setInventory((prev) => {
      const nextList = prev.map((item) => ({ ...item }));
      deductionItems.forEach((plan) => {
        if (plan.isSeasoning || plan.toDeductQuantity <= 0) return;
        let remainToDeduct = plan.toDeductQuantity;
        // 소비기한(dDay) 빠른 순 정렬 후 선입선출 차감
        const targets = nextList
          .filter((i) => i.masterIngredientId === plan.masterIngredientId && i.quantity > 0)
          .sort((a, b) => a.dDay - b.dDay);

        for (const t of targets) {
          if (remainToDeduct <= 0) break;
          const cut = Math.min(t.quantity, remainToDeduct);
          t.quantity = Number((t.quantity - cut).toFixed(1));
          remainToDeduct = Number((remainToDeduct - cut).toFixed(1));
        }
      });
      return nextList.filter((i) => i.quantity > 0);
    });

    setRecipes((prev) =>
      prev.map((r) => (r.recipeId === selectedRecipe.recipeId ? { ...r, cookedCount: r.cookedCount + 1 } : r)),
    );
    setCookModalOpen(false);
    showToast('냉장고 재료가 선입선출로 차감되고 요리가 완료되었어요! 🎉');
  };

  // 전체 리셋
  const handleReset = () => {
    setInventory(INITIAL_INVENTORY);
    setRecipes(INITIAL_RECIPES);
    setSelectedRecipeId(null);
    setCookModalOpen(false);
    setActiveTab('RECIPES');
    showToast('시뮬레이터 상태가 초기화되었습니다.');
  };

  return (
    <div className={`ddt-sim-root ${isDark ? 'is-dark' : ''}`}>
      <style>{SCOPED_CSS}</style>

      <div className="ddt-phone">
        <div className="ddt-notch" />

        {/* Sonner 스타일 토스트 */}
        {toastMsg && (
          <div className="ddt-toast" role="status">
            <span style={{ color: '#4ECDC4' }}>✔</span>
            <span>{toastMsg}</span>
          </div>
        )}

        {/* 상단 Header (현행 Header.tsx) */}
        <header className="ddt-header">
          {selectedRecipe && activeTab === 'RECIPES' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button
                type="button"
                className="ddt-icon-btn"
                onClick={() => setSelectedRecipeId(null)}
                aria-label="뒤로가기"
              >
                <Icons.ArrowLeft />
              </button>
              <span style={{ fontSize: '16px', fontWeight: 800 }}>레시피 상세</span>
            </div>
          ) : (
            <div className="ddt-header-brand">
              <div className="ddt-logo-circle">뚝</div>
              <span className="ddt-wordmark">오늘의 뚝딱</span>
            </div>
          )}

          <div className="ddt-header-actions">
            <button
              type="button"
              className="ddt-icon-btn"
              onClick={() => setIsDark((d) => !d)}
              aria-label="테마 전환"
            >
              {isDark ? <Icons.Sun /> : <Icons.Moon />}
            </button>
            <button
              type="button"
              className="ddt-icon-btn"
              onClick={() => showToast('계란의 소비기한이 1일 남았습니다!')}
              aria-label="알림"
            >
              <Icons.Bell />
              <span
                style={{
                  position: 'absolute',
                  top: '8px',
                  right: '8px',
                  width: '7px',
                  height: '7px',
                  borderRadius: '9999px',
                  background: '#FF8A7A',
                }}
              />
            </button>
            <button type="button" className="ddt-reset-pill" onClick={handleReset}>
              초기화
            </button>
          </div>
        </header>

        {/* 메인 컨텐츠 */}
        <main className="ddt-main">
          {/* 1. 레시피 피드 & 상세 */}
          {activeTab === 'RECIPES' && !selectedRecipe && (
            <div>
              <div style={{ marginBottom: '12px' }}>
                <h1 className="ddt-h1">오늘 뭐 먹지?</h1>
                <p className="ddt-sub">내 냉장고 재료 기반 뚝딱 매칭 레시피를 클릭해 보세요.</p>
              </div>

              {recipes.map((recipe) => {
                const rate = getMatchRate(recipe);
                return (
                  <div
                    key={recipe.recipeId}
                    className="ddt-recipe-card"
                    onClick={() => setSelectedRecipeId(recipe.recipeId)}
                  >
                    <div className="ddt-thumb-box">
                      <img src={recipe.thumbnailUrl} alt={recipe.title} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--ddt-brand-600)' }}>
                            {recipe.categoryName}
                          </span>
                          <span className={`ddt-match-pill ${rate === 0 ? 'is-zero' : ''}`}>
                            <Icons.Sparkles size={11} />
                            {rate}% 뚝딱 매칭
                          </span>
                        </div>
                        <h3 style={{ fontSize: '15px', fontWeight: 800, margin: '3px 0' }}>{recipe.title}</h3>
                        <p style={{ fontSize: '11px', color: 'var(--ddt-muted-fg)', margin: 0 }}>{recipe.authorNickname}</p>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '11px',
                          color: 'var(--ddt-muted-fg)',
                          borderTop: '1px solid var(--ddt-border)',
                          paddingTop: '6px',
                          marginTop: '6px',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Icons.Clock /> {recipe.cookingTime}분 · {recipe.difficulty}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <Icons.Heart filled /> {recipe.likeCount}
                          </span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <Icons.ChefHat size={12} /> {recipe.cookedCount}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 1-2. 레시피 상세 뷰 (IngredientBadgeList 4색 배지) */}
          {activeTab === 'RECIPES' && selectedRecipe && (
            <div>
              <div style={{ position: 'relative', borderRadius: '18px', overflow: 'hidden', height: '180px', marginBottom: '14px' }}>
                <img
                  src={selectedRecipe.thumbnailUrl}
                  alt={selectedRecipe.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div style={{ position: 'absolute', left: '10px', top: '10px' }}>
                  <span className="ddt-match-pill">
                    <Icons.Sparkles size={11} />
                    {getMatchRate(selectedRecipe)}% 뚝딱 매칭
                  </span>
                </div>
              </div>

              <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--ddt-brand-600)' }}>
                {selectedRecipe.categoryName}
              </span>
              <h1 className="ddt-h1" style={{ marginTop: '2px' }}>{selectedRecipe.title}</h1>
              <p className="ddt-sub" style={{ marginBottom: '16px' }}>{selectedRecipe.description}</p>

              {/* 주재료 섹션 */}
              <div style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', borderBottom: '1px solid var(--ddt-border)', paddingBottom: '6px', marginBottom: '8px' }}>
                  <span style={{ background: '#FF8A7A', color: '#FFFFFF', fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px' }}>
                    주재료
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 800 }}>요리의 핵심 재료</span>
                </div>
                {selectedRecipe.ingredients
                  .filter((i) => i.typeCode === 'MAIN')
                  .map((ing) => {
                    const owned = stockByMasterId.get(ing.masterIngredientId) || 0;
                    const isOwned = owned >= ing.quantity;
                    return (
                      <div key={ing.masterIngredientId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', fontSize: '13px' }}>
                        <div>
                          <strong>{ing.name}</strong>{' '}
                          <span style={{ color: 'var(--ddt-brand-600)', fontSize: '12px', fontWeight: 700 }}>
                            {ing.quantity} {ing.unit}
                          </span>
                        </div>
                        {isOwned ? (
                          <span className="ddt-badge-mint">✔ 보유 · {owned}{ing.unit}</span>
                        ) : (
                          <span style={{ borderRadius: '9999px', background: '#FFE4E6', color: '#E11D48', padding: '2px 8px', fontSize: '10.5px', fontWeight: 800 }}>
                            ▲ 부족 · {Number((ing.quantity - owned).toFixed(1))}{ing.unit}
                          </span>
                        )}
                      </div>
                    );
                  })}
              </div>

              {/* 부재료 / 양념류 섹션 */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', borderBottom: '1px solid var(--ddt-border)', paddingBottom: '6px', marginBottom: '8px' }}>
                  <span style={{ background: 'var(--ddt-muted)', color: 'var(--ddt-fg)', fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px' }}>
                    부재료
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 800 }}>선택 / 양념 재료</span>
                </div>
                {selectedRecipe.ingredients
                  .filter((i) => i.typeCode === 'SUB')
                  .map((ing) => (
                    <div key={ing.masterIngredientId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', fontSize: '13px' }}>
                      <div>
                        <strong>{ing.name}</strong>{' '}
                        <span style={{ color: 'var(--ddt-muted-fg)', fontSize: '12px' }}>
                          {ing.quantity} {ing.unit}
                        </span>
                      </div>
                      {ing.isSeasoning ? (
                        <span style={{ borderRadius: '9999px', background: 'rgba(245, 158, 11, 0.12)', color: '#D97706', border: '1px solid rgba(245, 158, 11, 0.25)', padding: '2px 8px', fontSize: '10.5px', fontWeight: 800 }}>
                          ✦ 양념류 · 상시 보유
                        </span>
                      ) : (
                        <span className="ddt-badge-mint">
                          ✔ 보유 · {stockByMasterId.get(ing.masterIngredientId) || 0}{ing.unit}
                        </span>
                      )}
                    </div>
                  ))}
              </div>

              <button type="button" className="ddt-detail-cta" onClick={openCookModal}>
                <Icons.ChefHat size={18} />
                <span>이 레시피로 요리하기 🍳</span>
              </button>
            </div>
          )}

          {/* 2. 내 냉장고 (2-Tier 아코디언) */}
          {activeTab === 'INVENTORY' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h1 className="ddt-h1">내 냉장고</h1>
                <span style={{ background: 'var(--ddt-brand-100)', color: 'var(--ddt-brand-600)', fontSize: '11px', fontWeight: 800, padding: '2px 8px', borderRadius: '9999px' }}>
                  신선 {groupedInventory.length}종
                </span>
              </div>
              <p className="ddt-sub">소비기한이 가장 임박한 순서대로 그룹화해 보여드려요.</p>

              {/* 보관장소 필터 */}
              <div className="ddt-filter-tabs">
                {(['ALL', 'REFRIGERATED', 'FROZEN', 'ROOM_TEMP'] as StorageType[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`ddt-filter-tab ${storageFilter === st ? 'is-active' : ''}`}
                    onClick={() => setStorageFilter(st)}
                  >
                    {st === 'ALL' ? '전체' : STORAGE_LABEL[st]}
                  </button>
                ))}
              </div>

              {/* 아코디언 목록 */}
              {groupedInventory.map((group) => {
                const isOpen = !!openGroupIds[group.masterIngredientId];
                const sortedItems = [...group.items].sort((a, b) => a.dDay - b.dDay);
                return (
                  <div key={group.masterIngredientId} className="ddt-acc-card">
                    <button
                      type="button"
                      className="ddt-acc-btn"
                      onClick={() =>
                        setOpenGroupIds((prev) => ({
                          ...prev,
                          [group.masterIngredientId]: !prev[group.masterIngredientId],
                        }))
                      }
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <strong style={{ fontSize: '15px' }}>{group.name}</strong>
                          <span className="ddt-badge-mint">{STORAGE_LABEL[group.storageType]}</span>
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--ddt-muted-fg)', marginTop: '4px' }}>
                          총 {group.totalQuantity} {group.primaryUnit} · {group.categoryName}
                          {group.items.length > 1 && (
                            <span style={{ color: 'var(--ddt-brand-600)', fontWeight: 700 }}>
                              {' '}· {group.items.length}개 보관 중
                            </span>
                          )}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className={`ddt-dday ${group.mostUrgentDDay <= 3 ? 'ddt-dday-urgent' : 'ddt-dday-safe'}`}>
                          D-{group.mostUrgentDDay}
                        </span>
                        <Icons.ChevronDown rotated={isOpen} />
                      </div>
                    </button>

                    {isOpen && (
                      <div className="ddt-acc-body">
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--ddt-muted-fg)', fontWeight: 700 }}>
                          <span>보관 인스턴스 ({sortedItems.length}건)</span>
                          <span>소비기한 임박순</span>
                        </div>
                        {sortedItems.map((inst, idx) => (
                          <div key={inst.ingredientId} className="ddt-instance-card">
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <strong style={{ fontSize: '12px' }}>
                                  {idx + 1}. {inst.quantity} {inst.unit}
                                </strong>
                                <span
                                  className={`ddt-dday ${inst.dDay <= 3 ? 'ddt-dday-urgent' : 'ddt-dday-safe'}`}
                                  style={{ fontSize: '10px', padding: '1px 6px' }}
                                >
                                  D-{inst.dDay}
                                </span>
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--ddt-muted-fg)', marginTop: '3px' }}>
                                소비기한: {inst.expireDate} · {STORAGE_LABEL[inst.storageType]}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* 3. 홈 브리핑 */}
          {activeTab === 'HOME' && (
            <div>
              <h1 className="ddt-h1">오늘도 냉장고를 뚝딱 파먹어볼까요?</h1>
              <p className="ddt-sub" style={{ marginBottom: '16px' }}>소비기한 임박 재료와 맞춤 요리를 확인하세요.</p>

              <div className="ddt-acc-card" style={{ padding: '14px', marginBottom: '14px' }}>
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#DC2626', marginBottom: '6px' }}>
                  소비기한 임박 재료 (D-0 ~ D-3)
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {inventory
                    .filter((i) => i.dDay <= 3 && i.quantity > 0)
                    .map((i) => (
                      <span key={i.ingredientId} className="ddt-dday ddt-dday-urgent">
                        {i.name} {i.quantity}{i.unit} (D-{i.dDay})
                      </span>
                    ))}
                </div>
              </div>

              <button
                type="button"
                className="ddt-detail-cta"
                onClick={() => {
                  setActiveTab('RECIPES');
                  setSelectedRecipeId(2);
                }}
              >
                추천 레시피 [파기름 계란볶음밥] 바로 요리하기 →
              </button>
            </div>
          )}

          {/* 4. 마이페이지 안내 */}
          {activeTab === 'MYPAGE' && (
            <div style={{ textAlign: 'center', paddingTop: '40px' }}>
              <div style={{ fontSize: '36px', marginBottom: '8px' }}>🍳</div>
              <h2 className="ddt-h1">뚝딱이#1024</h2>
              <p className="ddt-sub" style={{ marginBottom: '16px' }}>
                포트폴리오 시뮬레이터에서는 <strong>레시피</strong>와 <strong>내 냉장고</strong> 탭을 통해 선입선출(FIFO) 차감 로직을 체험할 수 있습니다.
              </p>
              <button type="button" className="ddt-btn-outline" style={{ margin: '0 auto' }} onClick={handleReset}>
                시뮬레이터 데이터 초기화
              </button>
            </div>
          )}
        </main>

        {/* 하단 BottomNav (현행 BottomNav.tsx 그대로) */}
        <nav className="ddt-bottom-nav" aria-label="하단 메뉴">
          <button
            type="button"
            className={`ddt-nav-tab ${activeTab === 'HOME' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('HOME');
              setSelectedRecipeId(null);
            }}
          >
            {activeTab === 'HOME' && <span className="ddt-nav-indicator" />}
            <Icons.Home />
            <span>홈</span>
          </button>

          <button
            type="button"
            className={`ddt-nav-tab ${activeTab === 'INVENTORY' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('INVENTORY');
              setSelectedRecipeId(null);
            }}
          >
            {activeTab === 'INVENTORY' && <span className="ddt-nav-indicator" />}
            <Icons.Fridge />
            <span>내 냉장고</span>
          </button>

          <div className="ddt-fab-wrap">
            <button
              type="button"
              className="ddt-fab-btn"
              onClick={() => showToast('시뮬레이터에서는 레시피 요리 차감 기능을 체험해 보세요!')}
              aria-label="재료 추가"
            >
              <Icons.Plus />
            </button>
            <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--ddt-brand-600)' }}>재료 추가</span>
          </div>

          <button
            type="button"
            className={`ddt-nav-tab ${activeTab === 'RECIPES' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('RECIPES')}
          >
            {activeTab === 'RECIPES' && <span className="ddt-nav-indicator" />}
            <Icons.ChefHat />
            <span>레시피</span>
          </button>

          <button
            type="button"
            className={`ddt-nav-tab ${activeTab === 'MYPAGE' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('MYPAGE');
              setSelectedRecipeId(null);
            }}
          >
            {activeTab === 'MYPAGE' && <span className="ddt-nav-indicator" />}
            <Icons.User />
            <span>마이</span>
          </button>
        </nav>

        {/* 현행 2-Step 요리 완료 중앙 팝업 모달 (CookConfirmationModal.tsx) */}
        {cookModalOpen && selectedRecipe && (
          <div className="ddt-modal-overlay" onClick={() => setCookModalOpen(false)}>
            <div className="ddt-modal-card" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setCookModalOpen(false)}
                aria-label="닫기"
                style={{
                  position: 'absolute',
                  right: '14px',
                  top: '14px',
                  width: '32px',
                  height: '32px',
                  borderRadius: '9999px',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--ddt-muted-fg)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icons.X />
              </button>

              {/* STEP 1: 옵션 선택 */}
              {modalStep === 1 && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', paddingRight: '28px' }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '14px',
                        background: 'var(--ddt-brand-50)',
                        color: 'var(--ddt-brand-600)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icons.ChefHat size={22} />
                    </div>
                    <div>
                      <h2 style={{ fontSize: '17px', fontWeight: 900, margin: 0 }}>이 레시피로 요리하기 🍳</h2>
                      <p style={{ fontSize: '11.5px', color: 'var(--ddt-muted-fg)', margin: '2px 0 0' }}>
                        [{selectedRecipe.title}] 요리 완료 방식을 선택해 주세요.
                      </p>
                    </div>
                  </div>

                  {/* 옵션 A */}
                  <div
                    className={`ddt-option-card ${deductOption === 'AUTO' ? 'is-mint-active' : ''}`}
                    onClick={() => setDeductOption('AUTO')}
                  >
                    <div className={`ddt-radio-dot ${deductOption === 'AUTO' ? 'is-mint' : ''}`}>
                      {deductOption === 'AUTO' && <div style={{ width: '7px', height: '7px', borderRadius: '9999px', background: '#0F172A' }} />}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                        <strong style={{ fontSize: '13.5px' }}>재료 자동으로 차감하고 요리하기</strong>
                        <span style={{ borderRadius: '9999px', background: '#4ECDC4', color: '#0F172A', padding: '1px 7px', fontSize: '10px', fontWeight: 900 }}>
                          추천
                        </span>
                      </div>
                      <p style={{ fontSize: '11.5px', color: 'var(--ddt-muted-fg)', margin: 0 }}>
                        내 냉장고에서 소비기한이 가장 임박한 재료부터 자동으로 차감해요.
                      </p>
                    </div>
                  </div>

                  {/* 옵션 B */}
                  <div
                    className={`ddt-option-card ${deductOption === 'RECORD_ONLY' ? 'is-brand-active' : ''}`}
                    onClick={() => setDeductOption('RECORD_ONLY')}
                  >
                    <div className={`ddt-radio-dot ${deductOption === 'RECORD_ONLY' ? 'is-brand' : ''}`}>
                      {deductOption === 'RECORD_ONLY' && <div style={{ width: '7px', height: '7px', borderRadius: '9999px', background: '#FFFFFF' }} />}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                        <strong style={{ fontSize: '13.5px' }}>차감 없이 요리 완료 기록만 하기</strong>
                        <span style={{ borderRadius: '9999px', background: 'var(--ddt-muted)', color: 'var(--ddt-muted-fg)', padding: '1px 7px', fontSize: '10px', fontWeight: 700 }}>
                          기록 전용
                        </span>
                      </div>
                      <p style={{ fontSize: '11.5px', color: 'var(--ddt-muted-fg)', margin: 0 }}>
                        냉장고 재료는 그대로 유지하고 나의 요리 완료 횟수만 +1 기록해요.
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                    <button type="button" className="ddt-btn-outline" style={{ width: '32%' }} onClick={() => setCookModalOpen(false)}>
                      취소
                    </button>
                    {deductOption === 'AUTO' ? (
                      <button type="button" className="ddt-btn-mint" onClick={handleStep1Submit}>
                        <span>차감 내역 확인하기</span>
                        <Icons.ArrowRight />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="ddt-btn-mint"
                        style={{ background: '#FF8A7A', color: '#FFFFFF' }}
                        onClick={handleStep1Submit}
                      >
                        <span>요리 완료 기록하기</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 2: 냉장고 재료 차감 검수 */}
              {modalStep === 2 && (
                <div>
                  <div style={{ borderBottom: '1px solid var(--ddt-border)', paddingBottom: '12px', marginBottom: '12px', paddingRight: '28px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                      <h2 style={{ fontSize: '16px', fontWeight: 900, margin: 0 }}>냉장고 재료 차감 검수</h2>
                      <span className="ddt-badge-mint">임박한 재료부터 자동 차감</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', gap: '8px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--ddt-muted-fg)' }}>
                        ✏️ 수량을 터치하여 직접 변경할 수 있어요
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--ddt-muted)', padding: '3px 6px', borderRadius: '10px', border: '1px solid var(--ddt-border)' }}>
                        <button
                          type="button"
                          disabled={servings <= 1}
                          onClick={() => setServings((s) => Math.max(1, s - 1))}
                          style={{ width: '24px', height: '24px', borderRadius: '6px', border: 'none', background: 'var(--ddt-card)', color: 'var(--ddt-fg)', fontWeight: 800, cursor: 'pointer' }}
                        >
                          -
                        </button>
                        <span style={{ fontSize: '12px', fontWeight: 900, minWidth: '34px', textAlign: 'center' }}>{servings}인분</span>
                        <button
                          type="button"
                          disabled={servings >= 4}
                          onClick={() => setServings((s) => Math.min(4, s + 1))}
                          style={{ width: '24px', height: '24px', borderRadius: '6px', border: 'none', background: 'var(--ddt-card)', color: 'var(--ddt-fg)', fontWeight: 800, cursor: 'pointer' }}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 검수 리스트 */}
                  <div style={{ maxHeight: '260px', overflowY: 'auto', paddingRight: '2px' }}>
                    {deductionItems.map((item) => {
                      const isEditing = editingMasterId === item.masterIngredientId;
                      return (
                        <div key={item.masterIngredientId} className={`ddt-step2-item ${item.isSeasoning ? 'is-sauce' : ''}`}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <strong style={{ fontSize: '13.5px' }}>{item.name}</strong>
                              {item.isSeasoning ? (
                                <span style={{ borderRadius: '9999px', background: 'rgba(245, 158, 11, 0.12)', color: '#D97706', border: '1px solid rgba(245, 158, 11, 0.25)', padding: '1px 7px', fontSize: '10px', fontWeight: 800 }}>
                                  양념 · 수량차감 제외
                                </span>
                              ) : (
                                <span style={{ fontSize: '11px', color: 'var(--ddt-muted-fg)' }}>
                                  (보유: {item.currentStock}{item.unit})
                                </span>
                              )}
                            </div>

                            {!item.isSeasoning && (
                              <div>
                                {isEditing ? (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(78, 205, 196, 0.1)', padding: '2px', borderRadius: '8px', border: '1px solid #4ECDC4' }}>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCustomQuantities((prev) => ({
                                          ...prev,
                                          [item.masterIngredientId]: Math.max(0, Number((item.toDeductQuantity - 0.5).toFixed(1))),
                                        }))
                                      }
                                      style={{ width: '24px', height: '24px', borderRadius: '6px', border: '1px solid var(--ddt-border)', background: 'var(--ddt-bg)', color: 'var(--ddt-fg)', fontWeight: 800, cursor: 'pointer' }}
                                    >
                                      -
                                    </button>
                                    <span style={{ fontSize: '12px', fontWeight: 900, minWidth: '30px', textAlign: 'center' }}>{item.toDeductQuantity}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCustomQuantities((prev) => ({
                                          ...prev,
                                          [item.masterIngredientId]: Math.min(item.currentStock, Number((item.toDeductQuantity + 0.5).toFixed(1))),
                                        }))
                                      }
                                      style={{ width: '24px', height: '24px', borderRadius: '6px', border: '1px solid var(--ddt-border)', background: 'var(--ddt-bg)', color: 'var(--ddt-fg)', fontWeight: 800, cursor: 'pointer' }}
                                    >
                                      +
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingMasterId(null)}
                                      style={{ height: '24px', padding: '0 7px', borderRadius: '6px', border: 'none', background: '#4ECDC4', color: '#0F172A', fontSize: '10.5px', fontWeight: 800, cursor: 'pointer' }}
                                    >
                                      완료
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    className="ddt-edit-chip"
                                    onClick={() => setEditingMasterId(item.masterIngredientId)}
                                  >
                                    <span>-{item.toDeductQuantity} {item.unit}</span>
                                    <Icons.Pencil />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          <div style={{ marginTop: '6px', display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--ddt-muted-fg)' }}>
                            {item.isSeasoning ? (
                              <span>조미료/양념은 냉장고 수량을 차감하지 않습니다.</span>
                            ) : (
                              <>
                                <span>
                                  차감 후 잔여: <strong style={{ color: 'var(--ddt-fg)' }}>{item.remainingStock} {item.unit}</strong>
                                </span>
                                {item.isPartial && (
                                  <span style={{ color: '#F43F5E', fontWeight: 800 }}>보유분 전량 차감</span>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', gap: '8px', marginTop: '14px' }}>
                    <button type="button" className="ddt-btn-outline" onClick={() => setModalStep(1)}>
                      <Icons.ArrowLeft />
                      <span>이전</span>
                    </button>
                    <button type="button" className="ddt-btn-mint" onClick={handleFinalConfirm}>
                      <Icons.Sparkles size={15} />
                      <span>냉장고 차감하고 요리 완료 🎉</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DduktakLiveSimulator;
