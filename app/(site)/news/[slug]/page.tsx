import { getCachedPostBySlug } from '@/lib/cache'
import { notFound } from 'next/navigation'
import { formatDate, getCategoryLabel } from '@/lib/utils'
import { sanitizePostBody } from '@/lib/sanitize'
import Link from 'next/link'
import type { Metadata } from 'next'
import { PageHero } from '@/components/ui/PageHero'

// 글이 수천 건이라 빌드 타임 전체 정적 생성 대신 ISR(첫 요청 시 생성 후 캐시).
// 관리자 화면에서 고치면 revalidatePath·updateTag 로 즉시 갱신되므로, 시간 기반 재생성은 30일로 둔다.
// (글이 5,600개라 짧게 두면 크롤러가 돌 때마다 DB 가 깨어 무료 컴퓨트 한도를 넘긴다)
export const revalidate = 2592000 // 30일. 관리자 화면에서 고치면 즉시 갱신되므로 시간 만료는 안전망일 뿐이다.

// 빈 배열을 돌려줘야 처음 방문할 때 한 번 렌더한 뒤 캐시(ISR)된다. 없으면 요청마다 새로 렌더하는
// Dynamic 라우트가 되어, 크롤러가 글 5,600개를 돌 때마다 DB 를 깨웠다.
export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const post = await getCachedPostBySlug(slug)
  if (!post) return {}
  return { title: post.title, description: post.excerpt ?? undefined }
}

const categoryColors: Record<string, string> = {
  notice: 'bg-green-100 text-green-700',
  news: 'bg-emerald-100 text-emerald-700',
  event: 'bg-purple-100 text-purple-700',
}

export default async function NewsDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getCachedPostBySlug(slug)
  // /news 는 활동소식 전용. 게시판 글(공지·사진 등)은 /board 경로에서만 노출.
  if (!post || post.category !== 'activity') notFound()

  return (
    <>
      <PageHero maxWidth="max-w-3xl">
        <div className="flex items-center gap-2 mb-4">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${categoryColors[post.category] ?? 'bg-white/20 text-white'}`}>
            {getCategoryLabel(post.category)}
          </span>
          <span className="text-white/50 text-sm">{formatDate(post.publishedAt)}</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-black text-white leading-tight">{post.title}</h1>
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {post.tags.map(tag => (
              <span key={tag} className="text-xs font-semibold text-white bg-white/15 px-2.5 py-1 rounded-full">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </PageHero>

      <div className="py-14 px-6">
        <div className="max-w-3xl mx-auto">
          {post.body && (
            <div
              className="prose prose-lg max-w-none prose-headings:font-black prose-p:text-gray-700 prose-p:leading-relaxed prose-img:rounded-xl prose-img:mx-auto"
              dangerouslySetInnerHTML={{ __html: sanitizePostBody(post.body) }}
            />
          )}
          <div className="mt-14 pt-8 border-t border-gray-100">
            <Link href="/news" className="inline-flex items-center gap-2 text-primary font-bold text-sm hover:text-primary-dark transition-colors">
              ← 목록으로 돌아가기
            </Link>
          </div>
        </div>
      </div>
    </>
  )
}
