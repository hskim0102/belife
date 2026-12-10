'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { isAuthenticated } from '@/lib/auth'
import { updateSupportContent } from '@/lib/repositories/supportContent'
import { SUPPORT_FIELDS, SUPPORT_TEXT_MAX, normalizeSupportContent } from '@/lib/supportContent'

export interface SupportFormState {
  error?: string
  saved?: boolean
}

export async function updateSupportContentAction(
  _prev: SupportFormState,
  formData: FormData,
): Promise<SupportFormState> {
  if (!(await isAuthenticated())) redirect('/admin/login')

  const raw: Record<string, string> = {}
  for (const { key, label } of SUPPORT_FIELDS) {
    const v = String(formData.get(key) ?? '')
    if (v.length > SUPPORT_TEXT_MAX) return { error: `${label}은(는) ${SUPPORT_TEXT_MAX}자 이내로 입력해 주세요.` }
    raw[key] = v
  }
  await updateSupportContent(normalizeSupportContent(raw))
  revalidatePath('/support')
  revalidatePath('/admin/support')
  return { saved: true }
}
