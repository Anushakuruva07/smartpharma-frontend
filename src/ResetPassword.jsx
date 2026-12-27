
import { useState } from 'react'
import './ResetPassword.css'

const RESET_PASSWORD_API_URL = '/api/auth/reset-password'

function ResetPassword() {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const token = new URLSearchParams(window.location.search).get('token')

  async function handleResetPassword(event) {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (!token) {
      setError('Invalid or missing password reset link. Please request a new link.')
      return
    }

    if (newPassword.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('New Password and Confirm Password do not match.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(RESET_PASSWORD_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          newPassword,
        }),
      })

      const responseText = await response.text()

      let data = {}

      try {
        data = responseText ? JSON.parse(responseText) : {}
      } catch {
        data.message = responseText
      }

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to reset password. Please request a new link.'
        )
      }

      setSuccess('Your password has been reset successfully. You can now sign in.')

      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(
        err.message || 'Unable to connect to the server.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="reset-page">
      <div className="reset-card">

        <div className="reset-brand-icon">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path
              d="M14 3h12v11h11v12H26v11H14V26H3V14h11V3z"
              fill="currentColor"
            />
          </svg>
        </div>

        <div className="reset-heading">
          <h1>SmartPharma</h1>
          <h2>Reset Password</h2>
          <p>Create a new password for your account.</p>
        </div>

        {!success && (
          <form onSubmit={handleResetPassword}>

            <div className="reset-group">
              <label htmlFor="new-password">New Password</label>

              <div className="reset-password-wrapper">
                <input
                  id="new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  className="reset-password-toggle"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="reset-group">
              <label htmlFor="confirm-password">Confirm Password</label>

              <div className="reset-password-wrapper">
                <input
                  id="confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  className="reset-password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {error && (
              <p className="reset-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="reset-button"
              disabled={loading || !token}
            >
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>

          </form>
        )}

        {error && success && (
          <p className="reset-error" role="alert">
            {error}
          </p>
        )}

        {success && (
          <p className="reset-success" role="status">
            {success}
          </p>
        )}

        <button
          type="button"
          className="reset-back-button"
          onClick={() => {
            window.location.href = '/'
          }}
        >
          Back to Sign In
        </button>

        <p className="reset-footer">
          Secure Pharmacy Management
        </p>

      </div>
    </div>
  )
}

export default ResetPassword
