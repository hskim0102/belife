import { NextRequest, NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { createComment, type Comment } from '@/lib/repositories/comments'
import { getCachedComments, commentsTag } from '@/lib/cache'
import { getPostById } from '@/lib/repositories/posts'
import { checkCommentInput } from '@/lib/botGuard'

/** 공개 응답에는 비밀번호(삭제용)와 작성자 이메일을 싣지 않는다. */
function toPublic({ id, post_id, author, content, created_at, updated_at }: Comment) {
  return { id, post_id, author, content, created_at, updated_at }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  try {
    const { postId } = await params
    const id = parseInt(postId)

    if (isNaN(id)) {
      return NextResponse.json({ error: '유효한 게시물 ID가 아닙니다.' }, { status: 400 })
    }

    // 글을 열 때마다 호출되므로 캐시한다(작성·삭제 시에만 비움).
    const comments = await getCachedComments(id)
    return NextResponse.json(comments.map(toPublic))
  } catch (error) {
    console.error('Failed to fetch comments:', error)
    return NextResponse.json({ error: '댓글을 불러올 수 없습니다.' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  try {
    const { postId } = await params
    const id = parseInt(postId)

    if (isNaN(id)) {
      return NextResponse.json({ error: '유효한 게시물 ID가 아닙니다.' }, { status: 400 })
    }

    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 400 })
    }

    // DB 를 조회하기 전에 숨김 입력칸·작성 시간·길이를 검사한다(스팸 봇이 DB 를 깨우지 않게).
    const problem = checkCommentInput(body)
    if (problem === 'bot') {
      return NextResponse.json({ error: '댓글을 작성할 수 없습니다.' }, { status: 400 })
    }
    if (problem) {
      return NextResponse.json({ error: problem }, { status: 400 })
    }
    const { author, email, content, password } = body as Record<string, string>

    // Post 존재 여부 확인
    const post = await getPostById(id)
    if (!post) {
      return NextResponse.json({ error: '게시물을 찾을 수 없습니다.' }, { status: 404 })
    }

    const comment = await createComment(
      id,
      author.trim(),
      email.trim(),
      content.trim(),
      password.trim()
    )
    if (!comment) {
      return NextResponse.json({ error: '댓글을 작성할 수 없습니다.' }, { status: 500 })
    }

    revalidateTag(commentsTag(id), { expire: 0 })
    return NextResponse.json(toPublic(comment), { status: 201 })
  } catch (error) {
    console.error('Failed to create comment:', error)
    return NextResponse.json({ error: '댓글을 작성할 수 없습니다.' }, { status: 500 })
  }
}
