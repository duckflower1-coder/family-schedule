export const AUTH_COOKIE = 'fs_auth'

export async function authToken(): Promise<string> {
  const raw = `${process.env.FAMILY_PASSCODE ?? ''}:${process.env.FS_API_SECRET ?? ''}`
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}
