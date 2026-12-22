// 봇 요청을 DB 에 닿기 전에 거르는 규칙 모음. proxy.ts 가 쓴다.
//
// 여기 함수는 DB·네트워크를 쓰지 않는다(요청 헤더·주소만 보고 판단).
// 캐시는 "같은 주소"만 막아 주므로, 봇이 매번 다른 주소(없는 글, 랜덤 검색어)로
// 오면 그때마다 Neon 이 깨어난다. 그런 요청을 앞단에서 끊는 것이 목적이다.

import { isBoardCategory } from './boardCategories'

/**
 * 막을 User-Agent. 사이트에 도움이 안 되면서 수천 페이지를 훑는 SEO·AI 수집기와 스크립트 도구.
 * 검색 노출에 필요한 Googlebot·Yeti(네이버)·Daum·Bingbot 은 막지 않는다.
 */
const BLOCKED_UA = new RegExp(
  [
    // SEO 분석 크롤러
    'AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'BLEXBot', 'DataForSeoBot', 'Barkrowler',
    'serpstatbot', 'SeekportBot', 'MegaIndex', 'Seznam', 'PetalBot', 'Bytespider', 'Baiduspider',
    // SERankingBacklinksBot: 하루 1천 회, 약 15초 간격으로 글을 훑어 Neon 이 잠들지 못했다.
    'SERanking',
    // AI 학습·수집
    // meta-webindexer 는 Meta AI 검색용 수집기(링크 미리보기 facebookexternalhit 와 별개). Vercel 이
    // '검증된 봇'으로 분류해 AI Bots 차단에 안 걸리고, 하루 8천 회 넘게 글을 훑었다.
    'GPTBot', 'ClaudeBot', 'anthropic-ai', 'CCBot', 'Amazonbot', 'meta-externalagent', 'meta-webindexer',
    'PerplexityBot', 'ImagesiftBot', 'Diffbot', 'omgili', 'cohere-ai', 'Timpibot',
    // 스크립트 도구
    'python-requests', 'python-urllib', 'aiohttp', 'Go-http-client', 'Scrapy', 'libwww-perl',
    'Java/', 'okhttp', 'node-fetch', 'undici', 'zgrab', 'masscan', 'Nuclei', 'sqlmap',
  ]
    .map(s => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'))
    .join('|'),
  'i',
)

/** robots.txt 에서 막을 AI 수집기(정직한 봇은 robots 만으로도 멈춘다). */
export const ROBOTS_BLOCKED_AGENTS = [
  'GPTBot', 'ClaudeBot', 'anthropic-ai', 'CCBot', 'Amazonbot', 'meta-externalagent', 'meta-webindexer', 'PerplexityBot',
  'Bytespider', 'Baiduspider', 'AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'PetalBot', 'BLEXBot', 'DataForSeoBot',
  'SERankingBacklinksBot',
]

/** User-Agent 가 비었거나 차단 목록에 있으면 true. */
export function isBlockedUserAgent(ua: string | null | undefined): boolean {
  if (!ua || ua.trim().length < 8) return true
  return BLOCKED_UA.test(ua)
}

/**
 * 글 slug 형식 검사. DB 의 slug 는 전부 `<분류>-<영문 소문자·숫자·하이픈>` 이다
 * (옛 사이트 `photo-2359`, 관리자 작성 `notice-mw3ctaxdna`, 수동 `notice-2024-summer-camp`).
 */
const SLUG_BODY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const MAX_SLUG_LENGTH = 60

export function isValidPostSlug(category: string, slug: string): boolean {
  if (slug.length > MAX_SLUG_LENGTH) return false
  const prefix = `${category}-`
  return slug.startsWith(prefix) && SLUG_BODY.test(slug.slice(prefix.length))
}

export function isKnownBoardCategory(key: string): boolean {
  return isBoardCategory(key)
}

/** 목록 ?page= 상한. 가장 큰 게시판(사진 2,200여 건 / 12개씩)도 200쪽 안쪽이다. */
export const MAX_LIST_PAGE = 500

/** 요청 IP. Vercel 은 x-real-ip / x-forwarded-for 를 채운다. */
export function clientIp(headers: Headers): string {
  return (
    headers.get('x-real-ip') ??
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  )
}

/**
 * 메모리 기반 고정 창 횟수 제한. DB·외부 저장소를 쓰지 않는 대신 인스턴스마다 따로 센다
 * (Vercel 은 인스턴스를 재사용하므로 연속 공격은 대부분 같은 인스턴스에 걸린다).
 * 정확한 전역 제한이 아니라 "한 IP 가 짧은 시간에 쏟아붓는 것"을 끊는 용도.
 */
export class RateLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>()

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly maxKeys = 10_000,
  ) {}

  /** 허용되면 true. now 는 테스트용. */
  allow(key: string, now = Date.now()): boolean {
    const entry = this.hits.get(key)
    if (!entry || entry.resetAt <= now) {
      if (this.hits.size >= this.maxKeys) this.sweep(now)
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs })
      return true
    }
    entry.count += 1
    return entry.count <= this.limit
  }

  private sweep(now: number) {
    for (const [k, v] of this.hits) if (v.resetAt <= now) this.hits.delete(k)
    // 그래도 가득 차 있으면(대량 IP 공격) 통째로 비워 메모리를 지킨다.
    if (this.hits.size >= this.maxKeys) this.hits.clear()
  }
}
