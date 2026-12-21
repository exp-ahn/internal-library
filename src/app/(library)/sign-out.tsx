'use client'

import { createAuthClient } from 'better-auth/react'
import { useState } from 'react'

const auth = createAuthClient()

export function SignOut() {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function signOut() {
    setBusy(true)
    setFailed(false)
    try {
      const result = await auth.signOut()
      if (result.error) {
        setFailed(true)
        return
      }
      window.location.assign('/login')
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button
        className="button secondary"
        type="button"
        onClick={signOut}
        disabled={busy}
      >
        로그아웃
      </button>
      {failed && (
        <span role="alert" className="form-error">
          로그아웃을 다시 시도해 주세요.
        </span>
      )}
    </>
  )
}
