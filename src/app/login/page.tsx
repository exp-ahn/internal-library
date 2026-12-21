import type { Metadata } from 'next'

import { LoginForm } from './login-form'
import styles from './login.module.css'

export const metadata: Metadata = { title: '로그인' }

export default function LoginPage() {
  return (
    <main id="main-content" className={styles.layout}>
      <section className={styles.intro}>
        <span className="wordmark">
          <span className="mark" aria-hidden="true">
            書
          </span>{' '}
          사내 도서관
        </span>
        <div className="stack">
          <h1>
            함께 쓰는
            <br />
            우리의 책장
          </h1>
          <p>소장 도서를 찾고 내 대출과 반납 예정일을 확인하세요.</p>
        </div>
      </section>
      <section className={styles.form} aria-labelledby="login-title">
        <div className="stack">
          <h2 id="login-title">로그인</h2>
          <p className="muted">발급받은 업무 이메일 계정을 사용하세요.</p>
          <LoginForm />
        </div>
      </section>
    </main>
  )
}
