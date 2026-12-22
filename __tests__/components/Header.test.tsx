import { beforeEach, describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Header } from '@/components/layout/Header'
import { NavMenuProvider } from '@/components/layout/NavMenuContext'

const nav = vi.hoisted(() => ({ pathname: '/' }))
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }))
// 실제 이동 대신 기본 동작이 막혔는지(defaultPrevented)만 본다.
vi.mock('next/link', () => ({ default: (props: React.ComponentProps<'a'>) => <a {...props} /> }))
vi.mock('next/image', () => ({
  default: ({ alt, ...props }: { alt: string; [k: string]: unknown }) => <img alt={alt} {...props} />,
}))

// Header 는 전체메뉴 컨텍스트를 사용하므로 Provider 로 감싸 렌더한다.
function renderHeader(props?: Parameters<typeof Header>[0]) {
  return render(
    <NavMenuProvider>
      <Header {...props} />
    </NavMenuProvider>,
  )
}

describe('Header', () => {
  it('renders all nav items', () => {
    renderHeader()
    expect(screen.getByText('아름다운생명사랑은')).toBeInTheDocument()
    expect(screen.getByText('사업 소개')).toBeInTheDocument()
    expect(screen.getByText('활동소식')).toBeInTheDocument()
    expect(screen.getByText('후원·참여')).toBeInTheDocument()
    expect(screen.getByText('문의')).toBeInTheDocument()
  })

  it('renders admin-registered menu pages as sub-menu items', () => {
    renderHeader({
      introPages: [{ label: '오시는 길', href: '/intro/page-abc' }],
      programPages: [{ label: '연간 보고서', href: '/programs/page-def' }],
    })
    // 데스크톱/모바일 메뉴 양쪽에 나타날 수 있으므로 존재 여부만 확인
    expect(screen.getAllByText('오시는 길').length).toBeGreaterThan(0)
    expect(screen.getAllByText('연간 보고서').length).toBeGreaterThan(0)
  })

  it('renders donation button', () => {
    renderHeader()
    const btns = screen.getAllByText('후원하기')
    expect(btns.length).toBeGreaterThan(0)
  })
})

describe('Header 하위 메뉴 열기 (데스크톱 폭)', () => {
  const programs = { programPages: [{ label: '방문진료', href: '/programs/visit' }] }
  const top = (name: string) => screen.getByRole('link', { name })
  const tap = (el: Element) => userEvent.pointer({ keys: '[TouchA]', target: el })
  const expanded = (name: string) => top(name).getAttribute('aria-expanded')

  beforeEach(() => {
    nav.pathname = '/'
  })

  it('터치: 탭하면 이동하지 않고 열리고, 다시 탭하면 닫힌다', async () => {
    renderHeader(programs)
    const clicks: boolean[] = []
    const onClick = (e: Event) => clicks.push(e.defaultPrevented)
    window.addEventListener('click', onClick)
    await tap(top('사업 소개'))
    expect(expanded('사업 소개')).toBe('true')
    await tap(top('사업 소개'))
    expect(expanded('사업 소개')).toBe('false')
    window.removeEventListener('click', onClick)
    expect(clicks).toEqual([true, true])
  })

  it('터치: 하위 페이지로 이동한 뒤 같은 메뉴를 다시 탭해도 열린다', async () => {
    const { rerender } = renderHeader(programs)
    await tap(top('사업 소개'))
    await tap(screen.getByText('방문진료'))
    nav.pathname = '/programs/visit'
    rerender(<NavMenuProvider><Header {...programs} /></NavMenuProvider>)
    expect(expanded('사업 소개')).toBe('false')
    await tap(top('사업 소개'))
    expect(expanded('사업 소개')).toBe('true')
  })

  it('터치: 다른 메뉴를 탭하면 바뀌고, 바깥을 탭하면 닫힌다', async () => {
    renderHeader(programs)
    await tap(top('사업 소개'))
    await tap(top('게시판'))
    expect(expanded('사업 소개')).toBe('false')
    expect(expanded('게시판')).toBe('true')
    await tap(document.body)
    expect(expanded('게시판')).toBe('false')
  })

  it('터치: 하위 메뉴가 없는 항목은 그대로 이동한다', async () => {
    renderHeader(programs)
    let prevented: boolean | null = null
    window.addEventListener('click', e => { prevented = e.defaultPrevented }, { once: true })
    await tap(top('문의'))
    expect(prevented).toBe(false)
  })

  it('마우스: 올리면 열리고 벗어나면 닫히며, 클릭하면 이동한다', async () => {
    renderHeader(programs)
    await userEvent.hover(top('사업 소개'))
    expect(expanded('사업 소개')).toBe('true')
    let prevented: boolean | null = null
    window.addEventListener('click', e => { prevented = e.defaultPrevented }, { once: true })
    await userEvent.click(top('사업 소개'))
    expect(prevented).toBe(false)
    await userEvent.hover(top('게시판'))
    await userEvent.unhover(top('게시판'))
    expect(expanded('게시판')).toBe('false')
  })

  it('ESC 로 닫힌다', async () => {
    renderHeader(programs)
    await tap(top('사업 소개'))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(expanded('사업 소개')).toBe('false')
  })

  it("'사업 소개' 하위 메뉴 첫 줄에 '전체 사업' 링크가 있다", () => {
    renderHeader(programs)
    expect(screen.getByText('전체 사업')).toHaveAttribute('href', '/programs')
  })
})
