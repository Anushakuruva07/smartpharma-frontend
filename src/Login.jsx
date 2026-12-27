
// import { useState } from 'react'
// import './Login.css'

// const SIGNIN_API_URL = '/api/auth/signin'

// function Login({ onLogin }) {
//   const [email, setEmail] = useState('')
//   const [password, setPassword] = useState('')
//   const [showPassword, setShowPassword] = useState(false)
//   const [loading, setLoading] = useState(false)
//   const [error, setError] = useState('')

//   async function handleLogin(event) {
//     event.preventDefault()
//     setError('')

//     if (!email.trim() || !password) {
//       setError('Please enter email and password.')
//       return
//     }

//     setLoading(true)

//     try {
//       const response = await fetch(SIGNIN_API_URL, {
//         method: 'POST',
//         headers: {
//           'Content-Type': 'application/json',
//         },
//         body: JSON.stringify({
//           email: email.trim(),
//           password,
//         }),
//       })

//       const data = await response.json().catch(() => ({}))

//       if (!response.ok) {
//         throw new Error(data.message || 'Invalid email or password.')
//       }

//       const role = String(data.role || '')
//         .replace(/^ROLE_/i, '')
//         .toUpperCase()

//       if (!['ADMIN', 'PHARMACIST', 'STAFF'].includes(role)) {
//         throw new Error('Invalid user role received from server.')
//       }

//       onLogin({
//         email: email.trim(),
//         password,
//         role,
//         fullName: data.fullName || email.trim(),
//       })
//     } catch (err) {
//       setError(err.message || 'Unable to connect to the server.')
//     } finally {
//       setLoading(false)
//     }
//   }

//   return (
//     <div className="login-page">
//       <div className="login-shell">

//         {/* Left Side - Pharmacy Image and Branding */}
//         <section className="login-visual">

//           <div className="login-brand">
//             <div className="brand-icon">
//               <svg viewBox="0 0 40 40" aria-hidden="true">
//                 <path
//                   d="M14 3h12v11h11v12H26v11H14V26H3V14h11V3z"
//                   fill="currentColor"
//                 />
//               </svg>
//             </div>

//             <div>
//               <h1>SmartPharma</h1>
//               <p>Pharmacy Management System</p>
//             </div>
//           </div>

//           <div className="login-illustration">
//             <svg
//               viewBox="0 0 520 350"
//               role="img"
//               aria-label="Simple pharmacy medicine illustration"
//             >
//               <rect
//                 x="35" y="25" width="450" height="290"
//                 rx="28" fill="#E6F4EC"
//               />

//               <circle cx="420" cy="75" r="28" fill="#D0EBDD"/>
//               <circle cx="92" cy="255" r="20" fill="#C9E6D6"/>

//               {/* Pharmacy Shelf */}
//               <rect
//                 x="105" y="75" width="310" height="205"
//                 rx="17" fill="#FFFFFF" stroke="#D1E7D9"
//                 strokeWidth="3"
//               />

//               <rect
//                 x="130" y="145" width="260" height="8"
//                 rx="4" fill="#C8E1D2"
//               />
//               <rect
//                 x="130" y="220" width="260" height="8"
//                 rx="4" fill="#C8E1D2"
//               />

//               {/* Medicine boxes */}
//               <rect x="145" y="98" width="48" height="45" rx="6" fill="#B8E2CC"/>
//               <rect x="154" y="108" width="30" height="7" rx="3" fill="#FFFFFF"/>
//               <rect x="154" y="122" width="30" height="5" rx="2" fill="#FFFFFF"/>

//               <rect x="205" y="88" width="50" height="55" rx="6" fill="#F2DFAE"/>
//               <rect x="215" y="101" width="30" height="7" rx="3" fill="#FFFFFF"/>
//               <rect x="215" y="116" width="30" height="5" rx="2" fill="#FFFFFF"/>

//               <rect x="270" y="104" width="43" height="39" rx="6" fill="#C7DDF2"/>
//               <rect x="278" y="114" width="27" height="6" rx="3" fill="#FFFFFF"/>
//               <rect x="278" y="127" width="27" height="5" rx="2" fill="#FFFFFF"/>

