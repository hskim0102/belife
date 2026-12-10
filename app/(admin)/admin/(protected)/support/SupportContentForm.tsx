'use client'

import { useActionState } from 'react'
import { updateSupportContentAction, type SupportFormState } from '../../support-actions'
import { SUPPORT_FIELDS, SUPPORT_TEXT_MAX, type SupportContent } from '@/lib/supportContent'

export function SupportContentForm({ content }: { content: SupportContent }) {
  const [state, formAction, pending] = useActionState<SupportFormState, FormData>(updateSupportContentAction, {})

  return (
    <form action={formAction} className="bg-white rounded-xl border border-gray-100 p-5 space-y-5 max-w-3xl">
      {SUPPORT_FIELDS.map(f => (
        <div key={f.key}>
          <label htmlFor={`support-${f.key}`} className="block text-sm font-bold text-gray-700 mb-1">
            {f.label}
          </label>
          <textarea
            id={`support-${f.key}`}
            name={f.key}
            rows={f.rows}
            maxLength={SUPPORT_TEXT_MAX}
            defaultValue={content[f.key]}
            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm leading-relaxed focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors resize-y"
          />
          {f.hint && <p className="mt-1 text-xs text-gray-400">{f.hint}</p>}
        </div>
      ))}
      <p className="text-xs text-gray-400">
        엔터로 넣은 줄바꿈은 그대로 보이고, 그 밖에는 화면 폭에 맞춰 단어 단위로 자연스럽게 줄이 바뀝니다.
        유의사항을 제외한 칸을 비우면 기본 문구로 돌아갑니다.
      </p>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="px-5 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary-dark transition-colors disabled:opacity-50"
        >
          {pending ? '저장 중…' : '저장'}
        </button>
        {state.saved && !pending && <span className="text-sm text-emerald-600">저장했습니다. 후원·참여 페이지에 바로 반영됩니다.</span>}
        {state.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  )
}
