import 'server-only'
import { query, queryOne } from '@/lib/db'
import { DEFAULT_HERO_SETTINGS, normalizeHeroSettings, type HeroSettings } from '@/lib/heroSettings'

/** 마이그레이션 미적용(컬럼 없음) 시 기본값으로 폴백해 홈 화면을 막지 않는다. */
function isMissingColumn(err: unknown): boolean {
  const code = typeof err === 'object' && err !== null ? (err as { code?: string }).code : undefined
  return code === '42P01' || code === '42703'
}

export async function getHeroSettings(): Promise<HeroSettings> {
  try {
    const row = await queryOne<{ hero_settings: unknown }>(
      `SELECT hero_settings FROM site_settings WHERE id = 1 LIMIT 1`,
    )
    return row?.hero_settings ? normalizeHeroSettings(row.hero_settings) : DEFAULT_HERO_SETTINGS
  } catch (err) {
    if (isMissingColumn(err)) return DEFAULT_HERO_SETTINGS
    throw err
  }
}

export async function updateHeroSettings(settings: HeroSettings): Promise<void> {
  await query(
    `INSERT INTO site_settings (id, hero_settings) VALUES (1, $1::jsonb)
       ON CONFLICT (id) DO UPDATE SET hero_settings = EXCLUDED.hero_settings`,
    [JSON.stringify(normalizeHeroSettings(settings))],
  )
}
