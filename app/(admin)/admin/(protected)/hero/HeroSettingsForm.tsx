'use client'

import { useActionState, useState } from 'react'
import { updateHeroSettingsAction, type HeroSettingsFormState } from '../../hero-actions'
import {
  ANNIVERSARY_TOKEN,
  BADGE_MAX_LENGTH,
  TITLE_SCALE_OPTIONS,
  formatBadge,
  type HeroSettings,
} from '@/lib/heroSettings'

const inputClass =
  'w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors'

/** 색 고르기 + '기본 색' 체크. 체크하면 색을 저장하지 않고 사이트 기본 색을 쓴다. */
function ColorField({
  name,
  label,
  value,
  fallback,
}: {
  name: string
  label: string
  value: string | null
  /** 기본 색일 때 색상 칸에 보여 줄 색 */
  fallback: string
}) {
  const [useDefault, setUseDefault] = useState(value === null)
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 shrink-0 text-sm text-gray-600">{label}</span>
      <input
        type="color"
        name={name}
        defaultValue={value ?? fallback}
        disabled={useDefault}
        aria-label={`${label} 색`}
        className="h-9 w-12 cursor-pointer rounded border border-gray-200 bg-white disabled:cursor-not-allowed disabled:opacity-40"
      />
      <label className="flex items-center gap-1.5 text-sm text-gray-500">
        <input
          type="checkbox"
          name={`${name}Default`}
          checked={useDefault}
          onChange={e => setUseDefault(e.target.checked)}
        />
        기본 색
      </label>
    </div>
  )
}

export function HeroSettingsForm({ settings }: { settings: HeroSettings }) {
  const [state, formAction, pending] = useActionState<HeroSettingsFormState, FormData>(
    updateHeroSettingsAction,
    {},
  )
  const [badge, setBadge] = useState(settings.badge)
  const [foundedYear, setFoundedYear] = useState(String(settings.foundedYear))
  const year = new Date().getFullYear()
  const preview = formatBadge({ badge, foundedYear: Number(foundedYear) || year }, year).trim()

  return (
    <form action={formAction} className="bg-white rounded-xl border border-gray-100 p-4 space-y-4">
      <div>
        <label htmlFor="hero-badge" className="block text-sm font-bold text-gray-700 mb-1">
          제목 위 작은 문구
        </label>
        <input
          id="hero-badge"
          name="badge"
          type="text"
          maxLength={BADGE_MAX_LENGTH}
          value={badge}
          onChange={e => setBadge(e.target.value)}
          placeholder="비우면 문구를 표시하지 않습니다"
          className={inputClass}
        />
        <p className="mt-1 text-xs text-gray-400">
          <code className="px-1 rounded bg-gray-100">{ANNIVERSARY_TOKEN}</code> 는 창립 연도로 매년 자동 계산됩니다.
          {' '}미리보기: <span className="font-semibold text-gray-600">{preview || '(표시 안 함)'}</span>
        </p>
      </div>

      <div className="flex items-center gap-3">
        <label htmlFor="hero-founded" className="w-24 shrink-0 text-sm text-gray-600">
          창립 연도
        </label>
        <input
          id="hero-founded"
          name="foundedYear"
          type="number"
          min={1900}
          max={2100}
          value={foundedYear}
          onChange={e => setFoundedYear(e.target.value)}
          className={`${inputClass} max-w-[8rem]`}
        />
      </div>

      <div className="flex items-center gap-3">
        <label htmlFor="hero-scale" className="w-24 shrink-0 text-sm text-gray-600">
          제목 크기
        </label>
        <select id="hero-scale" name="titleScale" defaultValue={settings.titleScale} className={`${inputClass} max-w-[10rem]`}>
          {TITLE_SCALE_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <p className="-mt-2 text-xs text-gray-400">
        모바일에서는 제목이 화면에 맞게 자동으로 작아져, 입력한 줄 그대로 한 줄에 표시됩니다.
      </p>

      <div className="space-y-2">
        <ColorField name="titleColor" label="제목 색" value={settings.titleColor} fallback="#ffffff" />
        <ColorField name="subtitleColor" label="설명 문구 색" value={settings.subtitleColor} fallback="#e5e5e5" />
        <ColorField name="badgeColor" label="작은 문구 색" value={settings.badgeColor} fallback="#c2ecd6" />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary-dark transition-colors disabled:opacity-50"
        >
          {pending ? '저장 중…' : '설정 저장'}
        </button>
        {state.saved && !pending && <span className="text-sm text-emerald-600">저장했습니다. 홈 화면에 바로 반영됩니다.</span>}
        {state.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  )
}
