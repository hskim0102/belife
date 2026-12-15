import type { MetadataRoute } from 'next'

/**
 * 웹 앱 매니페스트. Android 크롬은 북마크·홈 화면 아이콘을 여기 적힌 큰 아이콘에서 가져온다.
 * (iPhone 사파리는 app/apple-icon.png, 브라우저 탭은 app/favicon.ico·app/icon.png 를 쓴다)
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '아름다운생명사랑',
    short_name: '아름다운생명사랑',
    description: '생명을 사랑하는 의료복지단체 아름다운생명사랑',
    start_url: '/',
    display: 'browser',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
