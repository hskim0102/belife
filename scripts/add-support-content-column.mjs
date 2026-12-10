// site_settings 에 후원·참여 페이지 문구 칸(support_content JSONB)을 추가한다.
// 이미 있으면 아무것도 하지 않는다(IF NOT EXISTS). 기존 데이터는 건드리지 않는다.
//
// 사용법: node scripts/add-support-content-column.mjs
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import pg from 'pg'

const __dirname = dirname(fileURLToPath(import.meta.url))
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf-8').split('\n')) {
  const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*"?([^"\n]*)"?\s*$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
}

const db = new pg.Client({ connectionString: process.env.NEON_DATABASE_URL || process.env.DATABASE_URL })
await db.connect()
await db.query(`ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS support_content JSONB`)
const { rows } = await db.query(
  `SELECT column_name, data_type FROM information_schema.columns
    WHERE table_name = 'site_settings' AND column_name = 'support_content'`,
)
console.log(rows.length ? `완료: support_content (${rows[0].data_type})` : '실패: 칸이 보이지 않습니다')
await db.end()
