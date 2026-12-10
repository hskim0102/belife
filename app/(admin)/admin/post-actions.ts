'use server'

import { revalidatePath, updateTag } from 'next/cache'
import { CACHE_TAGS, postTag } from '@/lib/cache'
import { redirect } from 'next/navigation'
import { isAuthenticated } from '@/lib/auth'
import { createPost, updatePost, deletePost, getPostById, type PostInput } from '@/lib/repositories/posts'
import { sanitizePostBody } from '@/lib/sanitize'
import type { Post } from '@/lib/types'
import { isPostCategory } from '@/lib/boardCategories'
import type { FormState } from './actions'

/**
 * 저장할 수 있는 분류: 게시판 전체(boardCategories) + 활동소식.
 * 예전에는 목록을 따로 적어 두어 사무국(office)·자료실(archive)이 빠져 있었고, 목록에 없는 값은
 * 말없이 공지사항으로 바뀌었다. 그래서 사무국 글이 공지사항(누구나 열람)으로 올라갔다.
 * 이제 게시판 정의 하나만 따르고, 모르는 값은 저장하지 않고 오류로 돌려준다.
 */
function parseCategory(value: FormDataEntryValue | null): Post['category'] | null {
  const v = String(value ?? '')
  return isPostCategory(v) ? v : null
}

function plainText(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
}

function parseInput(formData: FormData): (PostInput & { category: Post['category'] }) | { error: string } {
  const title = String(formData.get('title') ?? '').trim()
  const category = parseCategory(formData.get('category'))
  if (!category) return { error: '게시판 분류를 다시 선택해 주세요.' }
  const rawBody = String(formData.get('body') ?? '')
  const body = sanitizePostBody(rawBody)
  const publishedAt = String(formData.get('publishedAt') ?? '').trim()

  if (!title) return { error: '제목을 입력해 주세요.' }
  if (title.length > 255) return { error: '제목은 255자 이내로 입력해 주세요.' }

  const text = plainText(body)
  const hasImage = /<img/i.test(body)
  if (!text && !hasImage) return { error: '내용을 입력해 주세요.' }
  if (!/^\d{4}-\d{2}-\d{2}/.test(publishedAt)) return { error: '발행일을 선택해 주세요.' }

  // 태그(쉼표 구분, 선택)
  const tags = String(formData.get('tags') ?? '')
    .split(',')
    .map(t => t.trim())
    .filter(Boolean)

  // 썸네일: 입력값 우선, 없으면 본문 첫 이미지 자동
  const thumbInput = String(formData.get('thumbnail') ?? '').trim()
  let thumbnail: string | null = thumbInput || null
  if (!thumbnail) {
    const m = body.match(/<img[^>]+src="([^"]+)"/i)
    thumbnail = m ? m[1] : null
  }

  // 요약: 입력값 우선, 없으면 본문 텍스트 160자 자동
  const excerptInput = String(formData.get('excerpt') ?? '').trim()
  const excerpt = excerptInput || text.slice(0, 160) || null

  return { category, title, body, thumbnail, excerpt, publishedAt, tags }
}

async function requireAuth(): Promise<void> {
  if (!(await isAuthenticated())) redirect('/admin/login')
}

/** 활동소식은 소식 관리(/admin/news), 그 외는 게시판 글 관리(/admin/posts)로 이동. */
function adminPath(category: Post['category']): string {
  return category === 'activity' ? '/admin/news' : '/admin/posts'
}

/** 게시글 변경 시 영향받는 공개 경로 + 관리 경로 재검증 */
function refresh(category: Post['category'], slug?: string): void {
  // 목록·분류 캐시와 이 글의 상세 캐시(lib/cache.ts)
  updateTag(CACHE_TAGS.posts)
  if (slug) updateTag(postTag(slug))
  revalidatePath('/admin/posts')
  revalidatePath('/admin/news')
  revalidatePath('/', 'page')
  if (category === 'activity') {
    revalidatePath('/news')
    if (slug) revalidatePath(`/news/${slug}`)
  } else {
    revalidatePath('/board')
    revalidatePath(`/board/${category}`)
    if (slug) revalidatePath(`/board/${category}/${slug}`)
  }
}

export async function createPostAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAuth()
  const parsed = parseInput(formData)
  if ('error' in parsed) return parsed

  const post = await createPost(parsed)
  refresh(post.category, post.slug)
  redirect(adminPath(post.category))
}

export async function updatePostAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAuth()
  const id = Number(formData.get('id'))
  if (!Number.isInteger(id) || id <= 0) return { error: '잘못된 게시물입니다.' }

  const parsed = parseInput(formData)
  if ('error' in parsed) return parsed

  const before = await getPostById(id)
  if (!before) return { error: '존재하지 않는 게시물입니다.' }

  const updated = await updatePost(id, parsed)
  if (!updated) return { error: '존재하지 않는 게시물입니다.' }

  // 분류를 바꾸면 주소(slug)도 새 분류로 바뀐다. 예전 주소의 캐시(공개 페이지·글 데이터)를
  // 함께 비워야 공지사항 → 사무국으로 옮긴 글이 예전 공개 주소에 남지 않는다.
  if (before.category !== updated.category || before.slug !== updated.slug) {
    refresh(before.category, before.slug)
  }
  refresh(updated.category, updated.slug)
  redirect(adminPath(updated.category))
}

export async function deletePostAction(formData: FormData): Promise<void> {
  await requireAuth()
  const id = Number(formData.get('id'))
  let category: Post['category'] | undefined
  if (Number.isInteger(id) && id > 0) {
    const post = await getPostById(id)
    category = post?.category
    await deletePost(id)
    if (post) refresh(post.category, post.slug)
  }
  redirect(category ? adminPath(category) : '/admin/posts')
}
