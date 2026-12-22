import React, { useEffect, useState } from 'react'
import {
  GiftFill,
  GraphUpArrow,
  LightningChargeFill,
  PersonPlusFill,
  QrCodeScan,
  StarFill,
  TrophyFill,
  Wallet2,
} from 'react-bootstrap-icons'
import styles from './LoyaltyShowcase.module.css'

// Illustrative preview for the login hero; it does not show real program data.

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function useCountUp(target: number, duration = 1800, delay = 0) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (prefersReducedMotion()) { setValue(target); return }
    let raf = 0
    let start = 0
    const timer = setTimeout(() => {
      const tick = (t: number) => {
        if (!start) start = t
        const p = Math.min((t - start) / duration, 1)
        setValue(target * (1 - Math.pow(1 - p, 3))) // ease-out cubic
        if (p < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, delay)
    return () => { clearTimeout(timer); cancelAnimationFrame(raf) }
  }, [target, duration, delay])
  return value
}

const EVENTS = [
  { icon: QrCodeScan, tone: 'gold', title: 'Coupon scanned', meta: 'Retailer · Indore', value: '+120 pts' },
  { icon: Wallet2, tone: 'green', title: 'Redemption approved', meta: 'Bank transfer', value: '₹1,500' },
  { icon: TrophyFill, tone: 'violet', title: 'Tier upgraded', meta: 'Silver → Gold', value: 'Gold' },
  { icon: PersonPlusFill, tone: 'blue', title: 'New mechanic enrolled', meta: 'Nagpur', value: 'KYC ✓' },
  { icon: GiftFill, tone: 'gold', title: 'Bonus credited', meta: 'Festive campaign', value: '+500 pts' },
] as const

const BARS = [38, 52, 44, 68, 58, 82, 96]
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const COINS = [
  { left: '6%', delay: '0s', size: 22, dur: '9s' },
  { left: '22%', delay: '3.2s', size: 16, dur: '11s' },
  { left: '48%', delay: '1.4s', size: 20, dur: '10s' },
  { left: '70%', delay: '5s', size: 14, dur: '12s' },
  { left: '88%', delay: '2.4s', size: 18, dur: '9.5s' },
]

const RING_R = 40
const RING_C = 2 * Math.PI * RING_R

export default function LoyaltyShowcase() {
  const members = useCountUp(12480, 1800, 500)
  const points = useCountUp(8.6, 1800, 650)
  const redemptions = useCountUp(3214, 1800, 800)
  const progress = useCountUp(72, 1600, 900)

  const [eventIndex, setEventIndex] = useState(0)
  useEffect(() => {
    if (prefersReducedMotion()) return
    const id = setInterval(() => setEventIndex((i) => (i + 1) % EVENTS.length), 3200)
    return () => clearInterval(id)
  }, [])
  const event = EVENTS[eventIndex]
  const EventIcon = event.icon

  return (
    <div className={styles.stage} aria-hidden="true">
      {COINS.map((c, i) => (
        <span
          key={i}
          className={styles.coin}
          style={{ left: c.left, width: c.size, height: c.size, animationDelay: c.delay, animationDuration: c.dur }}
        >
          <StarFill size={c.size * 0.45} />
        </span>
      ))}

      {/* Overview card */}
      <div className={`${styles.glass} ${styles.overview}`}>
        <div className={styles.cardHead}>
          <span><GraphUpArrow size={14} /> Program overview</span>
          <span className={styles.preview}><i /> Preview</span>
        </div>
        <div className={styles.stats}>
          <div>
            <strong>{Math.round(members).toLocaleString('en-IN')}</strong>
            <small>Members</small>
          </div>
          <div>
            <strong className={styles.goldText}>{points.toFixed(1)}L</strong>
            <small>Points issued</small>
          </div>
          <div>
            <strong>{Math.round(redemptions).toLocaleString('en-IN')}</strong>
            <small>Redemptions</small>
          </div>
        </div>
        <div className={styles.chart}>
          {BARS.map((h, i) => (
            <div key={i} className={styles.barCol}>
              <div
                className={`${styles.bar} ${i === BARS.length - 1 ? styles.barHot : ''}`}
                style={{ height: `${h}%`, animationDelay: `${0.6 + i * 0.08}s` }}
              />
              <span>{DAYS[i]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tier card */}
      <div className={`${styles.glass} ${styles.tier}`}>
        <div className={styles.ringWrap}>
          <svg viewBox="0 0 100 100" className={styles.ring}>
            <defs>
              <linearGradient id="gro-ring" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffe27a" />
                <stop offset="100%" stopColor="#d9a900" />
              </linearGradient>
            </defs>
            <circle cx="50" cy="50" r={RING_R} className={styles.ringTrack} />
            <circle
              cx="50"
              cy="50"
              r={RING_R}
              className={styles.ringValue}
              strokeDasharray={RING_C}
              strokeDashoffset={RING_C * (1 - progress / 100)}
            />
          </svg>
          <div className={styles.ringLabel}>
            <TrophyFill size={16} />
            <strong>{Math.round(progress)}%</strong>
          </div>
        </div>
        <div className={styles.tierText}>
          <small>Gold member</small>
          <span>to Diamond tier</span>
        </div>
        <div className={styles.tierSteps}>
          <i className={styles.done} /> <i className={styles.done} /> <i />
        </div>
      </div>

      {/* Activity toast */}
      <div key={eventIndex} className={`${styles.glass} ${styles.toast}`}>
        <span className={`${styles.toastIcon} ${styles[event.tone]}`}>
          <EventIcon size={16} />
        </span>
        <div className={styles.toastBody}>
          <strong>{event.title}</strong>
          <small>{event.meta}</small>
        </div>
        <span className={styles.toastValue}>{event.value}</span>
        <span className={styles.toastTimer} />
      </div>

      {/* Small floating chip */}
      <div className={`${styles.glass} ${styles.chip}`}>
        <LightningChargeFill size={13} /> Instant rewards
      </div>
    </div>
  )
}
