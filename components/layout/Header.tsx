'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useState, useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { BOARD_CATEGORIES } from '@/lib/boardCategories'
import { DESKTOP_MIN_WIDTH, useNavMenu } from './NavMenuContext'

interface NavChild {
  label: string
  href: string
}
interface NavItem {
  label: string
  href: string
  children?: NavChild[]
}

/** 관리자가 등록한 메뉴 페이지(intro/programs)와 소식 분류를 받아 네비게이션을 구성한다. */
function buildNavItems(
  introPages: NavChild[],
  programPages: NavChild[],
  newsTags: NavChild[],
): NavItem[] {
  return [
    {
      label: '아름다운생명사랑은',
      href: '/intro',
      children: [
        { label: '기관 소개', href: '/intro' },
        { label: '함께하는 사람들', href: '/intro/people' },
        { label: '발자취', href: '/intro/history' },
        { label: '오시는 길', href: '/intro/location' },
        ...introPages,
      ],
    },
    {
      label: '사업 소개',
      href: '/programs',
      // 터치 기기에서는 상위 메뉴를 탭하면 이동하지 않고 펼쳐지므로, 대표 페이지 링크를 첫 줄에 둔다.
      children: [{ label: '전체 사업', href: '/programs' }, ...programPages],
    },
    {
      label: '활동소식',
      href: '/news',
      // 소식 분류(가정방문·어린이 등)를 사업 소개처럼 펼친다.
      // 분류가 없거나 조회에 실패하면 하위 메뉴 없이 단일 링크로 둔다.
      children: newsTags.length
        ? [{ label: '전체 소식', href: '/news' }, ...newsTags]
        : undefined,
    },
    {
      label: '게시판',
      href: '/board',
      children: [
        { label: '게시판 홈', href: '/board' },
        ...BOARD_CATEGORIES.map(c => ({ label: c.label, href: `/board/${c.key}` })),
      ],
    },
    { label: '후원·참여', href: '/support' },
    { label: '문의', href: '/contact' },
  ]
}

/**
 * 열린 메뉴 패널이 화면 아래로 넘치지 않도록 남은 높이만큼만 차지하게 한다.
 * 패널이 시작하는 위치는 상단 바 노출 여부·스크롤 위치에 따라 달라지므로
 * CSS 만으로는 계산할 수 없어 직접 재서 넣는다.
 */
function useFitToViewport(open: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const panel = ref.current
    if (!open || !panel) return
    const fit = () => {
      panel.style.maxHeight = `${window.innerHeight - panel.getBoundingClientRect().top}px`
    }
    fit()
    window.addEventListener('resize', fit)
    window.addEventListener('orientationchange', fit)
    return () => {
      window.removeEventListener('resize', fit)
      window.removeEventListener('orientationchange', fit)
    }
  }, [open])
  return ref
}

