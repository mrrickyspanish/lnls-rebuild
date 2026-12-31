'use server'

import { createServerSupabase } from '@/lib/supabase/server'
import { passwordProblem } from '@/lib/auth/password'

export type ResetResult =
  | { ok: true }
  | {
      ok: false
      error: string
      /** The link cannot be used (again). Ask for a new one. */
      dead?: boolean
      /** The link was accepted but the password was not: retry without the link. */
      verifiedUserId?: string
    }

const DEAD_LINK = 'This reset link has expired or was already used. Ask for a new one.'

/** Supabase's hashed tokens are hex, sometimes with a `pkce_` prefix. */
const TOKEN = /^[A-Za-z0-9_-]{16,200}$/

/**
 * Finish a password reset: trade the one-time token from the email for a
 * session, then set the new password as that user.
 *
 * Nothing happens on page load. The token is only spent here, on submit, so a
 * mail scanner or link preview that opens the link first cannot burn it.
 *
 * The password is checked BEFORE the token is spent. If Supabase still refuses
 * it afterwards (for example it matches the old one), the token is gone but
 * the session it created is in the cookie, so the retry passes
 * `verifiedUserId` and is accepted only if that same user is still the one
 * signed in. That never lets one admin's stale session change another's
 * password.
 */
export async function completePasswordReset(values: {
  tokenHash: string
  password: string
  verifiedUserId?: string
}): Promise<ResetResult> {
  const password = String(values.password ?? '')
  const problem = passwordProblem(password)
  if (problem) return { ok: false, error: problem, verifiedUserId: values.verifiedUserId }

  const supabase = await createServerSupabase()
  let userId: string

  if (values.verifiedUserId) {
    const { data } = await supabase.auth.getUser()
    if (!data.user || data.user.id !== values.verifiedUserId) {
      return { ok: false, error: DEAD_LINK, dead: true }
    }
    userId = data.user.id
  } else {
    const tokenHash = String(values.tokenHash ?? '')
    if (!TOKEN.test(tokenHash)) return { ok: false, error: DEAD_LINK, dead: true }

    const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' })
    if (error || !data.user) {
      // Slowed down so guessing tokens is not fast.
      await new Promise(resolve => setTimeout(resolve, 600))
      return { ok: false, error: DEAD_LINK, dead: true }
    }
    userId = data.user.id
  }

  const { error: updateError } = await supabase.auth.updateUser({ password })
  if (updateError) {
    console.error('[password-reset] updateUser failed:', updateError.code, updateError.message)
    const error =
      updateError.code === 'same_password'
        ? 'That is your current password. Pick a different one.'
        : updateError.code === 'weak_password'
          ? 'That password is too easy to guess. Pick a stronger one.'
          : 'Could not save the new password. Try again.'
    return { ok: false, error, verifiedUserId: userId }
  }

  // A reset usually means the old password may be known: end every other session.
  await supabase.auth.signOut({ scope: 'others' }).catch(() => undefined)

  return { ok: true }
}
