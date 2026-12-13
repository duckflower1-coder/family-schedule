import { headers } from 'next/headers'
import Members from './Members'

export const dynamic = 'force-dynamic'

export default async function MembersPage() {
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? ''
  const proto = h.get('x-forwarded-proto') ?? 'https'
  const token = process.env.FEED_TOKEN
  const feedUrl = token ? `${proto}://${host}/api/feed/${token}` : ''
  return <Members feedUrl={feedUrl} />
}
