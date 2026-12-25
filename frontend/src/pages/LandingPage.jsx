import { useEffect, useRef, useState, useCallback } from 'react'
import { motion as Motion, useScroll, useTransform, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import SiteNavbar from '../components/SiteNavbar'
import {
  FileText, Zap, Target, TrendingUp, ArrowRight,
  CheckCircle, Brain, Shield, ChevronDown, Sparkles,
  X, Eye, EyeOff, Mail, Lock, User, ArrowLeft,
  LogOut, LayoutDashboard, Github, Linkedin, Globe
} from 'lucide-react'
import useAuthStore from '../store/auth/authStore'

/* Fill these in. A link stays hidden while its value is empty. */
const PORTFOLIO_URL = 'https://shobhitdev.online'
const LINKEDIN_URL = 'https://www.linkedin.com/in/shobhitkumar-webdev/'
const CONTACT_EMAIL = 'shobhitkumargupta1111@gmail.com'



/* ═══════════════════════════════════════════════════════════
   GRID BACKGROUND
═══════════════════════════════════════════════════════════ */
function GridBackground() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none" style={{ zIndex: 0, background: '#05070d' }}>
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `
          linear-gradient(rgba(0,255,255,0.04) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,255,255,0.04) 1px, transparent 1px)
        `,
        backgroundSize: '60px 60px',
      }} />
      <div style={{
        position: 'absolute', top: '-20%', left: '50%', transform: 'translateX(-50%)',
        width: '800px', height: '600px',
        background: 'radial-gradient(ellipse, rgba(0,255,255,0.10) 0%, transparent 70%)',
        filter: 'blur(20px)',
      }} />
      <div style={{
        position: 'absolute', bottom: '-10%', right: '-10%',
        width: '600px', height: '600px',
        background: 'radial-gradient(ellipse, rgba(0,255,180,0.07) 0%, transparent 70%)',
        filter: 'blur(20px)',
      }} />
      <Motion.div
        style={{
          position: 'absolute', left: 0, right: 0, height: '120px',
          background: 'linear-gradient(180deg, transparent, rgba(0,255,255,0.06), transparent)',
          filter: 'blur(25px)',
        }}
        animate={{ top: ['-20%', '110%'] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
      />
      <Motion.div
        style={{
          position: 'absolute', left: 0, right: 0, height: '2px',
          background: 'linear-gradient(90deg, transparent, rgba(0,255,255,0.85), transparent)',
          boxShadow: '0 0 10px rgba(0,255,255,0.8), 0 0 25px rgba(0,255,255,0.5)',
        }}
        animate={{ top: ['0%', '100%'], opacity: [0.3, 1, 0.3] }}
        transition={{ top: { duration: 6, repeat: Infinity, ease: 'linear' }, opacity: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' } }}
      />
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   MODAL SUB-COMPONENTS
   NOTE: Each is its own closed function — no nesting!
═══════════════════════════════════════════════════════════ */
function ModalHeader({ title, sub, icon }) {
  return (
    <div style={{ marginBottom: '26px' }}>
      <div style={{ width: '48px', height: '48px', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,212,255,0.12)', marginBottom: '14px' }}>
        <span style={{ fontSize: '1.45rem', lineHeight: 1 }}>{icon}</span>
      </div>
      <h2 style={{ fontFamily: 'var(--font-display, "Syne", sans-serif)', fontSize: '1.55rem', fontWeight: 800, color: '#f0f0f0', margin: '0 0 8px', lineHeight: 1.1 }}>{title}</h2>
      <p style={{ fontSize: '0.92rem', color: 'rgba(255,255,255,0.55)', margin: 0, lineHeight: 1.65 }}>{sub}</p>
    </div>
  )
}

function ErrorBox({ msg }) {
  return (
    <div style={{ background: 'rgba(255,80,80,0.1)', border: '1px solid rgba(255,80,80,0.3)', borderRadius: '8px', padding: '10px 14px', marginBottom: '16px', fontSize: '0.83rem', color: '#ff8080' }}>
      {msg}
    </div>
  )
}

function InputField({ icon, style, onEnter, ...props }) {
  return (
    <div style={{ position: 'relative' }}>
      <div style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.25)', pointerEvents: 'none' }}>{icon}</div>
      <input
        {...props}
        style={{ ...style, paddingLeft: '40px' }}
        onKeyDown={e => e.key === 'Enter' && onEnter?.()}
        onFocus={e => e.target.style.borderColor = 'rgba(0,212,255,0.5)'}
        onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
      />
    </div>
  )
}

function ModalSwitch({ text, link, onClick }) {
  return (
    <p style={{ textAlign: 'center', marginTop: '18px', fontSize: '0.83rem', color: 'rgba(255,255,255,0.35)' }}>
      {text}{' '}
      <button onClick={onClick} style={{ background: 'none', border: 'none', color: '#00D4FF', cursor: 'pointer', fontSize: '0.83rem', padding: 0, textDecoration: 'underline' }}>{link}</button>
    </p>
  )
}

/* ═══════════════════════════════════════════════════════════
   AUTH MODAL
═══════════════════════════════════════════════════════════ */
const MODAL_MODES = {
  LOGIN: 'login',
  REGISTER: 'register',
  OTP_EMAIL: 'otp_email',
  OTP_LOGIN: 'otp_login',
  OTP_PASSWORD_RESET: 'otp_password_reset',
  NEW_PASSWORD: 'new_password',
}

function AuthModal({ isOpen, onClose, initialMode = MODAL_MODES.LOGIN }) {
  const navigate = useNavigate()
  const {
    registerUser: register,
    verifyEmailOTP: verifyEmail,
    loginUser: login,
    verifyLoginOTP: verifyLogin,
    requestPasswordReset,
    resendPasswordResetOtp,
    verifyPasswordResetOtp,
    resetPassword,
    resendOtp,
    loading,
    error,
    clearError,
  } = useAuthStore()

  const [mode, setMode] = useState(initialMode)
  const [showPass, setShowPass] = useState(false)
  const [pendingEmail, setPendingEmail] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [otpTimer, setOtpTimer] = useState(0)
  const [localError, setLocalError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const otpRefs = useRef([])
  const [form, setForm] = useState({ name: '', email: '', password: '' })

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode)
      setForm({ name: '', email: '', password: '' })
      setOtp(['', '', '', '', '', ''])
      setLocalError('')
      setSuccessMessage('')
      setResetToken('')
      setConfirmPassword('')
      clearError?.()
    }
  }, [isOpen, initialMode])

  useEffect(() => {
    if (otpTimer <= 0) return
    const t = setTimeout(() => setOtpTimer(s => s - 1), 1000)
    return () => clearTimeout(t)
  }, [otpTimer])

  const handleField = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const handleOtpChange = (i, val) => {
    if (!/^\d*$/.test(val)) return
    const next = [...otp]
    next[i] = val.slice(-1)
    setOtp(next)
    if (val && i < 5) otpRefs.current[i + 1]?.focus()
  }

  const handleOtpKey = (i, e) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus()
  }

  const getOtpString = () => otp.join('')

  const handleRegister = async () => {
    setLocalError('')
    if (!form.name || !form.email || !form.password) return setLocalError('All fields are required.')
    try {
      await register({ name: form.name, email: form.email, password: form.password })
      setPendingEmail(form.email)
      setOtp(['', '', '', '', '', ''])
      setOtpTimer(120)
      setMode(MODAL_MODES.OTP_EMAIL)
    } catch (e) {
      setLocalError(e.message || 'Registration failed.')
    }
  }

  const handleVerifyEmail = async () => {
    setLocalError('')
    const code = getOtpString()
    if (code.length < 6) return setLocalError('Enter the 6-digit code.')
    try {
      await verifyEmail({ email: pendingEmail, otp: code })
      onClose()
      navigate('/dashboard')
    } catch (e) {
      setLocalError(e.message || 'Invalid or expired code.')
    }
  }

  const handleLogin = async () => {
    setLocalError('')
    if (!form.email || !form.password) return setLocalError('Email and password are required.')
    try {
      await login({ email: form.email, password: form.password })
      setPendingEmail(form.email)
      setOtp(['', '', '', '', '', ''])
      setOtpTimer(120)
      setMode(MODAL_MODES.OTP_LOGIN)
    } catch (e) {
      setLocalError(e.message || 'Login failed. Check your credentials.')
    }
  }

  const handleForgotPassword = async () => {
    setLocalError('')
    setSuccessMessage('')
    const email = form.email.trim()
    if (!email) return setLocalError('Enter your email address first.')
    try {
      await requestPasswordReset({ email })
      setPendingEmail(email)
      setOtp(['', '', '', '', '', ''])
      setOtpTimer(60)
      setSuccessMessage('If an account exists, a reset code has been sent.')
      setMode(MODAL_MODES.OTP_PASSWORD_RESET)
    } catch (e) {
      setLocalError(e.message || 'Could not start password reset. Try again.')
    }
  }

  const handleVerifyPasswordResetOtp = async () => {
    setLocalError('')
    const code = getOtpString()
    if (code.length < 6) return setLocalError('Enter the 6-digit code.')
    try {
      const result = await verifyPasswordResetOtp({ email: pendingEmail, otp: code })
      setResetToken(result.resetToken)
      setConfirmPassword('')
      setMode(MODAL_MODES.NEW_PASSWORD)
    } catch (e) {
      setLocalError(e.message || 'Invalid or expired code.')
    }
  }

  const handleResetPassword = async () => {
    setLocalError('')
    setSuccessMessage('')
    if (form.password.length < 8) {
      return setLocalError('Your new password must be at least 8 characters.')
    }
    if (new TextEncoder().encode(form.password).length > 72) {
      return setLocalError('Your new password must be no more than 72 bytes.')
    }
    if (form.password !== confirmPassword) {
      return setLocalError('Passwords do not match.')
    }
    try {
      await resetPassword({ resetToken, password: form.password })
      setForm(f => ({ ...f, password: '' }))
      setConfirmPassword('')
      setResetToken('')
      setMode(MODAL_MODES.LOGIN)
      setSuccessMessage('Password changed. Sign in with your new password.')
    } catch (e) {
      setLocalError(e.message || 'Could not reset password. Request a new code.')
    }
  }

  const handleVerifyLogin = async () => {
    setLocalError('')
    const code = getOtpString()
    if (code.length < 6) return setLocalError('Enter the 6-digit code.')
    try {
      await verifyLogin({ email: pendingEmail, otp: code })
      onClose()
      navigate('/dashboard')
    } catch (e) {
      setLocalError(e.message || 'Invalid or expired code.')
    }
  }

  const handleResend = async () => {
    setLocalError('')
    try {
      if (mode === MODAL_MODES.OTP_PASSWORD_RESET) {
        await resendPasswordResetOtp({ email: pendingEmail })
      } else {
        const purpose = mode === MODAL_MODES.OTP_EMAIL ? 'verify-email' : 'login'
        await resendOtp({ email: pendingEmail, purpose })
      }
      setOtpTimer(mode === MODAL_MODES.OTP_PASSWORD_RESET ? 60 : 120)
      setOtp(['', '', '', '', '', ''])
    } catch (e) {
      setLocalError(e.message || 'Could not resend code. Try again.')
    }
  }

  const displayError = localError || error

  const inputStyle = {
    width: '100%', background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.12)', borderRadius: '14px',
    padding: '14px 16px', color: '#f0f0f0', fontSize: '0.95rem',
    outline: 'none', transition: 'border-color 0.2s, background 0.2s',
    boxSizing: 'border-box', fontFamily: 'inherit',
    boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.16)',
  }

  const btnPrimary = {
    width: '100%', padding: '14px', borderRadius: '14px',
    background: 'linear-gradient(135deg, #00D4FF, #00E5A0)',
    border: 'none', color: '#05070d', fontWeight: 700,
    fontSize: '0.95rem', cursor: loading ? 'not-allowed' : 'pointer',
    opacity: loading ? 0.75 : 1, transition: 'opacity 0.2s, transform 0.15s',
    letterSpacing: '0.02em', fontFamily: 'inherit',
    boxShadow: '0 18px 40px rgba(0,212,255,0.12)',
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', overflowY: 'auto' }}>
          <Motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)' }}
          />
          <Motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 20 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'relative', zIndex: 201, width: '100%', maxWidth: '480px',
              maxHeight: 'calc(100vh - 48px)', overflowY: 'auto',
              background: 'rgba(9,14,22,0.96)', border: '1px solid rgba(0,212,255,0.18)',
              borderRadius: '24px', padding: '32px',
              boxShadow: '0 35px 90px rgba(0,0,0,0.35)',
            }}
          >
            <button onClick={onClose} style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)', padding: '6px', borderRadius: '8px', display: 'flex' }}>
              <X size={18} />
            </button>

            {/* LOGIN */}
            {mode === MODAL_MODES.LOGIN && (
              <div>
                <ModalHeader title="Welcome back" sub="Sign in to your ResumeAI account" icon="👋" />
                {displayError && <ErrorBox msg={displayError} />}
                {successMessage && <p style={{ color: '#00E5A0', fontSize: '0.83rem', margin: '0 0 14px' }}>{successMessage}</p>}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
                  <InputField icon={<Mail size={15} />} style={inputStyle} type="email" name="email" placeholder="Email address" value={form.email} onChange={handleField} onEnter={handleLogin} />
                  <div style={{ position: 'relative' }}>
                    <InputField icon={<Lock size={15} />} style={{ ...inputStyle, paddingRight: '44px' }} type={showPass ? 'text' : 'password'} name="password" placeholder="Password" value={form.password} onChange={handleField} onEnter={handleLogin} />
                    <button onClick={() => setShowPass(s => !s)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)' }}>
                      {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
                <button style={btnPrimary} onClick={handleLogin} disabled={loading}>
                  {loading ? 'Signing in…' : 'Sign In →'}
                </button>
                <p style={{ textAlign: 'right', margin: '12px 0 0', fontSize: '0.82rem' }}>
                  <button onClick={handleForgotPassword} disabled={loading}
                    style={{ background: 'none', border: 'none', color: '#00D4FF', cursor: 'pointer', fontSize: 'inherit', padding: 0 }}>
                    Forgot password?
                  </button>
                </p>
                <ModalSwitch text="Don't have an account?" link="Create one" onClick={() => { setLocalError(''); clearError?.(); setMode(MODAL_MODES.REGISTER) }} />
              </div>
            )}

            {/* REGISTER */}
            {mode === MODAL_MODES.REGISTER && (
              <div>
                <ModalHeader title="Create account" sub="Start analysing your resume for free" icon="🚀" />
                {displayError && <ErrorBox msg={displayError} />}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
                  <InputField icon={<User size={15} />} style={inputStyle} type="text" name="name" placeholder="Full name" value={form.name} onChange={handleField} onEnter={handleRegister} />
                  <InputField icon={<Mail size={15} />} style={inputStyle} type="email" name="email" placeholder="Email address" value={form.email} onChange={handleField} onEnter={handleRegister} />
                  <div style={{ position: 'relative' }}>
                    <InputField icon={<Lock size={15} />} style={{ ...inputStyle, paddingRight: '44px' }} type={showPass ? 'text' : 'password'} name="password" placeholder="Password (min 6 chars)" value={form.password} onChange={handleField} onEnter={handleRegister} />
                    <button onClick={() => setShowPass(s => !s)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)' }}>
                      {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
                <button style={btnPrimary} onClick={handleRegister} disabled={loading}>
                  {loading ? 'Creating account…' : 'Create Account →'}
                </button>
                <ModalSwitch text="Already have an account?" link="Sign in" onClick={() => { setLocalError(''); clearError?.(); setMode(MODAL_MODES.LOGIN) }} />
              </div>
            )}

            {/* OTP */}
            {(mode === MODAL_MODES.OTP_EMAIL || mode === MODAL_MODES.OTP_LOGIN || mode === MODAL_MODES.OTP_PASSWORD_RESET) && (
              <div>
                <button onClick={() => {
                  setLocalError('')
                  setSuccessMessage('')
                  clearError?.()
                  setMode(mode === MODAL_MODES.OTP_EMAIL ? MODAL_MODES.REGISTER : MODAL_MODES.LOGIN)
                }}
                  style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', marginBottom: '20px', padding: 0 }}>
                  <ArrowLeft size={13} /> Back
                </button>
                <ModalHeader
                  title={mode === MODAL_MODES.OTP_EMAIL ? 'Verify your email' : mode === MODAL_MODES.OTP_PASSWORD_RESET ? 'Reset your password' : 'Two-factor check'}
                  sub={mode === MODAL_MODES.OTP_PASSWORD_RESET
                    ? `If an account exists for ${pendingEmail}, a 6-digit code was sent.`
                    : `We sent a 6-digit code to ${pendingEmail}`}
                  icon="📬"
                />
                {displayError && <ErrorBox msg={displayError} />}
                <div style={{ display: 'flex', width: '100%', gap: '8px', justifyContent: 'center', margin: '24px 0' }}>
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={el => otpRefs.current[i] = el}
                      value={digit}
                      onChange={e => handleOtpChange(i, e.target.value)}
                      onKeyDown={e => handleOtpKey(i, e)}
                      maxLength={1}
                      style={{
                        width: '100%', maxWidth: '46px', minWidth: 0, flex: '1 1 0', height: '54px', textAlign: 'center',
                        background: digit ? 'rgba(0,212,255,0.08)' : 'rgba(255,255,255,0.04)',
                        border: digit ? '1px solid rgba(0,212,255,0.5)' : '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '10px', color: '#00D4FF',
                        fontSize: '1.3rem', fontWeight: 700, outline: 'none',
                        transition: 'all 0.15s', fontFamily: 'monospace',
                      }}
                    />
                  ))}
                </div>
                <button style={btnPrimary}
                  onClick={mode === MODAL_MODES.OTP_EMAIL
                    ? handleVerifyEmail
                    : mode === MODAL_MODES.OTP_PASSWORD_RESET
                      ? handleVerifyPasswordResetOtp
                      : handleVerifyLogin}
                  disabled={loading || getOtpString().length < 6}>
                  {loading ? 'Verifying…' : 'Verify Code →'}
                </button>
                <div style={{ textAlign: 'center', marginTop: '16px', fontSize: '0.82rem', color: 'rgba(255,255,255,0.3)' }}>
                  {otpTimer > 0
                    ? <span>Resend in <span style={{ color: '#00D4FF' }}>{Math.floor(otpTimer / 60)}:{String(otpTimer % 60).padStart(2, '0')}</span></span>
                    : <button onClick={handleResend} style={{ background: 'none', border: 'none', color: '#00D4FF', cursor: 'pointer', fontSize: '0.82rem' }}>Resend code</button>
                  }
                </div>
              </div>
            )}

            {mode === MODAL_MODES.NEW_PASSWORD && (
              <div>
                <button onClick={() => {
                  setMode(MODAL_MODES.LOGIN)
                  setResetToken('')
                  setConfirmPassword('')
                  setForm(f => ({ ...f, password: '' }))
                }}
                  style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', marginBottom: '20px', padding: 0 }}>
                  <ArrowLeft size={13} /> Back to sign in
                </button>
                <ModalHeader title="Choose a new password" sub="Use at least 8 characters for your new password." icon="🔐" />
                {displayError && <ErrorBox msg={displayError} />}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
                  <InputField icon={<Lock size={15} />} style={inputStyle} type="password" name="password" placeholder="New password" value={form.password} onChange={handleField} onEnter={handleResetPassword} autoComplete="new-password" />
                  <InputField icon={<Lock size={15} />} style={inputStyle} type="password" name="confirmPassword" placeholder="Confirm new password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} onEnter={handleResetPassword} autoComplete="new-password" />
                </div>
                <button style={btnPrimary} onClick={handleResetPassword} disabled={loading}>
                  {loading ? 'Updating password…' : 'Update Password →'}
                </button>
              </div>
            )}
          </Motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

