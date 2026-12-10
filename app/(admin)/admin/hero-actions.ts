'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { isAuthenticated } from '@/lib/auth'
import { uploadHeroImage, deleteHeroImage, UploadError } from '@/lib/blob'
import {
  createHeroSlide,
  deleteHeroSlide,
  getHeroSlideById,
  setHeroSlidePublished,
  moveHeroSlide,
  updateHeroSlideText,
} from '@/lib/repositories/heroSlides'
import type { FormState } from './actions'
import { updateHeroSettings } from '@/lib/repositories/heroSettings'
import { BADGE_MAX_LENGTH, normalizeColor, normalizeHeroSettings } from '@/lib/heroSettings'

async function requireAuth(): Promise<void> {
  if (!(await isAuthenticated())) {
    redirect('/admin/login')
  }
}

function refreshHero(): void {
  revalidatePath('/admin/hero')
  revalidatePath('/', 'page')
}

export async function uploadHeroSlideAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAuth()

  const file = formData.get('image')
  const alt = String(formData.get('alt') ?? '').trim()
  const title = String(formData.get('title') ?? '').trim()
  const subtitle = String(formData.get('subtitle') ?? '').trim()

  if (!(file instanceof File)) {
    return { error: '이미지 파일을 선택해 주세요.' }
  }

  let uploaded
  try {
    uploaded = await uploadHeroImage(file)
  } catch (err) {
    if (err instanceof UploadError) return { error: err.message }
    return { error: '이미지 업로드 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' }
  }

  await createHeroSlide({
    imageUrl: uploaded.url,
    alt: alt || '메인 배너 이미지',
    title: title || null,
    subtitle: subtitle || null,
    blobPathname: uploaded.pathname,
  })

  refreshHero()
  redirect('/admin/hero')
}

/** 기존 슬라이드의 메인 문구(제목·설명)·대체 텍스트 수정 */
export async function updateHeroSlideTextAction(formData: FormData): Promise<void> {
  await requireAuth()
  const id = Number(formData.get('id'))
  if (Number.isInteger(id) && id > 0) {
    await updateHeroSlideText(id, {
      title: String(formData.get('title') ?? ''),
      subtitle: String(formData.get('subtitle') ?? ''),
      alt: String(formData.get('alt') ?? ''),
    })
    refreshHero()
  }
  redirect('/admin/hero')
}

export async function deleteHeroSlideAction(formData: FormData): Promise<void> {
  await requireAuth()
  const id = Number(formData.get('id'))
  if (Number.isInteger(id) && id > 0) {
    const slide = await getHeroSlideById(id)
    await deleteHeroSlide(id)
    if (slide) await deleteHeroImage(slide.blobPathname)
    refreshHero()
  }
  redirect('/admin/hero')
}

export async function toggleHeroSlideAction(formData: FormData): Promise<void> {
  await requireAuth()
  const id = Number(formData.get('id'))
  const published = formData.get('published') === 'true'
  if (Number.isInteger(id) && id > 0) {
    await setHeroSlidePublished(id, published)
    refreshHero()
  }
  redirect('/admin/hero')
}

export async function moveHeroSlideAction(formData: FormData): Promise<void> {
  await requireAuth()
  const id = Number(formData.get('id'))
  const direction = formData.get('direction') === 'up' ? 'up' : 'down'
  if (Number.isInteger(id) && id > 0) {
    await moveHeroSlide(id, direction)
    refreshHero()
  }
  redirect('/admin/hero')
}

export interface HeroSettingsFormState {
  error?: string
  saved?: boolean
}

/** 배너 공통 설정(위쪽 문구·창립 연도·제목 크기·글씨 색) 저장 */
export async function updateHeroSettingsAction(
  _prev: HeroSettingsFormState,
  formData: FormData,
): Promise<HeroSettingsFormState> {
  await requireAuth()

  const badge = String(formData.get('badge') ?? '').trim()
  if (badge.length > BADGE_MAX_LENGTH) return { error: `위쪽 문구는 ${BADGE_MAX_LENGTH}자 이내로 입력해 주세요.` }
  const foundedYear = Number(formData.get('foundedYear'))
  if (!Number.isInteger(foundedYear) || foundedYear < 1900 || foundedYear > 2100) {
    return { error: '창립 연도를 올바르게 입력해 주세요.' }
  }
  // '기본 색' 을 체크하면 색을 저장하지 않는다(null = 기본).
  const color = (name: string) => (formData.get(`${name}Default`) ? null : normalizeColor(formData.get(name)))

  await updateHeroSettings(
    normalizeHeroSettings({
      badge,
      foundedYear,
      titleScale: Number(formData.get('titleScale')),
      titleColor: color('titleColor'),
      subtitleColor: color('subtitleColor'),
      badgeColor: color('badgeColor'),
    }),
  )
  refreshHero()
  return { saved: true }
}
