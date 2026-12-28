/** @type {import('next').NextConfig} */

/**
 * Image hosts.
 *
 * This list previously existed twice: a `remotePatterns` array and a legacy
 * `domains` array. They disagreed (a2/a3.espncdn.com were allowed only by
 * `domains`), and `domains` is deprecated and removed in Next 16, so those two
 * hosts were going to start 400ing on the next major. One list now, with
 * wildcards where a provider uses numbered shards, and the placeholder host
 * `d1234567890123.cloudfront.net` dropped.
 */
const remotePatterns = [
  // YouTube thumbnails (i, i1-i4)
  { protocol: 'https', hostname: '**.ytimg.com' },
  { protocol: 'https', hostname: 'img.youtube.com' },

  // ESPN (a, a1-a3, and the bare apex)
  { protocol: 'https', hostname: '**.espncdn.com' },
  { protocol: 'https', hostname: 'espncdn.com' },

  // Podcast hosting
  { protocol: 'https', hostname: 'images.spreaker.com' },
  { protocol: 'https', hostname: 'spreaker-app.com' },
  { protocol: 'https', hostname: 'd3wo5wojvuv7l.cloudfront.net' },
  { protocol: 'https', hostname: 'd2p3bygnnzw9w3.cloudfront.net' },

  // Supabase storage: see storagePatterns below

  // Editorial and wire sources
  { protocol: 'https', hostname: 'www.reuters.com' },
  { protocol: 'https', hostname: 'preview.redd.it' },
  { protocol: 'https', hostname: 'fadeawayworld.net' },
  { protocol: 'https', hostname: 'www.basketballforever.com' },
  { protocol: 'https', hostname: 'lakersnation.com' },
  { protocol: 'https', hostname: 'cdn.vox-cdn.com' },
  { protocol: 'https', hostname: 'platform.silverscreenandroll.com' },
  { protocol: 'https', hostname: 'cdn1.nbaanalysis.net' },
  { protocol: 'https', hostname: 'cdn.nba.com' },
  { protocol: 'https', hostname: 'ak-static.cms.nba.com' },
  { protocol: 'https', hostname: 'gsp-image-cdn.wmsports.io' },
  { protocol: 'https', hostname: 'images.unsplash.com' },
  { protocol: 'https', hostname: 'pbs.twimg.com' },
  { protocol: 'https', hostname: 'media.gettyimages.com' },
]

/**
 * Supabase storage. The host comes from the same setting the rest of the
 * site uses (NEXT_PUBLIC_SUPABASE_URL), so pointing the site at another
 * Supabase project needs no code change, only a redeploy. Old hosts stay
 * listed because stories saved back then still carry their addresses
 * (lib/images.ts reads them as the current host; keep the two lists the same).
 */
const LEGACY_STORAGE_HOSTS = ['rqbrshlalcscpvdtmxvc.supabase.co']

function supabaseHost() {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  } catch {
    return null
  }
}

const storagePatterns = [...new Set([supabaseHost(), ...LEGACY_STORAGE_HOSTS].filter(Boolean))].map((hostname) => ({
  protocol: 'https',
  hostname,
  pathname: '/storage/v1/object/public/**',
}))

const nextConfig = {
  images: {
    remotePatterns: [...remotePatterns, ...storagePatterns],
    // Keep each resized picture for 31 days before asking the source again.
    // The default asked storage again every hour, which is what used up the
    // Supabase download allowance. Uploads never change in place (every file
    // name carries its upload time), so a long hold is safe.
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  experimental: {
    taint: true,
  },
}

module.exports = nextConfig
