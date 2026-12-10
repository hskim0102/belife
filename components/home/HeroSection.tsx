// components/home/HeroSection.tsx
'use client'
import { useState, useEffect, useCallback, useSyncExternalStore } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSwipe } from '@/lib/useSwipe'
import { useParallax } from '@/lib/useParallax'
import {
  DEFAULT_HERO_SETTINGS,
  formatBadge,
  longestLineWidth,
  type HeroSettings,
} from '@/lib/heroSettings'

export interface HeroSlideItem {
  src: string
  alt: string
  /** 이 사진에 표시할 메인 문구(제목). 없으면 기본 문구로 폴백. 줄바꿈 허용. */
  title?: string | null
  /** 제목 아래 설명 문구. 없으면 기본 문구로 폴백. */
  subtitle?: string | null
}

/** 줄바꿈(\n)을 <br>로 렌더링 */
function multiline(text: string) {
  return text.split('\n').map((line, i, arr) => (
    <span key={i}>
      {line}
      {i < arr.length - 1 && <br />}
    </span>
  ))
}

// Used when no slides are configured in the database yet.
const fallbackSlides: HeroSlideItem[] = [
  { src: '/banner/1.jpg', alt: '아름다운생명사랑 활동 사진 1' },
  { src: '/banner/2.jpg', alt: '아름다운생명사랑 활동 사진 2' },
  { src: '/banner/3.jpg', alt: '아름다운생명사랑 활동 사진 3' },
]

/** 제목이 없을 때의 기본 문구(줄 단위). 글씨 크기 자동 맞춤 계산에도 쓴다. */
/** renderYear 를 받지 못했을 때(테스트 등) 쓰는 연도 */
const DEFAULT_RENDER_YEAR = 2026
const noopSubscribe = () => () => {}

const FALLBACK_TITLE = '존엄한 생명의\n아름다움을\n꽃 피웁니다'

