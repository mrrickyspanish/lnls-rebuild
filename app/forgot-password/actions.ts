'use server'

import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'

import { EMAIL_REPLY_TO, emailFrom, escapeHtml, sendOrThrow } from '@/lib/email'
import { getSiteUrl } from '@/lib/site'

export type RequestResult = { ok: true } | { ok: false; error: string }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** One reset email per account in this window, so the form cannot flood an inbox. */
const COOLDOWN_MS = 2 * 60 * 1000

/**
 * Every request takes at least this long and gets the same answer, so neither
 * the reply nor its timing says whether an email has a desk account.
 */
const MIN_DURATION_MS = 1500

/** Untyped service-role client: admin_profiles is not in the generated types. */
function serviceClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

/**
 * Where the link in the email points. Production always uses the site's own
 * address. A Vercel preview uses its branch address so the flow can be tried
 * before it ships. Never built from the request's Host header, which a caller
 * controls.
 */
function resetOrigin(): string {
  if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_BRANCH_URL) {
    return `https://${process.env.VERCEL_BRANCH_URL}`
  }
  return getSiteUrl()
}

/**
 * Email a one-time reset link to a desk account.
 *
 * The email is sent by this site through Resend, not by Supabase. Supabase's
 * built-in mailer is rate-limited to a few messages an hour and its link needs
 * a redirect allow-list and a template pointed at this site; none of that came
 * across when the database moved. generateLink() gives us the one-time token
 * without sending anything, so the flow needs no Supabase Auth setting at all.
 *
 * The token goes in the URL fragment (after #), which browsers never send to a
 * server: it stays out of request logs and Referer headers.
 */
export async function requestPasswordReset(values: { email: string }): Promise<RequestResult> {
  const started = Date.now()
  const email = String(values.email ?? '').trim().toLowerCase()

  // Both checks below are the same for every caller, so they reveal nothing.
  if (!EMAIL.test(email) || email.length > 254) return { ok: false, error: 'Enter a valid email.' }

  const resendApiKey = process.env.RESEND_API_KEY
  if (!resendApiKey || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('[password-reset] RESEND_API_KEY or SUPABASE_SERVICE_ROLE_KEY is not set')
    return { ok: false, error: 'Password reset is not set up on this site yet.' }
  }

  try {
    await sendResetLink(email, resendApiKey)
  } catch (error) {
    // Logged, never shown: a visible failure here would confirm the account exists.
    console.error('[password-reset] could not send:', error instanceof Error ? error.message : error)
  }

  const remaining = MIN_DURATION_MS - (Date.now() - started)
  if (remaining > 0) await new Promise(resolve => setTimeout(resolve, remaining))
  return { ok: true }
}

async function sendResetLink(email: string, resendApiKey: string) {
  const admin = serviceClient()

  // Only desk accounts exist in this project's auth, a handful at most, so one
  // page covers them. The auth record is the source of truth for the email.
  const { data: list, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
  if (listError) throw new Error(`listUsers: ${listError.message}`)
  const user = list.users.find(candidate => candidate.email?.toLowerCase() === email)
  if (!user) return

  // Same rule as getSessionRole(): an account without an active admin_profiles
  // row cannot use the desk, so there is nothing to reset it for.
  const { data: profile, error: profileError } = await admin
    .from('admin_profiles')
    .select('is_active')
    .eq('id', user.id)
    .maybeSingle()
  if (profileError) throw new Error(`admin_profiles: ${profileError.code} ${profileError.message}`)
  if (!profile?.is_active) return

  const lastSent = user.recovery_sent_at ? Date.parse(user.recovery_sent_at) : 0
  if (lastSent && Date.now() - lastSent < COOLDOWN_MS) return

  const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: 'recovery', email })
  const tokenHash = link?.properties?.hashed_token
  if (linkError || !tokenHash) throw new Error(`generateLink: ${linkError?.message ?? 'no token returned'}`)

  const url = `${resetOrigin()}/reset-password#token_hash=${encodeURIComponent(tokenHash)}`
  const safeUrl = escapeHtml(url)

  await sendOrThrow(new Resend(resendApiKey), {
    from: emailFrom(),
    to: email,
    replyTo: EMAIL_REPLY_TO,
    subject: 'Reset your Daily Dribble desk password',
    text: [
      'Someone asked to reset the password for the Daily Dribble desk account on this email.',
      '',
      'Set a new password here:',
      url,
      '',
      'The link works once and stops working after an hour.',
      'If you did not ask for this, ignore this email. Your password stays the same.',
    ].join('\n'),
    html: [
      '<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;color:#111;max-width:520px">',
      '<p>Someone asked to reset the password for the Daily Dribble desk account on this email.</p>',
      `<p><a href="${safeUrl}" style="display:inline-block;background:#111;color:#fff;padding:14px 22px;text-decoration:none;font-weight:700">Set a new password</a></p>`,
      `<p style="font-size:14px;color:#555">Or paste this into your browser:<br>${safeUrl}</p>`,
      '<p>The link works once and stops working after an hour.</p>',
      '<p>If you did not ask for this, ignore this email. Your password stays the same.</p>',
      '</div>',
    ].join(''),
  })
}
