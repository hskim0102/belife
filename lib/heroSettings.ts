// 메인 배너(히어로) 공통 설정: 위쪽 작은 문구(창립 N주년…), 제목 글씨 크기, 글씨 색.
// 서버(저장·검증)와 클라이언트(HeroSection 렌더)가 함께 쓰므로 server-only 가 아니다.

export interface HeroSettings {
  /** 제목 위 작은 문구. `{주년}` 은 창립 연도로 매년 자동 계산된다. 빈 문자열이면 숨긴다. */
  badge: string
  /** 창립 연도. `{주년}` = 올해 - 창립 연도 */
  foundedYear: number
  /** 제목 글씨 크기 배율(%) */
  titleScale: number
  /** 제목 색. null 이면 기본(흰색) */
  titleColor: string | null
  /** 설명 문구 색. null 이면 기본(옅은 흰색) */
  subtitleColor: string | null
  /** 위쪽 작은 문구 색. null 이면 기본(테마 강조색) */
  badgeColor: string | null
}

export const ANNIVERSARY_TOKEN = '{주년}'

export const DEFAULT_HERO_SETTINGS: HeroSettings = {
  badge: `창립 ${ANNIVERSARY_TOKEN}주년 · 의료복지 비영리단체`,
  // 2026년에 '창립 23주년' 이던 기존 문구와 맞춘다.
  foundedYear: 2003,
  titleScale: 100,
  titleColor: null,
  subtitleColor: null,
  badgeColor: null,
}

export const TITLE_SCALE_OPTIONS = [
  { value: 80, label: '작게' },
  { value: 90, label: '조금 작게' },
  { value: 100, label: '보통' },
  { value: 110, label: '조금 크게' },
  { value: 120, label: '크게' },
] as const

export const BADGE_MAX_LENGTH = 60

const HEX = /^#[0-9a-f]{6}$/i

export function normalizeColor(value: unknown): string | null {
  return typeof value === 'string' && HEX.test(value.trim()) ? value.trim().toLowerCase() : null
}

/** DB 의 JSON(일부 키만 있거나 잘못된 값)을 안전한 설정으로 바꾼다. */
export function normalizeHeroSettings(raw: unknown): HeroSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const d = DEFAULT_HERO_SETTINGS
  const year = Number(r.foundedYear)
  const scale = Number(r.titleScale)
  return {
    badge: typeof r.badge === 'string' ? r.badge.slice(0, BADGE_MAX_LENGTH) : d.badge,
    foundedYear: Number.isInteger(year) && year >= 1900 && year <= 2100 ? year : d.foundedYear,
    titleScale: Number.isFinite(scale) ? Math.min(130, Math.max(70, Math.round(scale))) : d.titleScale,
    titleColor: normalizeColor(r.titleColor),
    subtitleColor: normalizeColor(r.subtitleColor),
    badgeColor: normalizeColor(r.badgeColor),
  }
}

/** `{주년}` 을 올해 기준 주년으로 바꾼다. */
export function formatBadge(settings: Pick<HeroSettings, 'badge' | 'foundedYear'>, year: number): string {
  return settings.badge.split(ANNIVERSARY_TOKEN).join(String(Math.max(0, year - settings.foundedYear)))
}

/**
 * 제목에서 가장 긴 줄의 폭을 '글자 수' 단위로 추정한다(한글 1, 공백 0.3, 영문·숫자 0.6).
 * 화면 폭 ÷ 이 값으로 글씨 크기를 정해, 모바일에서도 한 줄(관리자가 넣은 줄 그대로)로 보이게 한다.
 */
export function longestLineWidth(text: string): number {
  let max = 0
  for (const line of text.split('\n')) {
    let w = 0
    for (const ch of line) {
      if (ch === ' ') w += 0.3
      else if (/[\x21-\x7e]/.test(ch)) w += 0.6
      else w += 1
    }
    max = Math.max(max, w)
  }
  return max
}