/* ═══════════════════════════════════════════════════════════
   SCORE PREVIEW CARD
═══════════════════════════════════════════════════════════ */
function ScorePreview() {
  const [animated, setAnimated] = useState(false)
  useEffect(() => { const t = setTimeout(() => setAnimated(true), 900); return () => clearTimeout(t) }, [])

  const radius = 70, circumference = 2 * Math.PI * radius, score = 84
  const offset = circumference - (score / 100) * circumference

  const categories = [
    { label: 'Completeness', score: 90, color: '#00D4FF' },
    { label: 'Skills', score: 85, color: '#00E5A0' },
    { label: 'Experience', score: 78, color: '#FFB347' },
    { label: 'Keywords', score: 82, color: '#00D4FF' },
  ]

  return (
    <Motion.div
      initial={{ opacity: 0, scale: 0.9, y: 30 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: 0.8, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      style={{ background: 'rgba(13,17,23,0.9)', border: '1px solid rgba(0,212,255,0.2)', borderRadius: '24px', padding: '32px', boxShadow: '0 0 80px rgba(0,212,255,0.06), 0 24px 64px rgba(0,0,0,0.5)', width: '100%', maxWidth: '360px' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
        <div style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#00E5A0', boxShadow: '0 0 8px #00E5A0' }} />
        <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.35)', letterSpacing: '0.1em', fontFamily: 'monospace' }}>ANALYSIS COMPLETE</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
        <div style={{ position: 'relative', width: '170px', height: '170px' }}>
          <svg width="170" height="170" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="85" cy="85" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="9" />
            <Motion.circle cx="85" cy="85" r={radius} fill="none" stroke="url(#sg)" strokeWidth="9"
              strokeLinecap="round" strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: animated ? offset : circumference }}
              transition={{ duration: 1.6, delay: 1, ease: [0.16, 1, 0.3, 1] }}
            />
            <defs>
              <linearGradient id="sg" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#00D4FF" /><stop offset="100%" stopColor="#00E5A0" />
              </linearGradient>
            </defs>
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <Motion.div style={{ fontSize: '2.2rem', fontWeight: 700, color: '#00D4FF', lineHeight: 1, fontFamily: 'monospace' }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}>
              {score}
            </Motion.div>
            <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: '4px' }}>ATS Score</div>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {categories.map((cat, i) => (
          <div key={cat.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
              <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.4)' }}>{cat.label}</span>
              <span style={{ fontSize: '0.78rem', color: cat.color, fontFamily: 'monospace' }}>{cat.score}</span>
            </div>
            <div style={{ height: '3px', background: 'rgba(255,255,255,0.06)', borderRadius: '999px', overflow: 'hidden' }}>
              <Motion.div style={{ height: '100%', borderRadius: '999px', background: `linear-gradient(90deg, ${cat.color}66, ${cat.color})` }}
                initial={{ width: 0 }}
                animate={{ width: animated ? `${cat.score}%` : 0 }}
                transition={{ delay: 1.2 + i * 0.1, duration: 0.8, ease: 'easeOut' }}
              />
            </div>
          </div>
        ))}
      </div>
      <Motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.1 }}
        style={{ marginTop: '20px', padding: '11px 14px', background: 'rgba(0,229,160,0.07)', border: '1px solid rgba(0,229,160,0.2)', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '9px' }}>
        <CheckCircle size={15} color="#00E5A0" />
        <span style={{ fontSize: '0.8rem', color: '#00E5A0' }}>Strong candidate — Grade A</span>
      </Motion.div>
    </Motion.div>
  )
}

