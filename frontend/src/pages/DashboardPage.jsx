import { motion as Motion }     from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { FileText, ArrowLeft, RotateCcw, Download } from 'lucide-react'

import useResumeStore   from '../store/resumeStore'
import ATSGauge         from '../components/dashboard/ATSGauge'
import ScoreBreakdown   from '../components/dashboard/ScoreBreakdown'
import SkillBadges      from '../components/dashboard/SkillBadges'
import SectionCards     from '../components/dashboard/SectionCards'
import FeedbackPanel    from '../components/dashboard/FeedbackPanel'
import JobMatchPanel    from '../components/dashboard/JobMatchPanel'

// ─── Stagger container variants ───────────────────────────────────────────────
const container = {
  hidden: {},
  show:   { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
}
const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } },
}

// ─── Minimal top navbar ───────────────────────────────────────────────────────
function Navbar({ fileName, onReset }) {
  const navigate = useNavigate()

  return (
    <nav style={{
      position: 'sticky', top: 0, zIndex: 50,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '16px 40px',
      background: 'rgba(10,10,15,0.85)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid var(--border-subtle, rgba(255,255,255,0.07))',
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{
          width: '30px', height: '30px', borderRadius: '8px',
          background: 'linear-gradient(135deg, var(--accent-cyan, #00D4FF), var(--accent-green, #00E5A0))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <FileText size={14} color="#0A0A0F" />
        </div>
        <span style={{
          fontFamily: 'var(--font-display, sans-serif)',
          fontWeight: 800, fontSize: '1rem',
          color: 'var(--text-primary, #fff)',
        }}>
          ResumeAI
        </span>
        {fileName && (
          <span style={{
            fontFamily: 'var(--font-mono, monospace)',
            fontSize: '0.65rem',
            color: 'rgba(255,255,255,0.3)',
            letterSpacing: '0.04em',
            padding: '2px 8px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '6px',
          }}>
            {fileName}
          </span>
        )}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <NavBtn icon={<ArrowLeft size={13} />} label="Back" onClick={() => navigate('/analysis')} />
        <NavBtn icon={<RotateCcw size={13} />} label="New Analysis" onClick={onReset} accent />
      </div>
    </nav>
  )
}

function NavBtn({ icon, label, onClick, accent }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: '6px',
        padding: '7px 14px', borderRadius: '8px', cursor: 'pointer',
        fontFamily: 'var(--font-body, sans-serif)',
        fontSize: '0.78rem', fontWeight: 500,
        background: accent ? 'rgba(0,212,255,0.1)' : 'rgba(255,255,255,0.04)',
        border: `1px solid ${accent ? 'rgba(0,212,255,0.25)' : 'rgba(255,255,255,0.08)'}`,
        color: accent ? 'var(--accent-cyan, #00D4FF)' : 'rgba(255,255,255,0.5)',
        transition: 'all 0.2s',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background = accent ? 'rgba(0,212,255,0.18)' : 'rgba(255,255,255,0.08)'
        e.currentTarget.style.color = accent ? '#00D4FF' : '#fff'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background = accent ? 'rgba(0,212,255,0.1)' : 'rgba(255,255,255,0.04)'
        e.currentTarget.style.color = accent ? 'var(--accent-cyan, #00D4FF)' : 'rgba(255,255,255,0.5)'
      }}
    >
      {icon} {label}
    </button>
  )
}

