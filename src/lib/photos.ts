/**
 * User photos (Users.Image). Creator gives the image field as `<img src = "https://…">` (a linked Zoho photo, set by
 * Bulk_Update.Update_User_Photo_Link) or as a file path. The widget keeps one photo per person name so every avatar
 * (Home cards, time log, header) can show it; people without a photo keep their initials.
 */
const byName = new Map<string, string>()

/** The image URL inside a Creator image-field value ('' when there is none) */
export function photoUrl(raw: unknown): string {
  const v = typeof raw === 'string' ? raw.trim() : ''
  if (!v) return ''
  const src = /^https?:\/\//i.test(v) ? v : (/src\s*=\s*["']([^"']+)["']/i.exec(v)?.[1] ?? (v.startsWith('/') ? v : ''))
  if (!src) return ''
  const url = src.replace(/&amp;/g, '&')
  if (/^https:\/\//i.test(url)) return url
  return url.startsWith('/') ? `https://creator.zoho.com${url}` : ''
}

const key = (name: string) => name.trim().toLowerCase()

export function rememberPhoto(name: unknown, raw: unknown) {
  const n = typeof name === 'string' ? key(name) : ''
  const url = photoUrl(raw)
  if (n && url) byName.set(n, url)
}

export const photoOf = (name: string) => byName.get(key(name)) ?? ''
