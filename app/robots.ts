import type { MetadataRoute } from 'next'
import { ROBOTS_BLOCKED_AGENTS } from '@/lib/botGuard'

// 규칙을 지키는 봇은 여기서 멈춘다. 지키지 않는 봇은 proxy.ts 가 User-Agent 로 막는다.
//  - 검색 결과(?q=)·관리자·API 는 수집할 필요가 없고 DB 만 깨운다.
//  - AI 학습·SEO 분석 수집기는 사이트 전체를 막는다.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/api/', '/board/office', '/*?q=', '/*&q='],
      },
      { userAgent: ROBOTS_BLOCKED_AGENTS, disallow: '/' },
    ],
  }
}