// ─── Grade banner hero ────────────────────────────────────────────────────────
function HeroBanner({ atsScore }) {
  const score = atsScore?.totalScore ?? 0
  const grade = atsScore?.grade      ?? '—'
  const label = atsScore?.label      ?? ''

  function gradeColor(g) {
    if (['A+','A','A-'].includes(g)) return '#00E5A0'
    if (['B+','B','B-'].includes(g)) return '#00D4FF'
    if (['C+','C','C-'].includes(g)) return '#FFB800'
    return '#FF4D6A'
  }
  const col = gradeColor(grade)

  return (
    <div style={{
      position: 'relative', overflow: 'hidden',
      borderRadius: '20px',
      background: 'rgba(16,18,27,0.9)',
      border: '1px solid rgba(255,255,255,0.07)',
      padding: '36px 40px',
      display: 'flex', alignItems: 'center',
      justifyContent: 'space-between', gap: '24px',
      flexWrap: 'wrap',
    }}>
      {/* Ambient glow blob */}
      <div style={{
        position: 'absolute', top: '-40px', right: '-40px',
        width: '220px', height: '220px', borderRadius: '50%',
        background: `radial-gradient(circle, ${col}18 0%, transparent 70%)`,
        pointerEvents: 'none',
      }} />

      {/* Dot grid */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.025) 1px, transparent 1px)',
        backgroundSize: '22px 22px', borderRadius: 'inherit',
      }} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <p style={{
          fontFamily: 'var(--font-mono, monospace)',
          fontSize: '0.65rem', fontWeight: 600,
          letterSpacing: '0.14em', textTransform: 'uppercase',
          color: 'rgba(255,255,255,0.3)', margin: '0 0 8px',
        }}>
          Analysis Complete
        </p>
        <h1 style={{
          fontFamily: 'var(--font-display, sans-serif)',
          fontSize: 'clamp(1.6rem, 3vw, 2.2rem)',
          fontWeight: 800, letterSpacing: '-0.03em',
          color: '#fff', margin: '0 0 10px',
          lineHeight: 1.15,
        }}>
          Your Resume Quality Score is{' '}
          <span style={{ color: col }}>{score}/100</span>
        </h1>
        <p style={{
          fontFamily: 'var(--font-body, sans-serif)',
          fontSize: '0.9rem', color: 'rgba(255,255,255,0.45)',
          margin: 0, lineHeight: 1.6,
        }}>
          {label} · Scroll down to explore your full breakdown
        </p>
      </div>

      {/* Grade badge */}
      <div style={{
        position: 'relative', zIndex: 1,
        flexShrink: 0,
        width: '80px', height: '80px',
        borderRadius: '16px',
        background: `${col}15`,
        border: `2px solid ${col}40`,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        gap: '2px',
      }}>
        <span style={{
          fontFamily: 'var(--font-mono, monospace)',
          fontSize: '2rem', fontWeight: 800,
          color: col, lineHeight: 1,
          letterSpacing: '-0.03em',
        }}>
          {grade}
        </span>
        <span style={{
          fontFamily: 'var(--font-mono, monospace)',
          fontSize: '0.55rem', color: `${col}80`,
          letterSpacing: '0.1em', textTransform: 'uppercase',
        }}>
          grade
        </span>
      </div>
    </div>
  )
}

// ─── First-visit dashboard ────────────────────────────────────────────────────
function EmptyState() {
  const navigate = useNavigate()

  function startAnalysis() {
    navigate('/analysis')
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-base, #0A0A0F)',
      position: 'relative',
    }}>
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0,
        backgroundImage: `
          linear-gradient(rgba(0,212,255,0.025) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,212,255,0.025) 1px, transparent 1px)
        `,
        backgroundSize: '60px 60px',
      }} />

      <Navbar onReset={startAnalysis} />

      <main style={{
        position: 'relative', zIndex: 1,
        maxWidth: '900px', margin: '0 auto',
        padding: 'clamp(48px, 10vh, 100px) 24px',
      }}>
        <Motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          style={{
            borderRadius: '20px',
            border: '1px solid rgba(255,255,255,0.08)',
            background: 'rgba(16,18,27,0.88)',
            padding: 'clamp(28px, 6vw, 56px)',
          }}
        >
          <p style={{
            fontFamily: 'var(--font-mono, monospace)',
            fontSize: '0.68rem', letterSpacing: '0.14em',
            textTransform: 'uppercase', color: '#00D4FF',
          }}>
            Your dashboard
          </p>
          <h1 style={{
            fontFamily: 'var(--font-display, sans-serif)',
            fontSize: 'clamp(1.8rem, 5vw, 2.8rem)',
            fontWeight: 800, color: '#fff', margin: '12px 0',
          }}>
            Welcome to ResumeAI
          </h1>
          <p style={{
            maxWidth: '560px',
            fontFamily: 'var(--font-body, sans-serif)',
            fontSize: '0.95rem', lineHeight: 1.7,
            color: 'rgba(255,255,255,0.55)',
          }}>
            Your account is ready. Start an analysis to see your ATS score,
            detected skills, and resume sections here.
          </p>
          <button
            onClick={startAnalysis}
            style={{
              marginTop: '20px', padding: '12px 20px',
              borderRadius: '10px', cursor: 'pointer',
              background: 'linear-gradient(135deg, #00D4FF, #00E5A0)',
              border: 'none', color: '#05070d',
              fontFamily: 'var(--font-body, sans-serif)',
              fontSize: '0.9rem', fontWeight: 700,
            }}
          >
            Analyse a Resume →
          </button>
        </Motion.section>
      </main>
    </div>
  )
}

