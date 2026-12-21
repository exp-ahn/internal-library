import 'server-only'

import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'

import { getAuth } from '@/server/auth'

export type Actor = { id: string; name: string; role: string | null }

export const getActor = cache(async (): Promise<Actor | null> => {
  const session = await getAuth().api.getSession({ headers: await headers() })
  if (!session || session.user.banned) return null

  const { id, name, role } = session.user
  return { id, name, role: role ?? null }
})

export function isOperator(actor: Actor) {
  return actor.role?.split(',').includes('operator') ?? false
}

export async function requireActor() {
  const actor = await getActor()
  if (!actor) redirect('/login')
  return actor
}

export async function requireOperator() {
  const actor = await requireActor()
  if (!isOperator(actor)) notFound()
  return actor
}
