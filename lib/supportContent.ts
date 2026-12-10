// 후원·참여(/support) 페이지의 관리자 수정 문구. 비어 있거나 저장 전이면 기본 문구를 쓴다.
// 줄바꿈은 입력한 그대로 보여 준다(그 밖에는 화면 폭에 맞춰 단어 단위로 자연스럽게 바뀐다).

export interface SupportContent {
  /** 상단 배너 설명 */
  heroSubtitle: string
  /** 기부금영수증 카드 설명 */
  receiptDesc: string
  /** 기부금영수증 발급 유의사항. 비우면 표시하지 않는다. */
  receiptNotice: string
  /** 생명사랑후원신청 카드 설명 */
  donateDesc: string
  /** 자원봉사신청 카드 설명 */
  volunteerDesc: string
  /** 아래 '기부금공제 안내' 상자 본문 */
  taxNotice: string
}

export const DEFAULT_SUPPORT_CONTENT: SupportContent = {
  heroSubtitle: '아름다운생명사랑은 일반기부금단체로 지정된 공익법인으로 후원금에 대해 세액공제 혜택이 주어집니다.',
  receiptDesc: '연말정산·세액공제를 위한 기부금영수증을 온라인으로 조회·발급하실 수 있습니다.',
  receiptNotice: '',
  donateDesc: '정기후원·일시후원을 온라인으로 간편하게 신청하실 수 있습니다. 여러분의 후원이 생명을 살립니다.',
  volunteerDesc: '자원봉사 신청 기능을 준비하고 있습니다. 빠른 시일 내에 만나보실 수 있습니다.',
  taxNotice: [
    '아름다운생명사랑은 일반기부금단체로 지정되어 있는 공익법인입니다.',
    '',
    '연간 후원금 1천만원 이하는 15%, 초과분은 30% 세액공제율이 적용됩니다.',
    '공제한도는 개인(개인사업자 포함) 소득금액의 30%입니다.',
    '기부금 이월 공제 기간 : 10년',
  ].join('\n'),
}

export const SUPPORT_FIELDS: { key: keyof SupportContent; label: string; rows: number; hint?: string }[] = [
  { key: 'heroSubtitle', label: '상단 배너 설명', rows: 2 },
  { key: 'receiptDesc', label: '기부금영수증 카드 설명', rows: 2 },
  { key: 'receiptNotice', label: '기부금영수증 발급 유의사항', rows: 6, hint: '비우면 표시하지 않습니다. 카드 아래 별도 상자로 보입니다.' },
  { key: 'donateDesc', label: '생명사랑후원신청 카드 설명', rows: 2 },
  { key: 'volunteerDesc', label: '자원봉사신청 카드 설명', rows: 2 },
  { key: 'taxNotice', label: '기부금공제 안내', rows: 6 },
]

export const SUPPORT_TEXT_MAX = 2000

/** DB JSON 을 안전한 값으로. 없는 키는 기본 문구. receiptNotice 만 빈 값을 허용(=숨김). */
export function normalizeSupportContent(raw: unknown): SupportContent {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out = { ...DEFAULT_SUPPORT_CONTENT }
  for (const { key } of SUPPORT_FIELDS) {
    const v = r[key]
    if (typeof v !== 'string') continue
    const text = v.replace(/\r\n/g, '\n').trim().slice(0, SUPPORT_TEXT_MAX)
    if (text || key === 'receiptNotice') out[key] = text
  }
  return out
}