/* ═══════════════════════════════════════════════════════════
   ANIMATED STAT
═══════════════════════════════════════════════════════════ */
function AnimatedStat({ value, suffix, label, delay }) {
  const [count, setCount] = useState(0)
  const ref = useRef(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true) }, { threshold: 0.5 })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!inView) return
    const timer = setTimeout(() => {
      let start = 0
      const step = (ts) => {
        if (!start) start = ts
        const p = Math.min((ts - start) / 1500, 1)
        setCount(Math.floor((1 - Math.pow(1 - p, 3)) * value))
        if (p < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    }, delay)
    return () => clearTimeout(timer)
  }, [inView, value, delay])

  return (
    <Motion.div ref={ref} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: delay / 1000, duration: 0.6 }} style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', fontWeight: 700, color: '#00D4FF', lineHeight: 1, marginBottom: '8px', fontFamily: 'monospace' }}>{count}{suffix}</div>
      <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.35)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{label}</div>
    </Motion.div>
  )
}

/* ═══════════════════════════════════════════════════════════
   STEP CARD
═══════════════════════════════════════════════════════════ */
function StepCard({ number, icon: Icon, title, desc, accent, delay }) {
  return (
    <Motion.div
      initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }} transition={{ delay, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -6 }}
      style={{ position: 'relative', background: 'rgba(13,17,23,0.8)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '18px', padding: '32px 28px', overflow: 'hidden', transition: 'border-color 0.3s' }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = accent + '44'; e.currentTarget.style.boxShadow = `0 0 40px ${accent}10` }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'; e.currentTarget.style.boxShadow = 'none' }}
    >
      <div style={{ position: 'absolute', top: '14px', right: '18px', fontSize: '3.5rem', fontWeight: 800, color: accent + '08', lineHeight: 1, fontFamily: 'monospace', userSelect: 'none' }}>{String(number).padStart(2, '0')}</div>
      <div style={{ width: '48px', height: '48px', background: accent + '12', border: `1px solid ${accent}2a`, borderRadius: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
        <Icon size={22} color={accent} />
      </div>
      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f0f0f0', marginBottom: '10px' }}>{title}</h3>
      <p style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.4)', lineHeight: 1.7 }}>{desc}</p>
    </Motion.div>
  )
}

