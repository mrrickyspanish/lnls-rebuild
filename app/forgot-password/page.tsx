import ForgotPasswordForm from './ForgotPasswordForm'

export const metadata = {
  title: 'Reset password',
  robots: { index: false, follow: false },
}

export default function ForgotPasswordPage() {
  return (
    <div className="tdd-home tdd-auth">
      <h1>Reset password</h1>
      <p className="tdd-auth-lede">
        Enter the email on your desk account. We will send a link to set a new password.
      </p>
      <ForgotPasswordForm />
    </div>
  )
}