export function Header({
  introPages = [],
  programPages = [],
  newsTags = [],
}: {
  introPages?: NavChild[]
  programPages?: NavChild[]
  newsTags?: NavChild[]
}) {
  const navItems = buildNavItems(introPages, programPages, newsTags)
  // 전체메뉴 상태는 TopBar·Footer의 '사이트맵' 버튼과 공유하기 위해 컨텍스트에서 가져온다.
  const {
    mobileOpen: menuOpen,
    setMobileOpen: setMenuOpen,
    desktopOpen: allMenuOpen,
    setDesktopOpen: setAllMenuOpen,
  } = useNavMenu()
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const pathname = usePathname()
  const navRef = useRef<HTMLElement>(null)
  /** 상위 메뉴를 마지막으로 누른 수단. Safari 의 click 이벤트에는 pointerType 이 없을 수 있어 따로 기억한다. */
  const pressedWith = useRef<string | null>(null)

  const isActive = (href: string) => {
    const base = href.split('?')[0]
    return pathname === base || pathname.startsWith(base + '/')
  }

  // 경로가 바뀌면 열려 있던 호버 서브메뉴를 닫는다. (전체메뉴는 Provider가 닫는다)
  const [prevPath, setPrevPath] = useState(pathname)
  if (pathname !== prevPath) {
    setPrevPath(pathname)
    setOpenMenu(null)
  }

  // 열린 서브메뉴는 바깥을 누르거나 ESC 키로 닫는다. (터치 기기에는 '마우스가 벗어남'이 없다)
  useEffect(() => {
    if (!openMenu) return
    const onPointerDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpenMenu(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [openMenu])

  /**
   * 메뉴(전체메뉴·모바일 메뉴)가 열려 있는 동안 ESC 키로 닫고 배경 스크롤을 막는다.
   *
   * 배경을 막지 않으면, 화면보다 긴 메뉴를 스크롤할 때 sticky 헤더 안에 있는
   * 메뉴 대신 뒤 본문이 먼저 끝까지 밀려 내려간다.
   */
  const overlayOpen = allMenuOpen || menuOpen
  useEffect(() => {
    if (!overlayOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setAllMenuOpen(false)
      setMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
    // setAllMenuOpen·setMenuOpen 은 안정적인 setState 디스패처이므로 deps 에서 제외한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overlayOpen])

  /**
   * 모바일 메뉴를 연 채 화면이 데스크톱 폭이 되면 패널은 CSS(xl:hidden)로 사라지는데
   * 상태는 열린 채라 배경 스크롤만 잠긴 상태로 남는다. 폭이 바뀌면 같이 닫는다.
   */
  useEffect(() => {
    if (!menuOpen) return
    const closeOnDesktop = () => {
      if (window.innerWidth >= DESKTOP_MIN_WIDTH) setMenuOpen(false)
    }
    window.addEventListener('resize', closeOnDesktop)
    return () => window.removeEventListener('resize', closeOnDesktop)
    // setMenuOpen 은 안정적인 setState 디스패처이므로 deps 에서 제외한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuOpen])

  const mobilePanelRef = useFitToViewport(menuOpen)
  const megaPanelRef = useFitToViewport(allMenuOpen)

  return (
    <header className="bg-white border-b-2 border-primary-darker sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-6 h-[76px] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/logo.svg" alt="아름다운생명사랑" width={514} height={88} className="h-12 w-auto" priority />
        </Link>

        <nav ref={navRef} className="hidden xl:flex items-stretch h-full">
          {navItems.map(item => {
            const active = isActive(item.href)
            const hasChildren = !!item.children?.length
            const isOpen = openMenu === item.href
            return (
              <div
                key={item.href}
                className="relative flex items-stretch"
                // 마우스일 때만 올려서 연다. 터치에서도 열면 iPad 가 '아직 올라가 있는 상태'로 기억해,
                // 하위 페이지로 이동한 뒤 같은 메뉴를 다시 탭할 때 펼쳐지지 않고 바로 이동해 버린다.
                onPointerEnter={e => {
                  if (e.pointerType === 'mouse' && hasChildren) setOpenMenu(item.href)
                }}
                onPointerLeave={e => {
                  if (e.pointerType === 'mouse') setOpenMenu(null)
                }}
              >
                <Link
                  href={item.href}
                  aria-expanded={hasChildren ? isOpen : undefined}
                  onPointerDown={e => {
                    pressedWith.current = e.pointerType
                  }}
                  onClick={e => {
                    const pointer = pressedWith.current
                    pressedWith.current = null
                    // 터치(펜 포함)로 누르면 이동하지 않고 하위 메뉴를 여닫는다. 마우스·키보드는 그대로 이동한다.
                    if (hasChildren && (pointer === 'touch' || pointer === 'pen')) {
                      e.preventDefault()
                      setOpenMenu(isOpen ? null : item.href)
                    } else {
                      setOpenMenu(null)
                    }
                  }}
                  className={`flex items-center gap-1 px-4 text-base font-semibold whitespace-nowrap border-b-2 -mb-[2px] transition-colors ${
                    active || isOpen
                      ? 'text-primary-darker border-primary-darker'
                      : 'text-gray-600 border-transparent'
                  }`}
                >
                  {item.label}
                  {hasChildren && (
                    <svg
                      className={`w-3 h-3 mt-0.5 opacity-60 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.39a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                    </svg>
                  )}
                </Link>

                {hasChildren && (
                  <div
                    className={`absolute left-0 top-full min-w-[190px] bg-white border border-gray-100 rounded-b-xl shadow-lg py-2 z-50 origin-top transition-all duration-150 ${
                      isOpen ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible -translate-y-1'
                    }`}
                  >
                    {item.children!.map(child => (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={() => setOpenMenu(null)}
                        className="block px-4 py-2.5 text-[15px] font-medium text-gray-600 hover:text-primary-darker hover:bg-primary-light/60 transition-colors"
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        <div className="hidden xl:flex items-center gap-2">
          <button
            type="button"
            className={`flex items-center justify-center w-11 h-11 rounded-lg border transition-colors ${
              allMenuOpen
                ? 'border-primary text-primary-darker bg-primary-light/40'
                : 'border-transparent text-gray-600 hover:text-primary-darker hover:bg-gray-50'
            }`}
            onClick={() => setAllMenuOpen(v => !v)}
            aria-label={allMenuOpen ? '전체메뉴 닫기' : '전체메뉴 열기'}
            aria-expanded={allMenuOpen}
          >
            {allMenuOpen ? (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
          <Link href="/support">
            <span className="inline-block bg-gradient-to-br from-primary to-primary-dark text-white font-bold px-6 py-3 rounded-lg text-base whitespace-nowrap hover:from-primary-dark hover:to-primary-darker transition-colors cursor-pointer">
              후원하기
            </span>
          </Link>
        </div>

        <button
          className="xl:hidden p-2 text-gray-600 rounded hover:bg-gray-50 transition-colors"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? '메뉴 닫기' : '메뉴 열기'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {menuOpen && (
        <div
          ref={mobilePanelRef}
          className="xl:hidden border-t border-gray-100 bg-white px-4 py-3 flex flex-col gap-1 overflow-y-auto overscroll-contain"
        >
          {navItems.map(item => {
            const active = isActive(item.href)
            return (
              <div key={item.href}>
                <Link
                  href={item.href}
                  className={`px-4 py-3 rounded text-base font-semibold transition-colors block ${
                    active ? 'text-primary-darker bg-primary-light' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </Link>
                {item.children?.length ? (
                  <div className="flex flex-col mt-0.5 mb-1 ml-3 border-l border-gray-100">
                    {item.children.map(child => (
                      <Link
                        key={child.href}
                        href={child.href}
                        className="pl-4 pr-3 py-2 text-sm font-medium text-gray-500 hover:text-primary-darker transition-colors"
                        onClick={() => setMenuOpen(false)}
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            )
          })}
          <div className="pt-2 pb-1">
            <Link href="/support" onClick={() => setMenuOpen(false)}>
              <span className="block bg-gradient-to-br from-primary to-primary-dark text-white font-bold px-5 py-3.5 rounded-lg text-base text-center cursor-pointer hover:from-primary-dark hover:to-primary-darker transition-colors">
                후원하기
              </span>
            </Link>
          </div>
        </div>
      )}

      {/* 전체메뉴 (메가메뉴) — 데스크톱 */}
      {allMenuOpen && (
        <>
          {/* 헤더 아래 영역 클릭 시 닫기 (투명) */}
          <div
            className="hidden xl:block fixed inset-0 top-[78px] z-40"
            onClick={() => setAllMenuOpen(false)}
            aria-hidden="true"
          />
          {/* 헤더 바로 아래로 펼쳐지는 패널 */}
          <div
            ref={megaPanelRef}
            className="hidden xl:block absolute top-full inset-x-0 z-50 bg-white border-t border-gray-100 shadow-xl overflow-y-auto overscroll-contain"
          >
            <div
              className="max-w-6xl mx-auto px-6 py-10 grid gap-x-6"
              style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
            >
              {navItems.map((item, idx) => (
                <div key={item.href} className={idx > 0 ? 'pl-6 border-l border-gray-100' : ''}>
                  <Link
                    href={item.href}
                    onClick={() => setAllMenuOpen(false)}
                    className={`block mb-5 text-lg font-bold transition-colors ${
                      isActive(item.href) ? 'text-primary-darker' : 'text-gray-800 hover:text-primary-darker'
                    }`}
                  >
                    {item.label}
                  </Link>
                  {item.children?.length ? (
                    <ul className="flex flex-col gap-1">
                      {item.children.map(child => (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            onClick={() => setAllMenuOpen(false)}
                            className="block py-1.5 text-[15px] text-gray-500 hover:text-primary-darker transition-colors"
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </header>
  )
}
