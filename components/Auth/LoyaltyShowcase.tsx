import React, { useEffect, useState } from 'react'
import {
  AwardFill,
  GiftFill,
  QrCodeScan,
  Shop,
  StarFill,
  Stars,
  TrophyFill,
  Wallet2,
  WrenchAdjustable,
} from 'react-bootstrap-icons'
import styles from './LoyaltyShowcase.module.css'

// Decorative loyalty-network animation for the login hero. No data, purely visual.

// Geometry in the SVG's own units (viewBox 520 x 360); HTML overlays use the same px.
const C = { x: 260, y: 180 }
const NODES = [
  { key: 'retail', x: 110, y: 70, icon: Shop, label: 'Retailers', step: 2 },
  { key: 'mech', x: 410, y: 70, icon: WrenchAdjustable, label: 'Mechanics', step: 2 },
  { key: 'scan', x: 110, y: 290, icon: QrCodeScan, label: 'QR scans', step: 0 },
  { key: 'reward', x: 410, y: 290, icon: GiftFill, label: 'Rewards', step: 3 },
]
// Points flow from partners and scans into the hub, then out to rewards.
const PATHS = [
  'M110,70 Q150,170 260,180',
  'M410,70 Q370,170 260,180',
  'M110,290 Q160,190 260,180',
  'M260,180 Q360,190 410,290',
]
const ORBIT = [StarFill, TrophyFill, Wallet2, AwardFill]
const SPARKLES = [
  { x: 40, y: 180, d: '0s' }, { x: 200, y: 30, d: '1.2s' }, { x: 330, y: 22, d: '2.1s' },
  { x: 490, y: 190, d: '0.6s' }, { x: 250, y: 345, d: '1.7s' }, { x: 175, y: 255, d: '2.6s' },
  { x: 360, y: 120, d: '3.1s' }, { x: 480, y: 330, d: '0.9s' },
]
const STEPS = ['Scan', 'Earn', 'Level up', 'Redeem']

export default function LoyaltyShowcase() {
  const [step, setStep] = useState(0)
  const [motion, setMotion] = useState(true)

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    setMotion(!reduce)
    if (reduce) return
    const id = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 2200)
    return () => clearInterval(id)
  }, [])

  return (
    <div className={styles.wrap} aria-hidden="true">
      <div className={styles.stage}>
        <svg className={styles.svg} viewBox="0 0 520 360">
          <defs>
            <radialGradient id="gro-dot">
              <stop offset="0%" stopColor="#fff6c2" />
              <stop offset="60%" stopColor="#f6c400" />
              <stop offset="100%" stopColor="rgba(246,196,0,0)" />
            </radialGradient>
          </defs>

          {/* Orbit rings */}
          <circle cx={C.x} cy={C.y} r="58" className={styles.ringInner} />
          <circle cx={C.x} cy={C.y} r="95" className={styles.ringMid} />
          <circle cx={C.x} cy={C.y} r="135" className={styles.ringOuter} />

          {/* Connections */}
          {PATHS.map((d, i) => (
            <g key={i}>
              <path d={d} className={styles.line} />
              <path d={d} className={styles.flow} style={{ animationDelay: `${i * -0.4}s` }} />
              {motion &&
                [0, 1].map((n) => (
                  <circle key={n} r="5" fill="url(#gro-dot)">
                    <animateMotion
                      dur="2.4s"
                      repeatCount="indefinite"
                      begin={`${i * 0.35 + n * 1.2}s`}
                      path={d}
                      keyPoints="0;1"
                      keyTimes="0;1"
                      calcMode="spline"
                      keySplines="0.4 0 0.6 1"
                    />
                  </circle>
                ))}
            </g>
          ))}

          {/* Sparkles */}
          {SPARKLES.map((s, i) => (
            <path
              key={i}
              className={styles.sparkle}
              style={{ animationDelay: s.d, transformOrigin: `${s.x}px ${s.y}px` }}
              d={`M${s.x},${s.y - 6} L${s.x + 1.5},${s.y - 1.5} L${s.x + 6},${s.y} L${s.x + 1.5},${s.y + 1.5} L${s.x},${s.y + 6} L${s.x - 1.5},${s.y + 1.5} L${s.x - 6},${s.y} L${s.x - 1.5},${s.y - 1.5}Z`}
            />
          ))}
        </svg>

        {/* Hub */}
        <div className={`${styles.hub} ${step === 1 ? styles.hubActive : ''}`} style={{ left: C.x, top: C.y }}>
          <span className={styles.pulse} />
          <span className={styles.pulse} style={{ animationDelay: '1s' }} />
          <span className={styles.pulse} style={{ animationDelay: '2s' }} />
          <div className={styles.coin}>
            <div className={styles.coinFace}>
              <Stars size={30} />
              <b>GRO+</b>
            </div>
          </div>
        </div>

        {/* Orbiting reward badges */}
        <div className={styles.orbit} style={{ left: C.x, top: C.y }}>
          {ORBIT.map((Icon, i) => (
            <span key={i} className={styles.orbitItem} style={{ transform: `rotate(${i * 90}deg) translateX(95px)` }}>
              <span className={styles.orbitBadge} style={{ transform: `rotate(${-i * 90}deg)` }}>
                <span className={styles.counter}>
                  <Icon size={13} />
                </span>
              </span>
            </span>
          ))}
        </div>

        {/* Network nodes */}
        {NODES.map((n, i) => {
          const Icon = n.icon
          return (
            <div
              key={n.key}
              className={`${styles.node} ${step === n.step ? styles.nodeActive : ''}`}
              style={{ left: n.x, top: n.y, animationDelay: `${0.3 + i * 0.12}s` }}
            >
              <span className={styles.nodeIcon}><Icon size={16} /></span>
              <span>{n.label}</span>
            </div>
          )
        })}
      </div>

      {/* Journey */}
      <div className={styles.journey}>
        <div className={styles.track}>
          <span className={styles.trackFill} style={{ width: `${(step / (STEPS.length - 1)) * 100}%` }} />
        </div>
        {STEPS.map((s, i) => (
          <div key={s} className={`${styles.step} ${i <= step ? styles.stepDone : ''} ${i === step ? styles.stepActive : ''}`}>
            <span className={styles.stepDot} />
            <span className={styles.stepLabel}>{s}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
