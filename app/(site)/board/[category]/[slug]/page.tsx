import { getCachedPostBySlug } from '@/lib/cache'
import { notFound } from 'next/navigation'
import { formatDate } from '@/lib/utils'
import { sanitizePostBody } from '@/lib/sanitize'
import { getBoardCategory, isBoardCategory } from '@/lib/boardCategories'
import { extractYouTubeId } from '@/lib/youtube'
import Link from 'next/link'
import type { Metadata } from 'next'
import { CommentSection } from '@/components/board/CommentSection'
import { YouTubeEmbed } from '@/components/board/YouTubeEmbed'
import { PageHero } from '@/components/ui/PageHero'

// 관리자 화면에서 고치면 revalidatePath·updateTag 로 즉시 갱신되므로, 시간 기반 재생성은 30일로 둔다.
// (글이 5,600개라 짧게 두면 크롤러가 돌 때마다 DB 가 깨어 무료 컴퓨트 한도를 넘긴다)
export const revalidate = 2592000 // 30일. 관리자 화면에서 고치면 즉시 갱신되므로 시간 만료는 안전망일 뿐이다.

// 빈 배열을 돌려줘야 처음 방문할 때 한 번 렌더한 뒤 캐시(ISR)된다. 없으면 요청마다 새로 렌더하는
// Dynamic 라우트가 되어, 크롤러가 글 5,600개를 돌 때마다 DB 를 깨웠다.
export function generateStaticParams() {
  return []
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const post = await getCachedPostBySlug(slug)
  if (!post) return {}
  return { title: post.title, description: post.excerpt ?? undefined }
}

export default async function BoardDetailPage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>
}) {
  const { category, slug } = await params
  if (!isBoardCategory(category)) notFound()
  const post = await getCachedPostBySlug(slug)
  // slug 는 유니크하지만, 카테고리 경로와 글의 실제 카테고리가 일치해야 정상 URL.
  if (!post || post.category !== category) notFound()
  const cat = getBoardCategory(category)!
  // 동영상 게시물은 본문에 넣은 유튜브 링크를 감지해 상단에 플레이어로 재생한다.
  const videoId = category === 'video' ? extractYouTubeId(post.body) : null

  return (
    <>
      <PageHero maxWidth="max-w-3xl">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white/20 text-white">
            {cat.label}
          </span>
          <span className="text-white/50 text-sm">{formatDate(post.publishedAt)}</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-black text-white leading-tight">{post.title}</h1>
      </PageHero>

      <div className="py-14 px-6">
        <div className="max-w-3xl mx-auto">
          {videoId && <YouTubeEmbed videoId={videoId} title={post.title} />}

          {post.body ? (
            <div
              className="prose prose-lg max-w-none prose-headings:font-black prose-p:text-gray-700 prose-p:leading-relaxed prose-img:rounded-xl prose-img:mx-auto"
              dangerouslySetInnerHTML={{ __html: sanitizePostBody(post.body) }}
            />
          ) : (
            <p className="text-gray-400">본문이 없습니다.</p>
          )}

          <CommentSection postId={post.id} />

          <div className="mt-14 pt-8 border-t border-gray-100">
            <Link
              href={`/board/${category}`}
              className="inline-flex items-center gap-2 text-primary font-bold text-sm hover:text-primary-dark transition-colors"
            >
              ← {cat.label} 목록으로
            </Link>
          </div>
        </div>
      </div>
    </>
  )
}