export function HeroSection({
  slides: slidesProp,
  settings = DEFAULT_HERO_SETTINGS,
  renderYear,
}: {
  slides?: HeroSlideItem[]
  settings?: HeroSettings
  /** 서버가 페이지를 만든 해. 화면이 뜬 뒤 방문자 기기의 연도로 다시 맞춘다. */
  renderYear?: number
}) {
  const slides = slidesProp && slidesProp.length > 0 ? slidesProp : fallbackSlides
  const count = slides.length
  const [current, setCurrent] = useState(0)
  const [paused, setPaused] = useState(false)
  // 현재 표시 중인 슬라이드(문구 오버레이에 사용). 인덱스가 잠깐 범위를 벗어나도 안전하게.
  const active = slides[current] ?? slides[0]

  // '{주년}' 은 올해 기준으로 계산한다. 페이지는 길게 캐시되므로 서버가 만든 연도가 해를 넘겨
  // 남아 있을 수 있어, 화면이 뜬 뒤 방문자 기기의 연도로 한 번 더 맞춘다.
  // 하이드레이션 중에는 서버 값(renderYear)을, 그 뒤에는 기기 연도를 쓴다.
  const year = useSyncExternalStore(
    noopSubscribe,
    () => new Date().getFullYear(),
    () => renderYear ?? DEFAULT_RENDER_YEAR,
  )
  const badge = formatBadge(settings, year).trim()

  // 제목 글씨 크기: 기본 크기(배율 적용)와 '화면 폭 ÷ 가장 긴 줄 글자 수' 중 작은 값.
  // 모바일에서 '어린이보건의료사업' 처럼 긴 제목도 관리자가 넣은 줄 그대로 한 줄에 들어간다.
  const titleText = active?.title || FALLBACK_TITLE
  // 글자 영역 폭: 모바일은 화면 폭 - 좌우 여백(3rem), 최대 36rem(max-w-xl). 약간 여유(1.04)를 둔다.
  const perChar = (1 / (Math.max(1, longestLineWidth(titleText)) * 1.04)).toFixed(4)
  const titleStyle = {
    '--hero-scale': settings.titleScale / 100,
    '--hero-fit-sm': `calc(min(100vw - 3rem, 36rem) * ${perChar})`,
    '--hero-fit-md': `calc(36rem * ${perChar})`,
    color: settings.titleColor ?? undefined,
  } as React.CSSProperties

  const next = useCallback(
    () => setCurrent(c => (c + 1) % count),
    [count]
  )
  const prev = useCallback(
    () => setCurrent(c => (c - 1 + count) % count),
    [count]
  )
  // 태블릿·모바일 터치 스와이프로 슬라이드 이동
  const swipe = useSwipe(next, prev)
  // 스크롤에 따라 배경은 천천히 따라오고 문구는 먼저 떠나가는 패럴랙스
  const { ref: heroRef, offset } = useParallax<HTMLElement>()

  // Keep the active index valid if the slide count changes.
  useEffect(() => {
    setCurrent(c => (c >= count ? 0 : c))
  }, [count])

  useEffect(() => {
    if (paused || count <= 1) return
    const id = setInterval(next, 5000)
    return () => clearInterval(id)
  }, [paused, next, count])

  return (
    <section
      ref={heroRef}
      className="relative overflow-hidden min-h-[520px] touch-pan-y"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      {...swipe}
    >
      {/*
        패럴랙스 레이어. 위아래 80px 여유를 두고 스크롤량의 15%만 따라 내려오게 해
        (히어로 높이 520px 기준 최대 78px) 아래쪽이 비지 않는다.
      */}
      <div
        className="absolute inset-x-0 -top-20 -bottom-20 will-change-transform"
        style={{ transform: `translate3d(0, ${offset * 0.15}px, 0)` }}
      >
        {/* 슬라이드 트랙 */}
        <div
          data-testid="slide-track"
          className="flex h-full transition-transform duration-700 ease-in-out"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {slides.map((slide, i) => (
            <div key={i} className="relative h-full min-w-full flex-shrink-0">
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                className="object-cover"
                priority={i === 0}
                sizes="100vw"
              />
            </div>
          ))}
        </div>
      </div>

      {/* 텍스트 가독성 그라디언트 */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent pointer-events-none" />

      {/* 텍스트 오버레이 — 배경보다 빠르게 위로 흐르며 옅어진다 */}
      <div
        className="absolute inset-0 flex items-center will-change-transform"
        style={{
          transform: `translate3d(0, ${offset * -0.12}px, 0)`,
          opacity: Math.max(0, 1 - offset / 380),
        }}
      >
        <div className="max-w-6xl mx-auto px-6 w-full">
          <div className="max-w-xl">
            {badge && (
              <p
                className="flex items-center gap-2 text-[11px] font-bold text-primary-accent uppercase tracking-widest mb-4"
                style={{ color: settings.badgeColor ?? undefined }}
              >
                <span className="inline-block w-5 h-0.5 bg-current" />
                {badge}
              </p>
            )}
            <h1 className="hero-title font-black text-white leading-[1.1] mb-5 tracking-tight whitespace-pre-line" style={titleStyle}>
              {active?.title ? (
                multiline(active.title)
              ) : (
                <>
                  존엄한 생명의<br />
                  <em className="not-italic text-primary-accent">아름다움</em>을<br />
                  꽃 피웁니다
                </>
              )}
            </h1>
            <p
              className="text-white/65 text-base leading-relaxed mb-8"
              style={{ color: settings.subtitleColor ?? undefined }}
            >
              {active?.subtitle ? (
                multiline(active.subtitle)
              ) : active?.title ? null : (
                <>
                  저소득 어르신, 취약계층 어린이, 이주민,<br />
                  그리고 해외 빈민까지 — 생명을 사랑하는 의료로 함께합니다.
                </>
              )}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/support">
                <span className="inline-block bg-white text-primary-darker font-bold px-8 py-3.5 rounded-lg text-base hover:bg-primary-light transition-colors cursor-pointer shadow-lg">
                  후원하기
                </span>
              </Link>
              <Link href="/programs">
                <span className="inline-block border border-white/40 text-white font-semibold px-8 py-3.5 rounded-lg text-base hover:bg-white/10 hover:border-white/60 transition-colors cursor-pointer">
                  활동 보기 →
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 이전 버튼 */}
      <button
        type="button"
        onClick={prev}
        aria-label="이전 슬라이드"
        className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      {/* 다음 버튼 */}
      <button
        type="button"
        onClick={next}
        aria-label="다음 슬라이드"
        className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Dot 인디케이터 */}
      <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-2 z-10">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setCurrent(i)}
            aria-label={`슬라이드 ${i + 1}`}
            aria-current={i === current ? 'true' : undefined}
            className={`h-1 rounded-full transition-all duration-300 ${
              i === current
                ? 'w-6 bg-white'
                : 'w-2 bg-white/50 hover:bg-white/75'
            }`}
          />
        ))}
      </div>
    </section>
  )
}
