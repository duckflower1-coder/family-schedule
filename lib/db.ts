import { createClient } from '@supabase/supabase-js'
import type { FamilyEvent, Member } from './types'

function client() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_KEY
  if (!url || !key) throw new Error('SUPABASE_URL / SUPABASE_KEY 환경변수가 없습니다')
  return createClient(url, key, { auth: { persistSession: false } })
}

const secret = () => process.env.FS_API_SECRET ?? ''

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await client().rpc(fn, { p_secret: secret(), ...args })
  if (error) throw new Error(error.message)
  return data as T
}

export const getAll = () => rpc<{ members: Member[]; events: FamilyEvent[] }>('fs_get_all', {})
export const saveMember = (p: Partial<Member>) => rpc<string>('fs_save_member', { p })
export const deleteMember = (id: string) => rpc<void>('fs_delete_member', { p_id: id })
export const saveEvent = (p: Partial<FamilyEvent>) => rpc<string>('fs_save_event', { p })
export const deleteEvent = (id: string) => rpc<void>('fs_delete_event', { p_id: id })
