import React, { useState } from 'react'
import Router from 'next/router'
import Image from 'next/image'
import Link from 'next/link'
import { useFormik } from 'formik'
import * as yup from 'yup'
import {
  ArrowRight,
  ExclamationCircleFill,
  Eye,
  EyeSlash,
  Headset,
  Lock,
  Person,
  ShieldCheck,
} from 'react-bootstrap-icons'
import authlogin from '../../assets/images/auth/login.png'
import whitelogo from '../../assets/logo/whitelogo.png'
import { backendPostAuthLogin } from '../../helpers/backend_helper'
import { setLoginAuthToken } from '../../helpers/authHelper'
import styles from './LoginScreen.module.css'

const schema = yup.object().shape({
  username: yup
    .string()
    .trim()
    .required('Username is required')
    .min(8, 'Username must be at least 8 characters')
    .max(50, 'Username must be at most 50 characters'),
  password: yup
    .string()
    .required('Password is required')
    .min(8, 'Password must be at least 8 characters'),
})

// Decorative gear outline drawn as one path so it can rotate smoothly.
function Gear({ className, teeth = 12 }: { className: string; teeth?: number }) {
  const outer = 48
  const inner = 40
  const points: string[] = []
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a1 = (Math.PI * 2 * i) / (teeth * 2)
    const a2 = (Math.PI * 2 * (i + 1)) / (teeth * 2)
    points.push(`${50 + r * Math.cos(a1)},${50 + r * Math.sin(a1)}`)
    points.push(`${50 + r * Math.cos(a2)},${50 + r * Math.sin(a2)}`)
  }
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <polygon points={points.join(' ')} />
      <circle cx="50" cy="50" r="16" />
    </svg>
  )
}

export default function LoginScreen() {
  const [errorMsg, setErrorMsg] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [shaking, setShaking] = useState(false)

  const formik = useFormik({
    initialValues: { username: '', password: '' },
    validationSchema: schema,
    onSubmit: async (values) => {
      setErrorMsg('')
      try {
        const response = await backendPostAuthLogin({
          username: values.username.trim(),
          password: values.password,
        })
        if (response.isError) {
          setErrorMsg(response.message || 'Unable to sign in.')
          setShaking(true)
          return
        }
        const { token, ...user } = response.data
        setLoginAuthToken(token)
        localStorage.setItem('authInfo', JSON.stringify(user))
        await Router.push('/dashboard')
      } catch (error: any) {
        setErrorMsg(error.response?.data?.message || 'Unable to sign in. Please try again.')
        setShaking(true)
      }
    },
  })

  const fieldError = (name: 'username' | 'password') =>
    formik.touched[name] && formik.errors[name] ? formik.errors[name] : ''

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    formik.handleSubmit()
    // Shake when client-side validation blocks the submit.
    const errs = await formik.validateForm()
    if (Object.keys(errs).length) setShaking(true)
  }

  return (
    <div className={styles.page}>
      {/* Brand panel */}
      <aside className={styles.brand}>
        <div className={styles.glow} />
        <Gear className={`${styles.gear} ${styles.gearLg}`} teeth={16} />
        <Gear className={`${styles.gear} ${styles.gearMd}`} teeth={12} />
        <Gear className={`${styles.gear} ${styles.gearSm}`} teeth={10} />

        <div className={styles.brandTop}>
          <Image src={whitelogo} alt="Gajra Gears GRO+" className={styles.logo} priority />
        </div>

        <div className={styles.brandBody}>
          <div className={styles.booklet}>
            <Image src={authlogin} alt="GRO+ program information booklet" priority />
          </div>
          <div className={styles.brandCopy}>
            <span className={styles.eyebrow}>GRO+ Loyalty Program</span>
            <h2>Gajra ka vishwas, aapka vikas.</h2>
            <p>
              Manage retailers, mechanics, rewards and redemptions for the Gajra Gears
              partner network from one place.
            </p>
          </div>
        </div>

        <nav className={styles.brandLinks}>
          <Link href="/catalogue">Catalogue</Link>
          <Link href="/terms&condition">Terms &amp; Conditions</Link>
          <Link href="/privacypolicy">Privacy Policy</Link>
        </nav>
      </aside>

      {/* Form panel */}
      <main className={styles.formSide}>
        <div className={styles.mobileLogo}>
          <Image src={whitelogo} alt="Gajra Gears GRO+" />
        </div>

        <form
          className={`${styles.card} ${shaking ? styles.shake : ''}`}
          onSubmit={onSubmit}
          onAnimationEnd={(e) => e.target === e.currentTarget && setShaking(false)}
          noValidate
        >
          <div className={`${styles.badge} ${styles.stagger1}`}>
            <ShieldCheck size={14} /> Admin portal
          </div>
          <h1 className={styles.stagger2}>Welcome back</h1>
          <p className={`${styles.subtitle} ${styles.stagger2}`}>Sign in to your admin account to continue.</p>

          {errorMsg && (
            <div className={styles.alert} role="alert">
              <ExclamationCircleFill size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className={`${styles.field} ${styles.stagger3}`}>
            <label htmlFor="username">Username</label>
            <div className={`${styles.inputWrap} ${fieldError('username') ? styles.invalid : ''}`}>
              <Person className={styles.inputIcon} size={18} />
              <input
                id="username"
                name="username"
                type="text"
                inputMode="numeric"
                autoComplete="username"
                placeholder="Registered mobile number"
                value={formik.values.username}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </div>
            <div className={styles.error}>{fieldError('username')}</div>
          </div>

          <div className={`${styles.field} ${styles.stagger4}`}>
            <label htmlFor="password">Password</label>
            <div className={`${styles.inputWrap} ${fieldError('password') ? styles.invalid : ''}`}>
              <Lock className={styles.inputIcon} size={18} />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={formik.values.password}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
              <button
                type="button"
                className={styles.toggle}
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div className={styles.error}>{fieldError('password')}</div>
          </div>

          <div className={`${styles.row} ${styles.stagger5}`}>
            <a href="#!" className={styles.link}>Forgot password?</a>
          </div>

          <button type="submit" className={`${styles.submit} ${styles.stagger5}`} disabled={formik.isSubmitting}>
            {formik.isSubmitting ? (
              <>
                <span className={styles.spinner} aria-hidden="true" /> Signing in…
              </>
            ) : (
              <>
                Sign in <ArrowRight className={styles.arrow} size={18} />
              </>
            )}
          </button>

          <div className={`${styles.support} ${styles.stagger6}`}>
            <Headset size={14} /> Need help? <a href="#!" className={styles.link}>Contact support</a>
          </div>
        </form>

        <footer className={styles.footer}>
          © {new Date().getFullYear()} Gajra Gears · Leader in Transmission Gears
          <span className={styles.mobileLinks}>
            <Link href="/catalogue">Catalogue</Link>
            <Link href="/terms&condition">Terms</Link>
            <Link href="/privacypolicy">Privacy</Link>
          </span>
        </footer>
      </main>
    </div>
  )
}