//               <rect x="328" y="94" width="45" height="49" rx="6" fill="#D9CFF0"/>
//               <rect x="337" y="105" width="27" height="7" rx="3" fill="#FFFFFF"/>
//               <rect x="337" y="119" width="27" height="5" rx="2" fill="#FFFFFF"/>

//               {/* Medicine bottles */}
//               <rect x="145" y="164" width="39" height="52" rx="9" fill="#D4E7D9"/>
//               <rect x="153" y="157" width="23" height="11" rx="3" fill="#6EAD86"/>
//               <rect x="153" y="182" width="23" height="15" rx="3" fill="#FFFFFF"/>

//               <rect x="205" y="171" width="42" height="45" rx="9" fill="#F4E4B9"/>
//               <rect x="213" y="163" width="26" height="11" rx="3" fill="#D0AC54"/>
//               <rect x="214" y="187" width="24" height="13" rx="3" fill="#FFFFFF"/>

//               {/* Medical first aid box */}
//               <rect x="270" y="165" width="62" height="51" rx="9" fill="#E0F1E7"/>
//               <rect x="292" y="174" width="18" height="34" rx="3" fill="#62A87E"/>
//               <rect x="284" y="182" width="34" height="18" rx="3" fill="#62A87E"/>

//               {/* Small plant */}
//               <path d="M380 219 Q350 192 360 175 Q384 180 380 219" fill="#91C7A5"/>
//               <path d="M380 219 Q395 185 410 192 Q407 211 380 219" fill="#6EAD86"/>
//               <path d="M380 219 L380 237" stroke="#6EAD86" strokeWidth="4" strokeLinecap="round"/>
//               <path d="M364 237 H397 L393 264 H368 Z" fill="#E8D6B8"/>

//               {/* Counter */}
//               <rect x="88" y="278" width="344" height="13" rx="6" fill="#9FCBAF"/>
//               <rect x="110" y="291" width="300" height="7" rx="3" fill="#C0DFCB"/>
//             </svg>
//           </div>

//           <p className="visual-caption">
//             Your Pharmacy, Simplified.
//           </p>
//         </section>

//         {/* Right Side - Login Form */}
//         <section className="login-panel">
//           <div className="login-form-wrap">

//             <div className="login-heading">
//               <h2>Welcome Back!</h2>
//               <p>Please sign in to your account.</p>
//             </div>

//             <form onSubmit={handleLogin}>

//               <div className="login-group">
//                 <label htmlFor="login-email">Email Address</label>
//                 <input
//                   id="login-email"
//                   type="email"
//                   placeholder="Enter your email"
//                   value={email}
//                   onChange={(event) => setEmail(event.target.value)}
//                   autoComplete="username"
//                   required
//                 />
//               </div>

//               <div className="login-group">
//                 <label htmlFor="login-password">Password</label>

//                 <div className="password-wrapper">
//                   <input
//                     id="login-password"
//                     type={showPassword ? 'text' : 'password'}
//                     placeholder="Enter your password"
//                     value={password}
//                     onChange={(event) => setPassword(event.target.value)}
//                     autoComplete="current-password"
//                     required
//                   />

//                   <button
//                     type="button"
//                     className="password-toggle"
//                     onClick={() => setShowPassword(!showPassword)}
//                     aria-label={showPassword ? 'Hide password' : 'Show password'}
//                   >
//                     {showPassword ? 'Hide' : 'Show'}
//                   </button>
//                 </div>
//               </div>

//               {error && (
//                 <p className="login-error" role="alert">
//                   {error}
//                 </p>
//               )}

//               <button
//                 type="submit"
//                 className="login-button"
//                 disabled={loading}
//               >
//                 {loading ? 'Signing in...' : 'Sign In'}
//               </button>

//             </form>

//             <p className="login-footer">
//               Secure Pharmacy Management
//             </p>

//           </div>
//         </section>

//       </div>
//     </div>
//   )
// }

// export default Login

import { useState } from 'react'
import './Login.css'

const SIGNIN_API_URL = '/api/auth/signin'
const FORGOT_PASSWORD_API_URL = '/api/auth/forgot-password'

