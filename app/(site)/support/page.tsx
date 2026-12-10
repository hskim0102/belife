// app/support/page.tsx
import type { Metadata } from 'next'
import { PageHero } from '@/components/ui/PageHero'
import { getSupportContent } from '@/lib/repositories/supportContent'

export const metadata: Metadata = { title: '후원·참여' }

// 관리자 화면에서 고치면 revalidatePath·updateTag 로 즉시 갱신되므로, 시간 기반 재생성은 길게 둔다.
export const revalidate = 2592000 // 30일. 관리자 화면에서 고치면 즉시 갱신되므로 시간 만료는 안전망일 뿐이다.

export default async function SupportPage() {
  // 문구는 관리자 화면(후원·참여 문구)에서 고친다. 저장하면 이 페이지를 즉시 다시 만든다.
  const text = await getSupportContent()

  return (
    <>
      <PageHero
        label="Support"
        title="후원·참여"
        subtitle={<span className="whitespace-pre-line">{text.heroSubtitle}</span>}
        icon="❤️"
        maxWidth="max-w-5xl"
      />

      <div className="py-16 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-3 gap-6 mb-12 items-stretch">
            {/* 기부금영수증 */}
            <a
              id="receipt"
              href="https://mygive.bankcms.co.kr/mygive/main.do?uid=2688&is_receipt=y"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col bg-gray-50 rounded-2xl p-8 border border-gray-100 hover:border-primary-lighter hover:bg-primary-light transition-colors scroll-mt-28"
            >
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mb-5 text-2xl shadow-sm border border-gray-100">
                🧾
              </div>
              <h2 className="text-xl font-black text-gray-800 mb-3">기부금영수증</h2>
              <p className="text-sm text-gray-600 leading-relaxed mb-6 flex-1 whitespace-pre-line">
                {text.receiptDesc}
              </p>
              <span className="inline-flex items-center gap-1 font-bold text-sm text-primary-dark group-hover:gap-2 transition-all">
                영수증 조회하기 →
              </span>
            </a>

            {/* 생명사랑후원신청 (대표) */}
            <a
              href="https://www.mygive.co.kr/mygive/main.do?uid=2688"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col bg-gradient-to-br from-primary-dark to-primary-darker text-white rounded-2xl p-8 hover:from-primary hover:to-primary-dark transition-colors shadow-sm"
            >
              <div className="w-12 h-12 bg-white/15 rounded-xl flex items-center justify-center mb-5 text-2xl">
                💚
              </div>
              <h2 className="text-xl font-black mb-3">생명사랑후원신청</h2>
              <p className="text-sm text-white/80 leading-relaxed mb-6 flex-1 whitespace-pre-line">
                {text.donateDesc}
              </p>
              <span className="inline-flex items-center gap-1 font-bold text-sm group-hover:gap-2 transition-all">
                후원 신청하기 →
              </span>
            </a>

            {/* 자원봉사신청 (준비중) */}
            <div id="volunteer" className="relative flex flex-col bg-gray-50 rounded-2xl p-8 border border-gray-100 scroll-mt-28">
              <span className="absolute top-6 right-6 text-xs font-bold bg-gray-200 text-gray-500 px-2.5 py-1 rounded-full">
                준비중
              </span>
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mb-5 text-2xl shadow-sm border border-gray-100">
                🤝
              </div>
              <h2 className="text-xl font-black text-gray-400 mb-3">자원봉사신청</h2>
              <p className="text-sm text-gray-400 leading-relaxed mb-6 flex-1 whitespace-pre-line">
                {text.volunteerDesc}
              </p>
              <span className="inline-flex items-center gap-1 font-bold text-sm text-gray-400">
                준비중입니다
              </span>
            </div>
          </div>

          {text.receiptNotice && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 text-sm text-gray-700 leading-relaxed mb-6">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">🧾</span>
                <p className="font-bold text-gray-800">기부금영수증 발급 유의사항</p>
              </div>
              <p className="whitespace-pre-line">{text.receiptNotice}</p>
            </div>
          )}

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-sm text-gray-700 leading-relaxed">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-amber-600 text-lg">ℹ</span>
              <p className="font-bold text-gray-800">기부금공제 안내</p>
            </div>
            <p className="whitespace-pre-line">{text.taxNotice}</p>
          </div>
        </div>
      </div>
    </>
  )
}
