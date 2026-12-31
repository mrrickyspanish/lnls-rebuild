import ResetPasswordForm from './ResetPasswordForm'

export const metadata = {
  title: 'Set a new password',
  robots: { index: false, follow: false },
  // Belt and braces: the token lives in the URL fragment, which is never sent
  // as a Referer anyway.
  referrer: 'no-referrer' as const,
}

export default function ResetPasswordPage() {
  return (
    <div className="tdd-home tdd-auth">
      <h1>New password</h1>
      <p className="tdd-auth-lede">Choose a new password for your desk account.</p>
      <ResetPasswordForm />
    </div>
  )
}
