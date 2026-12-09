import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { PageHero } from '@/components/ui/PageHero'
import { getMenuPageBySlug } from '@/lib/repositories/menuPages'
import { sanitizePostBody } from '@/lib/sanitize'

// 관리자 화면에서 고치면 revalidatePath·updateTag 로 즉시 갱신되므로, 시간 기반 재생성은 길게 둔다.
export const revalidate = 2592000 // 30일. 관리자 화면에서 고치면 즉시 갱신되므로 시간 만료는 안전망일 뿐이다.

// 빈 배열을 돌려줘야 첫 방문 때 한 번 렌더한 뒤 캐시(ISR)된다. 없으면 요청마다 새로 렌더하며
// 매번 DB 를 조회했다(빌드 결과 ƒ).
export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const page = await getMenuPageBySlug(slug)
  if (!page || page.menu !== 'intro' || !page.published) return {}
  return { title: page.title }
}

export default async function IntroMenuPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = await getMenuPageBySlug(slug)
  if (!page || page.menu !== 'intro' || !page.published) notFound()

  return (
    <>
      <PageHero label="About" title={page.title} icon="🌸" maxWidth="max-w-3xl" />

      <div className="py-16 px-6">
        <div className="max-w-3xl mx-auto">
          {page.body ? (
            <div
              className="prose prose-lg max-w-none prose-headings:font-black prose-p:text-gray-700 prose-p:leading-relaxed prose-img:rounded-xl prose-img:mx-auto"
              dangerouslySetInnerHTML={{ __html: sanitizePostBody(page.body) }}
            />
          ) : (
            <p className="text-gray-400">본문이 없습니다.</p>
          )}
        </div>
      </div>
    </>
  )
}
