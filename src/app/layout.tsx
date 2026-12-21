import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import './globals.css'

export const metadata: Metadata = {
  title: { default: '사내 도서관', template: '%s · 사내 도서관' },
  description: '임직원 도서 검색과 대출 관리',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <a className="skip-link" href="#main-content">
          본문으로 이동
        </a>
        {children}
      </body>
    </html>
  )
}
