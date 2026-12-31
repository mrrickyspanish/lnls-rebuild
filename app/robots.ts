import { getSiteUrl } from '@/lib/site'
import type { MetadataRoute } from 'next'

const SITE_URL = getSiteUrl()

/**
 * The site shipped without a robots.txt. Crawlers were left to guess, and
 * /admin was as crawlable as anything else.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/admin/', '/admin-signup', '/login', '/forgot-password', '/reset-password', '/api/', '/search'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
