'use client'

import { Analytics } from '@vercel/analytics/react'

/**
 * Vercel Analytics for the whole site, with one rule: a page view of
 * /reset-password is recorded as the bare path. The one-time reset token rides
 * in that page's URL fragment, and it must never end up in an analytics event.
 * `beforeSend` is a function, so it has to be passed from a client component.
 */
export default function SiteAnalytics() {
  return (
    <Analytics
      beforeSend={event =>
        event.url.includes('/reset-password') ? { ...event, url: event.url.split(/[?#]/)[0] } : event
      }
    />
  )
}
