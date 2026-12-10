import type { Metadata } from 'next'
import Link from 'next/link'
import { getSupportContent } from '@/lib/repositories/supportContent'
import { SupportContentForm } from './SupportContentForm'

export const metadata: Metadata = { title: '후원·참여 문구' }
export const dynamic = 'force-dynamic'

export default async function AdminSupportPage() {
  const content = await getSupportContent()
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-black text-gray-900">후원·참여 문구</h1>
        <p className="text-sm text-gray-400 mt-1">
          <Link href="/support" target="_blank" className="underline hover:text-primary">후원·참여 페이지</Link>
          의 설명 문구와 기부금영수증 유의사항을 고칩니다.
        </p>
      </div>
      <SupportContentForm content={content} />
    </div>
  )
}
