'use client'

import { useActionState, type ReactNode } from 'react'

import type { FormState } from './form-state'

export function ActionForm({
  action,
  children,
  label,
}: {
  action: (previous: FormState, data: FormData) => Promise<FormState>
  children: ReactNode
  label: string
}) {
  const [state, formAction, pending] = useActionState(action, null)

  return (
    <form action={formAction} className="stack">
      {children}
      <button className="button" type="submit" disabled={pending}>
        {pending ? '처리 중…' : label}
      </button>
      {state && (
        <p
          role={state.ok ? 'status' : 'alert'}
          className={state.ok ? 'form-success' : 'form-error'}
        >
          {state.message}
        </p>
      )}
    </form>
  )
}
