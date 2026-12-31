'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'

import { requestPasswordReset } from './actions'

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      const result = await requestPasswordReset({ email })
      if (result.ok) setSent(true)
      else setError(result.error)
    } catch {
      setError('Could not reach the site. Try again in a minute.')
    } finally {
      setPending(false)
    }
  }

  if (sent) {
    return (
      <div className="tdd-form" role="status">
        <p className="tdd-auth-lede tdd-auth-done">
          Check your inbox. If that email has a desk account, a reset link is on its way.
        </p>
        <p className="tdd-field-help">
          The link works once and stops working after an hour. Nothing after a few minutes? Look in
          spam, then ask again.
        </p>
        <Link href="/login" className="tdd-more">Back to sign in</Link>
      </div>
    )
  }

  return (
    <form className="tdd-form" onSubmit={onSubmit} noValidate>
      <div className="tdd-field">
        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
      </div>
      {error && <p className="tdd-form-error" role="alert">{error}</p>}
      <button type="submit" className="tdd-cta" disabled={pending || !email}>
        {pending ? 'Sending link' : 'Email me a reset link'}
      </button>
      <Link href="/login" className="tdd-more">Back to sign in</Link>
    </form>
  )
}
