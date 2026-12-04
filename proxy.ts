import { NextResponse, type NextRequest } from 'next/server'
import {
  MAX_LIST_PAGE,
  RateLimiter,
  clientIp,
  isBlockedUserAgent,
  isKnownBoardCategory,
  isValidId,
  isValidPostSlug,
} from '@/lib/botGuard'

// DB 를 깨울 수 있는 경로(글 목록·상세, 댓글 API) 앞에서 봇을 거른다.
// 여기서는 헤더와 주소만 보고, DB 연결은 열지 않는다. 규칙은 lib/botGuard.ts.
//
// 통과한 요청만 페이지·API 로 넘어가고, 그중에서도 캐시에 없는 것만 DB 를 조회한다.

/** 검색어(?q=)가 붙은 목록 요청: IP 당 1분 20회. 검색어마다 캐시가 따로라 매번 DB 를 조회한다. */
const searchLimiter = new RateLimiter(20, 60_000)
/** 댓글 목록 조회: IP 당 1분 60회. */
const commentReadLimiter = new RateLimiter(60, 60_000)
/** 댓글 작성·삭제: IP 당 10분 10회. 삭제는 비밀번호 대입 공격도 막는다. */
const commentWriteLimiter = new RateLimiter(10, 10 * 60_000)

function notFound() {
  return new NextResponse(
    '<!doctype html><meta charset="utf-8"><title>페이지를 찾을 수 없습니다</title>' +
      '<p style="font-family:sans-serif;text-align:center;margin-top:20vh">페이지를 찾을 수 없습니다. <a href="/">홈으로</a></p>',
    { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } },
  )
}

function tooMany(retryAfterSec: number, json: boolean) {
  const headers = { 'retry-after': String(retryAfterSec) }
  return json
    ? NextResponse.json({ error: '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.' }, { status: 429, headers })
    : new NextResponse('요청이 너무 많습니다. 잠시 후 다시 시도해주세요.', {
        status: 429,
        headers: { ...headers, 'content-type': 'text/plain; charset=utf-8' },
      })
}

/** %XX 가 깨진 주소는 decodeURIComponent 가 던지므로 빈 문자열(=형식 오류)로 본다. */
function decode(segment: string): string {
  try {
    return decodeURIComponent(segment)
  } catch {
    return ''
  }
}

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl
  const isApi = pathname.startsWith('/api/')

  // 1) 수집 봇·스크립트 도구
  if (isBlockedUserAgent(request.headers.get('user-agent'))) {
    return new NextResponse('Forbidden', { status: 403 })
  }

  const ip = clientIp(request.headers)
  const parts = pathname.split('/').filter(Boolean)

  // 2) 댓글 API: id 형식 검사 + 횟수 제한
  if (isApi) {
    // /api/posts/<postId>/comments, /api/comments/<commentId>
    const id = parts[2]
    if (!id || !isValidId(id)) {
      return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 400 })
    }
    const limiter = request.method === 'GET' ? commentReadLimiter : commentWriteLimiter
    if (!limiter.allow(`${request.method === 'GET' ? 'r' : 'w'}:${ip}`)) {
      return tooMany(request.method === 'GET' ? 60 : 600, true)
    }
    return NextResponse.next()
  }

  // 3) 글 상세: 형식이 틀린 slug 는 DB 조회 없이 404
  if (parts[0] === 'news' && parts.length >= 2) {
    if (parts.length > 2 || !isValidPostSlug('activity', decode(parts[1]))) return notFound()
  }
  if (parts[0] === 'board' && parts.length >= 2) {
    const category = parts[1]
    if (!isKnownBoardCategory(category)) return notFound()
    if (parts.length >= 3) {
      // /board/office/login 은 사무국 로그인 화면
      const isOfficeLogin = category === 'office' && parts[2] === 'login' && parts.length === 3
      if (!isOfficeLogin && (parts.length > 3 || !isValidPostSlug(category, decode(parts[2])))) {
        return notFound()
      }
    }
  }

  // 4) 목록: 지나친 페이지 번호 거절, 검색은 횟수 제한
  if (parts.length <= 2) {
    const page = Number(searchParams.get('page') ?? '1')
    if (!Number.isFinite(page) || page > MAX_LIST_PAGE) return notFound()
    if (searchParams.get('q')?.trim() && !searchLimiter.allow(ip)) return tooMany(60, false)
  }

  return NextResponse.next()
}

export const config = {
  // 캐시된 정적 페이지·이미지·관리자 화면은 거치지 않는다(proxy 실행도 비용이므로 필요한 곳만).
  matcher: ['/news/:path*', '/board/:path*', '/api/posts/:path*', '/api/comments/:path*'],
}
