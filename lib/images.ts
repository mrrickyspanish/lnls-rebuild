/**
 * Images through Next's image optimizer (/_next/image), which resizes and
 * re-encodes (WebP) per screen and keeps the result for a month
 * (next.config.js minimumCacheTTL).
 *
 * Why everything goes through here: a picture loaded straight from Supabase
 * storage is downloaded from Supabase by every visitor, at full size, and
 * Supabase's free plan allows only 5 GB of that a month. In December 2026
 * the site went over and the project was restricted. Through the optimizer,
 * Supabase is asked for each picture about once a month, not once a visitor.
 *
 * Only for hosts the optimizer is allowed to fetch (next.config.js
 * remotePatterns): our own /uploads and this site's Supabase storage.
 * Anything else is returned as-is, so an image from an unlisted host still
 * shows. Widths must be in Next's deviceSizes or imageSizes.
 */
import { getSiteUrl } from '@/lib/site'

/**
 * Storage hosts this site has used before. Stories saved back then still
 * hold picture addresses on these hosts; they are read as if they were on
 * the current project (same bucket, same paths). Add the old host here when
 * the database moves, and keep next.config.js LEGACY_STORAGE_HOSTS the same.
 */
export const LEGACY_STORAGE_HOSTS = ['rqbrshlalcscpvdtmxvc.supabase.co']

const PUBLIC_PREFIX = '/storage/v1/object/public/'
const DEFAULT_BUCKET = 'Article Images'

function hostOf(url: string | undefined) {
  if (!url) return null
  try {
    return new URL(url).hostname
  } catch {
    return null
  }
}

/** The Supabase project this deployment reads and writes (from the env setting). */
export function storageHost(): string {
  return hostOf(process.env.NEXT_PUBLIC_SUPABASE_URL) ?? LEGACY_STORAGE_HOSTS[0]
}

/** Public address of a file in the article images bucket, e.g. `articles/cover_123.png`. */
export function storagePublicUrl(path: string, bucket = DEFAULT_BUCKET) {
  const clean = path.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/')
  return `https://${storageHost()}${PUBLIC_PREFIX}${encodeURIComponent(bucket)}/${clean}`
}

/**
 * A picture address saved under an old storage host, pointed at the current
 * one. Anything else comes back unchanged.
 */
export function currentStorageUrl(src: string): string {
  if (!src.startsWith('https://')) return src
  try {
    const url = new URL(src)
    if (!LEGACY_STORAGE_HOSTS.includes(url.hostname)) return src
    if (!url.pathname.startsWith(PUBLIC_PREFIX)) return src
    const host = storageHost()
    if (url.hostname === host) return src
    url.hostname = host
    return url.toString()
  } catch {
    return src
  }
}

const WIDTHS = [640, 1080, 1920] as const
/** 256 and 384 are thumbnails; 1200 is the size link previews ask for. */
type Width = (typeof WIDTHS)[number] | 256 | 384 | 1200

function canOptimize(src: string) {
  // The optimizer refuses SVG. (An animated GIF is passed through whole, but still kept for the month.)
  if (/\.svg(?:$|[?#])/i.test(src)) return false
  // Already an optimizer address: never wrap one twice.
  if (src.startsWith('/_next/')) return false
  if (src.startsWith('/') && !src.startsWith('//')) return true
  try {
    const url = new URL(src)
    return url.protocol === 'https:' && url.hostname === storageHost() && url.pathname.startsWith(PUBLIC_PREFIX)
  } catch {
    return false
  }
}

export function optimizedSrc(src: string, width: Width = 1080) {
  const current = currentStorageUrl(src)
  return canOptimize(current) ? `/_next/image?url=${encodeURIComponent(current)}&w=${width}&q=75` : current
}

/** src, srcSet and sizes for an <img>; `sizes` describes the rendered width. */
export function responsiveImage(src: string, sizes: string) {
  const current = currentStorageUrl(src)
  if (!canOptimize(current)) return { src: current }
  return {
    src: optimizedSrc(current, 1080),
    srcSet: WIDTHS.map((w) => `${optimizedSrc(current, w)} ${w}w`).join(', '),
    sizes,
  }
}

/**
 * A full address for places that are read off this site: link previews
 * (og:image), search engines (JSON-LD) and newsletter emails. Still the
 * whole picture, uncropped, only resized.
 */
export function absoluteImage(src: string, width: Width = 1200) {
  const out = optimizedSrc(src, width)
  if (/^https?:\/\//.test(out)) return out
  return `${getSiteUrl()}${out.startsWith('/') ? '' : '/'}${out}`
}

const escapeAttr = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

/**
 * Pictures inside a story's body. The editor saves each one as a plain
 * <img> with the address it was uploaded to, so every reader used to
 * download the original from storage. This points them at the optimizer
 * and lets the browser pick a size. Markup from other hosts is untouched.
 */
export function optimizeBodyImages(html: string, sizes = '(min-width: 1024px) 960px, 100vw') {
  return html.replace(/<img\b([^>]*)>/g, (tag, attrs: string) => {
    const match = /\ssrc="([^"]*)"/.exec(attrs)
    if (!match) return tag
    const src = currentStorageUrl(match[1].replace(/&amp;/g, '&'))
    if (!canOptimize(src)) {
      return src === match[1] ? tag : tag.replace(match[0], ` src="${escapeAttr(src)}"`)
    }
    const image = responsiveImage(src, sizes)
    let rest = attrs.replace(/\s(?:src|srcset|sizes)="[^"]*"/g, '')
    if (!/\sloading=/.test(rest)) rest += ' loading="lazy"'
    if (!/\sdecoding=/.test(rest)) rest += ' decoding="async"'
    return `<img src="${escapeAttr(image.src)}" srcset="${escapeAttr(image.srcSet ?? '')}" sizes="${escapeAttr(sizes)}"${rest}>`
  })
}
