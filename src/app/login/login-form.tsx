'use client'

import { createAuthClient } from 'better-auth/react'
import { useState, type FormEvent } from 'react'

const auth = createAuthClient()

export function LoginForm() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const data = new FormData(event.currentTarget)

    try {
      const result = await auth.signIn.email({
        email: String(data.get('email')).trim().toLowerCase(),
        password: String(data.get('password')),
      })
      if (result.error) {
        setError('로그인할 수 없습니다. 이메일과 비밀번호를 확인해 주세요.')
        return
      }
      window.location.assign('/books')
    } catch {
      setError('로그인 연결에 실패했습니다. 잠시 후 다시 시도해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={signIn} className="stack">
      <label className="field">
        <span>업무 이메일</span>
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label className="field">
        <span>비밀번호</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      <button className="button" type="submit" disabled={busy}>
        {busy ? '로그인 중…' : '로그인'}
      </button>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </form>
  )
}