function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [mode, setMode] = useState('signin')
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)
  const [forgotMessage, setForgotMessage] = useState('')
  const [forgotError, setForgotError] = useState('')

  async function handleLogin(event) {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Please enter email and password.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(SIGNIN_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.message || 'Invalid email or password.')
      }

      const role = String(data.role || '')
        .replace(/^ROLE_/i, '')
        .toUpperCase()

      if (!['ADMIN', 'PHARMACIST', 'STAFF'].includes(role)) {
        throw new Error('Invalid user role received from server.')
      }

      onLogin({
        email: email.trim(),
        password,
        role,
        fullName: data.fullName || email.trim(),
      })
    } catch (err) {
      setError(err.message || 'Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  async function handleForgotPassword(event) {
    event.preventDefault()

    setForgotMessage('')
    setForgotError('')

    if (!forgotEmail.trim()) {
      setForgotError('Please enter your email address.')
      return
    }

    setForgotLoading(true)

    try {
      const response = await fetch(FORGOT_PASSWORD_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: forgotEmail.trim(),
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
          data.message || 'Unable to process your request.'
        )
      }

      setForgotMessage(
        'If an active account exists for this email, a password reset link will be sent. Please check your Gmail inbox.'
      )
    } catch (err) {
      setForgotError(
        err.message || 'Unable to connect to the server.'
      )
    } finally {
      setForgotLoading(false)
    }
  }

  function openForgotPassword() {
    setForgotEmail(email)
    setForgotMessage('')
    setForgotError('')
    setMode('forgot')
  }

  function backToSignIn() {
    setMode('signin')
    setForgotMessage('')
    setForgotError('')
  }

  return (
    <div className="login-page">
      <div className="login-shell">

        {/* Left Side - Pharmacy Image and Branding */}
        <section className="login-visual">

          <div className="login-brand">
            <div className="brand-icon">
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <path
                  d="M14 3h12v11h11v12H26v11H14V26H3V14h11V3z"
                  fill="currentColor"
                />
              </svg>
            </div>

            <div>
              <h1>SmartPharma</h1>
              <p>Pharmacy Management System</p>
            </div>
          </div>

          <div className="login-illustration">
            <svg
              viewBox="0 0 520 350"
              role="img"
              aria-label="Simple pharmacy medicine illustration"
            >
              <rect
                x="35" y="25" width="450" height="290"
                rx="28" fill="#E6F4EC"
              />

              <circle cx="420" cy="75" r="28" fill="#D0EBDD"/>
              <circle cx="92" cy="255" r="20" fill="#C9E6D6"/>

              <rect
                x="105" y="75" width="310" height="205"
                rx="17" fill="#FFFFFF" stroke="#D1E7D9"
                strokeWidth="3"
              />

              <rect
                x="130" y="145" width="260" height="8"
                rx="4" fill="#C8E1D2"
              />
              <rect
                x="130" y="220" width="260" height="8"
                rx="4" fill="#C8E1D2"
              />

              <rect x="145" y="98" width="48" height="45" rx="6" fill="#B8E2CC"/>
              <rect x="154" y="108" width="30" height="7" rx="3" fill="#FFFFFF"/>
              <rect x="154" y="122" width="30" height="5" rx="2" fill="#FFFFFF"/>

              <rect x="205" y="88" width="50" height="55" rx="6" fill="#F2DFAE"/>
              <rect x="215" y="101" width="30" height="7" rx="3" fill="#FFFFFF"/>
              <rect x="215" y="116" width="30" height="5" rx="2" fill="#FFFFFF"/>

              <rect x="270" y="104" width="43" height="39" rx="6" fill="#C7DDF2"/>
              <rect x="278" y="114" width="27" height="6" rx="3" fill="#FFFFFF"/>
              <rect x="278" y="127" width="27" height="5" rx="2" fill="#FFFFFF"/>

              <rect x="328" y="94" width="45" height="49" rx="6" fill="#D9CFF0"/>
              <rect x="337" y="105" width="27" height="7" rx="3" fill="#FFFFFF"/>
              <rect x="337" y="119" width="27" height="5" rx="2" fill="#FFFFFF"/>

              <rect x="145" y="164" width="39" height="52" rx="9" fill="#D4E7D9"/>
              <rect x="153" y="157" width="23" height="11" rx="3" fill="#6EAD86"/>
              <rect x="153" y="182" width="23" height="15" rx="3" fill="#FFFFFF"/>

              <rect x="205" y="171" width="42" height="45" rx="9" fill="#F4E4B9"/>
              <rect x="213" y="163" width="26" height="11" rx="3" fill="#D0AC54"/>
              <rect x="214" y="187" width="24" height="13" rx="3" fill="#FFFFFF"/>

              <rect x="270" y="165" width="62" height="51" rx="9" fill="#E0F1E7"/>
              <rect x="292" y="174" width="18" height="34" rx="3" fill="#62A87E"/>
              <rect x="284" y="182" width="34" height="18" rx="3" fill="#62A87E"/>

              <path d="M380 219 Q350 192 360 175 Q384 180 380 219" fill="#91C7A5"/>
              <path d="M380 219 Q395 185 410 192 Q407 211 380 219" fill="#6EAD86"/>
              <path d="M380 219 L380 237" stroke="#6EAD86" strokeWidth="4" strokeLinecap="round"/>
              <path d="M364 237 H397 L393 264 H368 Z" fill="#E8D6B8"/>

              <rect x="88" y="278" width="344" height="13" rx="6" fill="#9FCBAF"/>
              <rect x="110" y="291" width="300" height="7" rx="3" fill="#C0DFCB"/>
            </svg>
          </div>

          <p className="visual-caption">
            Your Pharmacy, Simplified.
          </p>
        </section>

        {/* Right Side - Login / Forgot Password */}
        <section className="login-panel">
          <div className="login-form-wrap">

            {mode === 'signin' ? (
              <>
                <div className="login-heading">
                  <h2>Welcome Back!</h2>
                  <p>Please sign in to your account.</p>
                </div>

                <form onSubmit={handleLogin}>

                  <div className="login-group">
                    <label htmlFor="login-email">Email Address</label>
                    <input
                      id="login-email"
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="username"
                      required
                    />
                  </div>

                  <div className="login-group">
                    <label htmlFor="login-password">Password</label>

                    <div className="password-wrapper">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete="current-password"
                        required
                      />

                      <button
                        type="button"
                        className="password-toggle"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                  </div>

                  <div className="forgot-password-row">
                    <button
                      type="button"
                      className="forgot-password-link"
                      onClick={openForgotPassword}
                    >
                      Forgot Password?
                    </button>
                  </div>

                  {error && (
                    <p className="login-error" role="alert">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="login-button"
                    disabled={loading}
                  >
                    {loading ? 'Signing in...' : 'Sign In'}
                  </button>

                </form>

                <p className="login-footer">
                  Secure Pharmacy Management
                </p>
              </>
            ) : (
              <>
                <div className="login-heading">
                  <h2>Forgot Password?</h2>
                  <p>Enter your registered email address to reset your password.</p>
                </div>

                <form onSubmit={handleForgotPassword}>

                  <div className="login-group">
                    <label htmlFor="forgot-email">Email Address</label>
                    <input
                      id="forgot-email"
                      type="email"
                      placeholder="Enter your registered email"
                      value={forgotEmail}
                      onChange={(event) => setForgotEmail(event.target.value)}
                      autoComplete="email"
                      required
                    />
                  </div>

                  {forgotError && (
                    <p className="login-error" role="alert">
                      {forgotError}
                    </p>
                  )}

                  {forgotMessage && (
                    <p className="login-success" role="status">
                      {forgotMessage}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="login-button"
                    disabled={forgotLoading}
                  >
                    {forgotLoading ? 'Sending...' : 'Send Reset Link'}
                  </button>

                </form>

                <button
                  type="button"
                  className="back-to-login-link"
                  onClick={backToSignIn}
                >
                  Back to Sign In
                </button>

                <p className="login-footer">
                  Secure Pharmacy Management
                </p>
              </>
            )}

          </div>
        </section>

      </div>
    </div>
  )
}

export default Login