/* ═══════════════════════════════════════════════════════════
   FEATURE ROW
═══════════════════════════════════════════════════════════ */
function FeatureRow({ icon: Icon, title, desc, accent, index }) {
  return (
    <Motion.div
      initial={{ opacity: 0, x: index % 2 === 0 ? -25 : 25 }} whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }} transition={{ delay: index * 0.08, duration: 0.55 }}
      style={{ display: 'flex', gap: '18px', alignItems: 'flex-start', padding: '20px', borderRadius: '14px', border: '1px solid transparent', transition: 'all 0.25s' }}
      whileHover={{ borderColor: 'rgba(255,255,255,0.07)' }}
    >
      <div style={{ width: '42px', height: '42px', flexShrink: 0, background: accent + '12', border: `1px solid ${accent}28`, borderRadius: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={19} color={accent} />
      </div>
      <div>
        <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#f0f0f0', marginBottom: '5px' }}>{title}</div>
        <div style={{ fontSize: '0.845rem', color: 'rgba(255,255,255,0.38)', lineHeight: 1.65 }}>{desc}</div>
      </div>
    </Motion.div>
  )
}

/* ═══════════════════════════════════════════════════════════
   MAIN LANDING PAGE
═══════════════════════════════════════════════════════════ */
export default function LandingPage() {
  const navigate = useNavigate()
  const { scrollY } = useScroll()
  const heroY = useTransform(scrollY, [0, 400], [0, -55])
  const heroOpacity = useTransform(scrollY, [0, 300], [1, 0])

  const [menuOpen, setMenuOpen] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState(MODAL_MODES.LOGIN)

  const { user, logoutUser: logout } = useAuthStore()

  const openLogin = useCallback(() => { setModalMode(MODAL_MODES.LOGIN); setModalOpen(true) }, [])
  const openRegister = useCallback(() => { setModalMode(MODAL_MODES.REGISTER); setModalOpen(true) }, [])

  const handleAnalyseClick = useCallback(() => {
    if (user) navigate('/dashboard')
    else openLogin()
  }, [user, navigate, openLogin])

  const handleLogout = useCallback(async () => {
    await logout?.()
    navigate('/')
  }, [logout, navigate])

  const scrollTo = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  const steps = [
    { number: 1, icon: FileText, title: 'Upload Your Resume', desc: 'Drop your PDF. Our parser extracts every section — contact, skills, experience, education, projects — with precision.', accent: '#00D4FF' },
    { number: 2, icon: Brain, title: 'AI Deep Analysis', desc: 'LLaMA 3.1 powered by Groq scans your resume across 6 weighted categories and scores your ATS compatibility instantly.', accent: '#00E5A0' },
    { number: 3, icon: Target, title: 'Match Job Descriptions', desc: "Paste any job posting. See exactly which keywords you have, which you're missing, and your match score in real-time.", accent: '#FFB347' },
    { number: 4, icon: TrendingUp, title: 'Get Actionable Feedback', desc: 'Receive rewritten summaries, quick wins, and specific improvements ranked by impact. Apply them and re-score instantly.', accent: '#00D4FF' },
  ]

  const features = [
    { icon: Zap, title: 'Instant ATS Scoring', desc: 'Six-category scoring: completeness, skills, summary, experience, keywords, and formatting — all in under 3 seconds.', accent: '#00D4FF' },
    { icon: Brain, title: 'LLaMA 3.1 Feedback', desc: 'Not generic tips. Groq-powered AI reads your actual resume and writes feedback specific to your content and target role.', accent: '#00E5A0' },
    { icon: Target, title: 'Keyword Gap Analysis', desc: 'Side-by-side diff of matched and missing keywords from any job description. Know exactly what to add before you apply.', accent: '#FFB347' },
    { icon: Shield, title: 'Privacy First', desc: 'Your resume is analysed in memory and never stored without your consent. You own your data, always.', accent: '#00D4FF' },
    { icon: Sparkles, title: 'AI Summary Rewriter', desc: "Get a professionally rewritten summary tailored to your experience level and the job you're targeting.", accent: '#00E5A0' },
    { icon: TrendingUp, title: 'Score Tracking', desc: 'Upload improved versions and watch your ATS score climb. Visual trend charts show your progress over time.', accent: '#FFB347' },
  ]

  return (
    <div style={{ position: 'relative', minHeight: '100vh', overflowX: 'hidden', color: '#f0f0f0' }}>
      <GridBackground />
      <AuthModal isOpen={modalOpen} onClose={() => setModalOpen(false)} initialMode={modalMode} />

      {/* ── NAVBAR ── */}
      <SiteNavbar
        fixed
        className="landing-site-nav"
        motionProps={{ initial: { opacity: 0, y: -20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6 } }}
        onBrandClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <div className="landing-nav-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className="landing-nav-sections" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {[{ label: 'How it works', id: 'how-it-works' }, { label: 'Features', id: 'features' }].map(item => (
            <button key={item.id} onClick={() => scrollTo(item.id)}
              style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.45)', fontSize: '0.875rem', cursor: 'pointer', padding: '8px 12px', borderRadius: '8px', transition: 'color 0.2s', fontFamily: 'inherit' }}
              onMouseEnter={e => e.target.style.color = '#f0f0f0'}
              onMouseLeave={e => e.target.style.color = 'rgba(255,255,255,0.45)'}
            >{item.label}</button>
          ))}
          </div>

          {user ? (
            <div className="landing-nav-account" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 14px', background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)', borderRadius: '20px' }}>
                <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'linear-gradient(135deg, #00D4FF, #00E5A0)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, color: '#05070d' }}>
                  {user.name?.[0]?.toUpperCase() || 'U'}
                </div>
                <span style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name || user.email}</span>
              </div>
              <button onClick={() => navigate('/dashboard')} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: 'linear-gradient(135deg, #00D4FF, #00E5A0)', border: 'none', borderRadius: '8px', color: '#05070d', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                <LayoutDashboard size={14} /> Dashboard
              </button>
              <button onClick={handleLogout}
                style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '8px 12px', background: 'transparent', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', color: 'rgba(255,255,255,0.45)', fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.2s', fontFamily: 'inherit' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(255,80,80,0.4)'; e.currentTarget.style.color = '#ff8080' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'; e.currentTarget.style.color = 'rgba(255,255,255,0.45)' }}>
                <LogOut size={13} /> Sign out
              </button>
            </div>
          ) : (
            <div className="landing-nav-account" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '8px' }}>
              <button onClick={openLogin}
                style={{ padding: '9px 18px', background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '8px', color: 'rgba(255,255,255,0.6)', fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s', fontFamily: 'inherit' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.35)'; e.currentTarget.style.color = '#f0f0f0' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; e.currentTarget.style.color = 'rgba(255,255,255,0.6)' }}>
                Sign In
              </button>
              <button onClick={openRegister} style={{ padding: '9px 20px', background: 'linear-gradient(135deg, #00D4FF, #00E5A0)', border: 'none', borderRadius: '8px', color: '#05070d', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                Get Started
              </button>
            </div>
          )}

          <button onClick={() => setMenuOpen(m => !m)}
            style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '8px 10px', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', display: 'none', marginLeft: '8px' }}
            className="hamburger-btn landing-nav-hamburger">
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </SiteNavbar>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <Motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            style={{ position: 'fixed', top: '68px', left: '12px', right: '12px', zIndex: 99, background: 'rgba(13,17,23,0.97)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', padding: '16px', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
            {[{ label: 'How it works', id: 'how-it-works' }, { label: 'Features', id: 'features' }].map(item => (
              <button key={item.id} onClick={() => { scrollTo(item.id); setMenuOpen(false) }}
                style={{ display: 'block', width: '100%', textAlign: 'left', background: 'transparent', border: 'none', color: '#f0f0f0', fontSize: '0.95rem', padding: '12px', borderRadius: '10px', cursor: 'pointer', fontFamily: 'inherit' }}>
                {item.label}
              </button>
            ))}
            {!user && (
              <>
                <button onClick={() => { openLogin(); setMenuOpen(false) }} style={{ display: 'block', width: '100%', textAlign: 'center', marginTop: '8px', padding: '11px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#f0f0f0', cursor: 'pointer', fontFamily: 'inherit' }}>Sign In</button>
                <button onClick={() => { openRegister(); setMenuOpen(false) }} style={{ display: 'block', width: '100%', textAlign: 'center', marginTop: '8px', padding: '11px', background: 'linear-gradient(135deg, #00D4FF, #00E5A0)', border: 'none', borderRadius: '10px', color: '#05070d', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>Get Started</button>
              </>
            )}
            {user && (
              <button onClick={() => { navigate('/dashboard'); setMenuOpen(false) }} style={{ display: 'block', width: '100%', textAlign: 'center', marginTop: '8px', padding: '11px', background: 'linear-gradient(135deg, #00D4FF, #00E5A0)', border: 'none', borderRadius: '10px', color: '#05070d', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                Go to Dashboard
              </button>
            )}
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ── HERO ── */}
      <Motion.section style={{ y: heroY, opacity: heroOpacity }}>
        <div className="landing-hero-wrap" style={{ minHeight: '90vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 48px 60px', position: 'relative' }}>
          <div className="landing-hero-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '60px', maxWidth: '1200px', width: '100%', alignItems: 'center' }}>
            <div className="landing-hero-copy">
              <Motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} style={{ marginBottom: '22px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '5px 14px', background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.25)', borderRadius: '20px', fontSize: '0.75rem', color: '#00D4FF', letterSpacing: '0.04em' }}>
                  <Sparkles size={11} /> Powered by LLaMA 3.1 + Groq
                </span>
              </Motion.div>
              <Motion.h1 className="landing-hero-title" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                style={{ fontSize: 'clamp(2.3rem, 5vw, 3.7rem)', fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em', color: '#f0f0f0', margin: 0 }}>
                Your Resume,
              </Motion.h1>
              <Motion.h1 className="landing-hero-title" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                style={{ fontSize: 'clamp(2.3rem, 5vw, 3.7rem)', fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em', margin: '0 0 22px', background: 'linear-gradient(135deg, #00D4FF, #00E5A0)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Surgically Scored.
              </Motion.h1>
              <Motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                style={{ fontSize: '1rem', color: 'rgba(255,255,255,0.5)', lineHeight: 1.75, maxWidth: '460px', marginBottom: '36px' }}>
                Upload your PDF. Get an ATS score, keyword gap analysis, and AI-powered rewrite suggestions — all in under 10 seconds.
              </Motion.p>
              <Motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                <button onClick={handleAnalyseClick} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '13px 28px', background: 'linear-gradient(135deg, #00D4FF, #00E5A0)', border: 'none', borderRadius: '10px', color: '#05070d', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', letterSpacing: '0.01em', fontFamily: 'inherit' }}>
                  {user ? 'Go to Dashboard' : 'Analyse My Resume'} <ArrowRight size={16} />
                </button>
                {!user && (
                  <button onClick={openRegister}
                    style={{ padding: '13px 24px', background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '10px', color: 'rgba(255,255,255,0.6)', fontSize: '0.9rem', cursor: 'pointer', transition: 'all 0.2s', fontFamily: 'inherit' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.35)'; e.currentTarget.style.color = '#f0f0f0' }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; e.currentTarget.style.color = 'rgba(255,255,255,0.6)' }}>
                    Create Free Account
                  </button>
                )}
              </Motion.div>
              <Motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}
                style={{ display: 'flex', gap: '22px', marginTop: '36px', paddingTop: '28px', borderTop: '1px solid rgba(255,255,255,0.06)', flexWrap: 'wrap' }}>
                {[
                  { icon: CheckCircle, text: user ? `Hi, ${user.name?.split(' ')[0] || 'there'}! 👋` : 'No account required' },
                  { icon: Shield, text: 'Resume stays private' },
                  { icon: Zap, text: 'Results in ~8 seconds' },
                ].map(({ icon: Icon, text }) => (
                  <div key={text} style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <Icon size={13} color="#00E5A0" />
                    <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.35)' }}>{text}</span>
                  </div>
                ))}
              </Motion.div>
            </div>
            <div className="landing-hero-preview" style={{ display: 'flex', justifyContent: 'center' }}>
              <ScorePreview />
            </div>
          </div>
        </div>
      </Motion.section>

      {/* Scroll indicator */}
      <Motion.div className="landing-scroll-indicator" animate={{ y: [0, 8, 0] }} transition={{ duration: 2, repeat: Infinity }}
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '7px', marginTop: '-56px', marginBottom: '56px', position: 'relative', zIndex: 10 }}>
        <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.2)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>Scroll</span>
        <ChevronDown size={15} color="rgba(255,255,255,0.2)" />
      </Motion.div>

      {/* ── STATS BAR ── */}
      <section style={{ position: 'relative', zIndex: 10, padding: '56px 48px', borderTop: '1px solid rgba(255,255,255,0.06)', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(13,17,23,0.6)' }}>
        <div className="landing-stats-grid" style={{ maxWidth: '860px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '36px' }}>
          <AnimatedStat value={94} suffix="%" label="ATS Pass Rate" delay={0} />
          <AnimatedStat value={8} suffix="s" label="Avg Analysis Time" delay={150} />
          <AnimatedStat value={6} suffix="+" label="Score Categories" delay={300} />
          <AnimatedStat value={100} suffix="+" label="Skills Detected" delay={450} />
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" style={{ position: 'relative', zIndex: 10, padding: '110px 48px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <Motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ textAlign: 'center', marginBottom: '64px' }}>
            <span style={{ display: 'inline-block', padding: '4px 14px', background: 'rgba(0,229,160,0.08)', border: '1px solid rgba(0,229,160,0.2)', borderRadius: '20px', fontSize: '0.72rem', color: '#00E5A0', letterSpacing: '0.06em', marginBottom: '18px' }}>HOW IT WORKS</span>
            <h2 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.9rem)', fontWeight: 800, letterSpacing: '-0.03em', color: '#f0f0f0', marginBottom: '14px', lineHeight: 1.1 }}>
              From upload to insights<br />
              <span style={{ background: 'linear-gradient(135deg, #00D4FF, #00E5A0)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>in four steps.</span>
            </h2>
            <p style={{ fontSize: '0.95rem', color: 'rgba(255,255,255,0.4)', maxWidth: '460px', margin: '0 auto', lineHeight: 1.7 }}>No fluff. No lengthy onboarding. Drop your resume, get a comprehensive breakdown that actually helps you improve.</p>
          </Motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
            {steps.map((step, i) => <StepCard key={step.title} {...step} delay={i * 0.1} />)}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" style={{ position: 'relative', zIndex: 10, padding: '110px 48px', background: 'rgba(13,17,23,0.6)', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="landing-feature-grid" style={{ maxWidth: '1200px', margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '72px', alignItems: 'center' }}>
          <Motion.div initial={{ opacity: 0, x: -28 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
            <span style={{ display: 'inline-block', padding: '4px 14px', background: 'rgba(255,179,71,0.08)', border: '1px solid rgba(255,179,71,0.2)', borderRadius: '20px', fontSize: '0.72rem', color: '#FFB347', letterSpacing: '0.06em', marginBottom: '18px' }}>EVERYTHING YOU NEED</span>
            <h2 style={{ fontSize: 'clamp(1.7rem, 3.5vw, 2.5rem)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, color: '#f0f0f0', marginBottom: '18px' }}>
              Not just a score.<br />
              <span style={{ background: 'linear-gradient(135deg, #FFB347, #FF6B6B)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>A full diagnosis.</span>
            </h2>
            <p style={{ fontSize: '0.92rem', color: 'rgba(255,255,255,0.4)', lineHeight: 1.75, marginBottom: '32px' }}>
              Most ATS checkers give you a number and leave you guessing. ResumeAI breaks down every dimension of your resume and tells you exactly what to fix — and in what order.
            </p>
            <button onClick={handleAnalyseClick} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 26px', background: 'linear-gradient(135deg, #00D4FF, #00E5A0)', border: 'none', borderRadius: '10px', color: '#05070d', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer', fontFamily: 'inherit' }}>
              Get Your Free Analysis <ArrowRight size={15} />
            </button>
          </Motion.div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {features.map((f, i) => <FeatureRow key={f.title} {...f} index={i} />)}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section style={{ position: 'relative', zIndex: 10, padding: '130px 48px', textAlign: 'center', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, rgba(0,212,255,0.04) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <Motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          style={{ maxWidth: '620px', margin: '0 auto', position: 'relative' }}>
          <span style={{ display: 'inline-block', padding: '4px 14px', background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)', borderRadius: '20px', fontSize: '0.72rem', color: '#00D4FF', letterSpacing: '0.06em', marginBottom: '22px' }}>
            {user ? `WELCOME BACK, ${user.name?.toUpperCase().split(' ')[0] || 'USER'}` : 'FREE TO USE. NO SIGN-UP.'}
          </span>
          <h2 style={{ fontSize: 'clamp(1.9rem, 5vw, 3.2rem)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.08, color: '#f0f0f0', marginBottom: '18px' }}>
            Your next job starts with{' '}
            <span style={{ background: 'linear-gradient(135deg, #00D4FF, #00E5A0)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>a better resume.</span>
          </h2>
          <p style={{ fontSize: '0.97rem', color: 'rgba(255,255,255,0.4)', lineHeight: 1.75, marginBottom: '36px' }}>
            Drop your PDF and find out exactly where you stand — before a recruiter's ATS system makes that decision for you.
          </p>
          <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={handleAnalyseClick} style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', fontSize: '0.97rem', padding: '15px 38px', background: 'linear-gradient(135deg, #00D4FF, #00E5A0)', border: 'none', borderRadius: '11px', color: '#05070d', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
              {user ? 'Go to Dashboard' : 'Analyse My Resume Now'} <ArrowRight size={17} />
            </button>
            {!user && (
              <button onClick={openRegister}
                style={{ padding: '15px 28px', background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '11px', color: 'rgba(255,255,255,0.55)', fontSize: '0.97rem', cursor: 'pointer', fontFamily: 'inherit' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.35)'; e.currentTarget.style.color = '#f0f0f0' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; e.currentTarget.style.color = 'rgba(255,255,255,0.55)' }}>
                Create Account Free
              </button>
            )}
          </div>
        </Motion.div>
      </section>

      {/* ── FOOTER ── */}

<footer className="landing-footer">
  <div className="landing-footer-inner">
    <div className="landing-footer-grid">

      {/* Brand */}
      <div className="landing-footer-brand">
        <a href="/" className="landing-footer-logo">
          <img src="/logo.png" alt="ResumeAI logo" />
          ResumeAI
        </a>

        <p>
          Practical resume insights to help you prepare
          for your next opportunity.
        </p>

        <a
          className="landing-footer-social"
          href="https://github.com/ShobhitGupta1512/ai-resume-analyser"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="ResumeAI GitHub repository"
        >
          <Github size={17} />
        </a>
      </div>

      {/* Product */}
      <nav className="landing-footer-column" aria-label="Product links">
        <h2>Product</h2>
        <a href="#how-it-works">How it works</a>
        <a href="#features">Features</a>
        <button type="button" onClick={handleAnalyseClick}>
          Analyse a resume
        </button>
      </nav>

      {/* Workspace */}
      <nav className="landing-footer-column" aria-label="Workspace links">
        <h2>Workspace</h2>
        <button
          type="button"
          onClick={() => user ? navigate('/dashboard') : openLogin()}
        >
          Dashboard
        </button>
        <button
          type="button"
          onClick={() => user ? navigate('/history') : openLogin()}
        >
          Analysis history
        </button>
        <button
          type="button"
          onClick={() => user ? navigate('/analysis') : openLogin()}
        >
          New analysis
        </button>
      </nav>

      {/* Account */}
      <nav className="landing-footer-column" aria-label="Account links">
        <h2>Account</h2>

        {user ? (
          <>
            <button type="button" onClick={() => navigate('/dashboard')}>
              My dashboard
            </button>
            <button type="button" onClick={handleLogout}>
              Sign out
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={openLogin}>
              Sign in
            </button>
            <button type="button" onClick={openRegister}>
              Create an account
            </button>
          </>
        )}
      </nav>

      {/* Developer connections */}
      <div className="landing-footer-column landing-footer-connect">
        <h2>Connect With Me</h2>

        {PORTFOLIO_URL && (
          <a href={PORTFOLIO_URL} target="_blank" rel="noopener noreferrer">
            <Globe size={15} />
            Portfolio
          </a>
        )}

        <a href="https://github.com/ShobhitGupta1512" target="_blank" rel="noopener noreferrer">
          <Github size={15} />
          GitHub
        </a>

        {LINKEDIN_URL && (
          <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
            <Linkedin size={15} />
            LinkedIn
          </a>
        )}

        {CONTACT_EMAIL && (
          <a href={`mailto:${CONTACT_EMAIL}`}>
            <Mail size={15} />
            Email me
          </a>
        )}
      </div>

    </div>

    {/* Bottom */}
    <div className="landing-footer-bottom">
      <span>
        © {new Date().getFullYear()} ResumeAI. All rights reserved.
      </span>

      <span>
        Designed & Developed with care by Shobhit Kumar.
      </span>
    </div>
  </div>
</footer>

      <style>{`
        .landing-footer {
          position: relative;
          z-index: 10;
          border-top: 1px solid rgba(255,255,255,.1);
          background: #171b23;
          color: #e8ebf1;
        }
        .landing-footer-inner { width: min(1200px, 100%); margin: 0 auto; padding: 48px 32px 22px; }
        .landing-footer-grid { display: grid; grid-template-columns: 1.35fr repeat(4, minmax(0, 1fr)); gap: 30px; padding: 0 0 38px; }
        .landing-footer-brand { min-width: 0; }
        .landing-footer-logo { display: inline-flex; align-items: center; gap: 9px; color: #f5f7fa; font-size: 1.05rem; font-weight: 800; letter-spacing: -.025em; }
        .landing-footer-logo > img { width: 30px; height: 30px; display: block; border-radius: 8px; object-fit: cover; }
        .landing-footer-brand p { max-width: 230px; margin: 15px 0 17px; color: #9ba4b2; font-size: .78rem; line-height: 1.7; }
        .landing-footer-social { width: 34px; height: 34px; display: inline-grid; place-items: center; border: 1px solid rgba(255,255,255,.14); border-radius: 50%; color: #c7ced8; transition: color .18s ease, border-color .18s ease, background .18s ease; }
        .landing-footer-social:hover { color: #fff; border-color: rgba(114,216,238,.5); background: rgba(114,216,238,.1); }
        .landing-footer-column { min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 11px; }
        .landing-footer-column h2 { margin: 4px 0 7px; color: #f1f3f6; font-size: .86rem; font-weight: 750; letter-spacing: 0; }
        .landing-footer-column a, .landing-footer-column button, .landing-footer-column span { padding: 0; border: 0; color: #aab2bf; background: none; font: 500 .76rem var(--font-body, system-ui, sans-serif); line-height: 1.5; text-align: left; text-decoration: none; }
        .landing-footer-column a:hover, .landing-footer-column button:hover { color: #75ddec; }
        .landing-footer-column button { cursor: pointer; }
        .landing-footer-bottom { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-top: 18px; border-top: 1px solid rgba(255,255,255,.1); color: #818b99; font-size: .7rem; }
        @media (max-width: 900px) { .hamburger-btn { display: flex !important; } }
        @media (max-width: 768px) {
          .landing-hero-wrap { min-height: auto !important; padding: 98px 20px 48px !important; }
          .landing-hero-grid, .landing-feature-grid { grid-template-columns: minmax(0, 1fr) !important; gap: 38px !important; max-width: 560px !important; }
          .landing-hero-copy { min-width: 0; }
          .landing-hero-title { font-size: clamp(2rem, 9vw, 3rem) !important; }
          .landing-hero-preview { width: 100%; }
          .landing-scroll-indicator { margin-top: -20px !important; margin-bottom: 34px !important; }
          section { padding-left: 20px !important; padding-right: 20px !important; }
          .landing-footer-inner { padding: 40px 24px 20px; }
          .landing-footer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px 22px; }
          .landing-footer-brand, .landing-footer-connect { grid-column: 1 / -1; }
          .landing-footer-brand p { max-width: 360px; }
          .landing-footer-bottom { align-items: flex-start; flex-direction: column; gap: 8px; }
        }
        @media (max-width: 560px) {
          .landing-stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 24px !important; }
        }
        @media (max-width: 420px) {
          .landing-footer-grid { grid-template-columns: minmax(0, 1fr); }
          .landing-footer-brand, .landing-footer-connect { grid-column: auto; }
        }

        /* Developer connection links: same size and colours as the other columns */
        .landing-footer-column.landing-footer-connect a { display: inline-flex; align-items: center; gap: 8px; transition: color .18s ease, transform .18s ease; }
        .landing-footer-connect a svg { flex-shrink: 0; }
        .landing-footer-column.landing-footer-connect a:hover { transform: translateX(3px); }
      `}</style>
    </div>
  )
}