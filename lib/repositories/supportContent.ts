import 'server-only'
import { query, queryOne } from '@/lib/db'
import { DEFAULT_SUPPORT_CONTENT, normalizeSupportContent, type SupportContent } from '@/lib/supportContent'

function isMissingColumn(err: unknown): boolean {
  const code = typeof err === 'object' && err !== null ? (err as { code?: string }).code : undefined
  return code === '42P01' || code === '42703'
}

export async function getSupportContent(): Promise<SupportContent> {
  try {
    const row = await queryOne<{ support_content: unknown }>(
      `SELECT support_content FROM site_settings WHERE id = 1 LIMIT 1`,
    )
    return row?.support_content ? normalizeSupportContent(row.support_content) : DEFAULT_SUPPORT_CONTENT
  } catch (err) {
    if (isMissingColumn(err)) return DEFAULT_SUPPORT_CONTENT
    throw err
  }
}

export async function updateSupportContent(content: SupportContent): Promise<void> {
  await query(
    `INSERT INTO site_settings (id, support_content) VALUES (1, $1::jsonb)
       ON CONFLICT (id) DO UPDATE SET support_content = EXCLUDED.support_content`,
    [JSON.stringify(normalizeSupportContent(content))],
  )
}
