'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'

import { MIN_PASSWORD, passwordProblem } from '@/lib/auth/password'
import { completePasswordReset } from './actions'

type Stage = 'loading' | 'missing' | 'form' | 'dead' | 'done'

export default function ResetPasswordForm() {
  const [stage, setStage] = useState<Stage>('loading')
  const [tokenHash, setTokenHash] = useState('')
  const [verifiedUserId, setVerifiedUserId] = useState<string | undefined>()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The token arrives in the URL fragment. Take it into memory and clear the
  // address bar straight away, so it is not left in history, a screenshot or a
  // copied link.
  //
  // `hashchange` covers a link pasted into a tab that already has this page
  // open: the browser treats that as a jump within the page and does not reload.
  useEffect(() => {
    function readToken() {
      const token = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('token_hash') ?? ''
      if (token) {
        setTokenHash(token)
        setVerifiedUserId(undefined)
        setError(null)
        window.history.replaceState(null, '', window.location.pathname)
        setStage('form')
      } else {
        setStage(current => (current === 'loading' ? 'missing' : current))
      }
    }
    readToken()
    window.addEventListener('hashchange', readToken)
    return () => window.removeEventListener('hashchange', readToken)
  }, [])

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    const problem = passwordProblem(password)
    if (problem) return setError(problem)
    if (password !== confirm) return setError('The two passwords do not match.')

    setPending(true)
    try {
      const result = await completePasswordReset({ tokenHash, password, verifiedUserId })
      if (result.ok) {
        setPassword('')
        setConfirm('')
        setStage('done')
      } else if (result.dead) {
        setStage('dead')
      } else {
        setVerifiedUserId(result.verifiedUserId)
        setError(result.error)
      }
    } catch {
      setError('Could not reach the site. Try again in a minute.')
    } finally {
      setPending(false)
    }
  }

  if (stage === 'loading') return <div className="tdd-form" aria-hidden="true" />

  if (stage === 'missing' || stage === 'dead') {
    return (
      <div className="tdd-form">
        <p className="tdd-auth-lede" role={stage === 'dead' ? 'alert' : undefined}>
          {stage === 'dead'
            ? 'This reset link has expired or was already used.'
            : 'This page opens from the link in a reset email.'}
        </p>
        <Link href="/forgot-password" className="tdd-cta">Get a new link</Link>
      </div>
    )
  }

  if (stage === 'done') {
    return (
      <div className="tdd-form" role="status">
        <p className="tdd-auth-lede tdd-auth-done">Password changed. You are signed in.</p>
        <p className="tdd-field-help">Every other device was signed out. Save the new password in a password manager.</p>
        {/* A plain link on purpose: a full navigation carries the new session
            cookie, and cannot reuse a cached redirect to /login. */}
        <a href="/admin" className="tdd-cta">Go to the desk</a>
      </div>
    )
  }

  const type = show ? 'text' : 'password'

  return (
    <form className="tdd-form" onSubmit={onSubmit} noValidate>
      <div className="tdd-field">
        <label htmlFor="password">New password</label>
        <input id="password" type={type} autoComplete="new-password" required minLength={MIN_PASSWORD} value={password} onChange={e => setPassword(e.target.value)} />
        <p className="tdd-field-help">At least {MIN_PASSWORD} characters. Save it in a password manager.</p>
      </div>
      <div className="tdd-field">
        <label htmlFor="confirm">Type it again</label>
        <input id="confirm" type={type} autoComplete="new-password" required minLength={MIN_PASSWORD} value={confirm} onChange={e => setConfirm(e.target.value)} />
      </div>
      <label className="tdd-check">
        <input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} />
        <span>Show what I typed</span>
      </label>
      {error && <p className="tdd-form-error" role="alert">{error}</p>}
      <button type="submit" className="tdd-cta" disabled={pending || !password || !confirm}>
        {pending ? 'Saving password' : 'Set new password'}
      </button>
    </form>
  )
}