// ─── Main Dashboard Page ──────────────────────────────────────────────────────
export default function DashboardPage() {
  const navigate      = useNavigate()
  const clearAnalysis = useResumeStore(s => s.clearAnalysis)
  const rawFile       = useResumeStore(s => s.rawFile)
  const fileName      = rawFile?.name ?? null
  const sections      = useResumeStore(s => s.sections)
  const sectionDetection = useResumeStore(s => s.sectionDetection)
  const skills        = useResumeStore(s => s.skills)
  const atsScore      = useResumeStore(s => s.atsScore)
  const matchResult   = useResumeStore(s => s.matchResult)
  const feedback      = useResumeStore(s => s.feedback)

  // Keep the dashboard available after sign-in, before the first analysis.
  if (!atsScore) return <EmptyState />

  function handleReset() {
    clearAnalysis()
    navigate('/analysis')
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-base, #0A0A0F)',
      position: 'relative',
    }}>

      {/* Grid texture */}
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0,
        backgroundImage: `
          linear-gradient(rgba(0,212,255,0.025) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,212,255,0.025) 1px, transparent 1px)
        `,
        backgroundSize: '60px 60px',
      }} />

      {/* Navbar */}
      <Navbar fileName={fileName} onReset={handleReset} />

      {/* Page content */}
      <main style={{
        position: 'relative', zIndex: 1,
        maxWidth: '1100px', margin: '0 auto',
        padding: '40px 24px 100px',
      }}>

        <Motion.div
          variants={container}
          initial="hidden"
          animate="show"
          style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
        >

          {/* ── Hero banner ── */}
          <Motion.div variants={fadeUp}>
            <HeroBanner atsScore={atsScore} />
          </Motion.div>

          {/* ── Top row: Gauge + Score Breakdown side by side ── */}
          <Motion.div
            variants={fadeUp}
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.7fr)',
              gap: '20px',
              alignItems: 'start',
            }}
          >
            <ATSGauge atsScore={atsScore} />
            <ScoreBreakdown atsScore={atsScore} />
          </Motion.div>

          {/* ── Skills ── */}
          <Motion.div variants={fadeUp}>
            <SkillBadges skills={skills} />
          </Motion.div>

          {/* ── Section cards ── */}
          <Motion.div variants={fadeUp}>
            <SectionCards sections={sections} sectionDetection={sectionDetection} />
          </Motion.div>

          {/* ── Job match and resume improvement feedback ── */}
          {(matchResult || feedback) && (
            <Motion.div
              variants={fadeUp}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '20px',
              }}
            >
              {matchResult && <JobMatchPanel matchResult={matchResult} />}
              {feedback && <FeedbackPanel feedback={feedback} />}
            </Motion.div>
          )}

        </Motion.div>
      </main>
    </div>
  )
}
