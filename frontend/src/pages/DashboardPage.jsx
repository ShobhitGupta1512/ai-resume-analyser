import { motion as Motion, useReducedMotion } from 'framer-motion'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, RotateCcw, Download, Clock3 } from 'lucide-react'

import useResumeStore   from '../store/resumeStore'
import SiteNavbar, { NavbarAction } from '../components/SiteNavbar'
import ATSGauge         from '../components/dashboard/ATSGauge'
import ScoreBreakdown   from '../components/dashboard/ScoreBreakdown'
import SkillBadges      from '../components/dashboard/SkillBadges'
import SectionCards     from '../components/dashboard/SectionCards'
import FeedbackPanel    from '../components/dashboard/FeedbackPanel'
import JobMatchPanel    from '../components/dashboard/JobMatchPanel'

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = `
.db {
  --db-bg: var(--bg-base, #0A0A0F);
  --db-surface: #11131C;
  --db-line: var(--border-subtle, rgba(255,255,255,0.08));
  --db-text: var(--text-primary, #F5F7FA);
  --db-muted: #9AA1B2;
  --db-accent: var(--accent-cyan, #00D4FF);
  min-height: 100vh;
  background: var(--db-bg);
  color: var(--db-text);
  font-family: var(--font-body, system-ui, sans-serif);
}
.db *, .db *::before, .db *::after { box-sizing: border-box; }
.db-wrap { max-width: 1120px; margin: 0 auto; padding: 0 24px; }
.db-btn {
  display: inline-flex; align-items: center; gap: 7px; padding: 9px 14px;
  border-radius: 9px; border: 1px solid var(--db-line); background: transparent;
  color: var(--db-text); font: 500 0.82rem var(--font-body, system-ui); cursor: pointer;
  transition: background .2s, border-color .2s;
}
.db-btn:hover { background: rgba(255,255,255,0.07); border-color: rgba(255,255,255,0.2); }
.db-primary, .db-primary:hover { background: var(--db-accent); border-color: var(--db-accent); color: #05070D; font-weight: 700; }
.db-primary:hover { filter: brightness(1.1); }
.db-btn:focus-visible { outline: 2px solid var(--db-accent); outline-offset: 2px; }

.db-main { padding-top: 48px; padding-bottom: 96px; }
.db-hero { display: grid; grid-template-columns: 1fr auto; gap: 24px; align-items: end; }
.db h1 { margin: 0; font-family: var(--font-display, inherit); font-size: clamp(2rem, 4.5vw, 3.25rem); line-height: 1.1; letter-spacing: -0.035em; }
.db-sub { margin: 12px 0 0; max-width: 56ch; color: var(--db-muted); line-height: 1.65; }
.db-grade { font-family: var(--font-display, inherit); font-size: clamp(4rem, 10vw, 7rem); font-weight: 800; line-height: .85; }
.db-scale { grid-column: 1 / -1; margin-top: 8px; }
.db-track { position: relative; height: 6px; border-radius: 6px; background: rgba(255,255,255,0.08); }
.db-fill { height: 100%; border-radius: inherit; }
.db-pin { position: absolute; top: -5px; width: 3px; height: 16px; border-radius: 2px; background: #fff; transform: translateX(-50%); }
.db-ticks { display: flex; justify-content: space-between; margin-top: 10px; color: var(--db-muted); font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.db-block { margin-top: 56px; scroll-margin-top: 120px; }
.db-block h2 { margin: 0 0 16px; font-family: var(--font-display, inherit); font-size: 1.25rem; letter-spacing: -0.015em; }
.db-split { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1.7fr); gap: 20px; align-items: start; }
.db-pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 20px; align-items: start; }

.db-empty { max-width: 640px; padding-top: clamp(64px, 14vh, 140px); }
.db-empty .db-btn { margin-top: 28px; padding: 13px 22px; font-size: 0.92rem; }

@media (max-width: 800px) {
  .db-split { grid-template-columns: minmax(0,1fr); }
  .db-wrap { padding: 0 16px; }
  .db-main { padding-top: 32px; }
  .db-empty { padding-top: 64px; }
}
@media (prefers-reduced-motion: reduce) { .db * { transition: none !important; } }
@media screen and (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth; } }
@media print {
  .db { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .db-block { break-inside: avoid; }
}
`

function gradeColor(grade) {
  if (grade.startsWith('A')) return '#00E5A0'
  if (grade.startsWith('B')) return '#00D4FF'
  if (grade.startsWith('C')) return '#FFB800'
  if (grade === '—') return '#9AA1B2'
  return '#FF4D6A'
}

// ─── Layout pieces ────────────────────────────────────────────────────────────
function Navbar({ fileName, links = [], children }) {
  return (
    <SiteNavbar brandSuffix={fileName} links={links}>
      {children}
    </SiteNavbar>
  )
}

function Block({ id, title, children }) {
  return (
    <section id={id} className="db-block" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      {children}
    </section>
  )
}

// ─── Hero: score on a 0–100 scale ─────────────────────────────────────────────
function Hero({ atsScore, reduceMotion }) {
  const score = atsScore.totalScore ?? 0
  const grade = atsScore.grade ?? '—'
  const position = `${Math.min(100, Math.max(0, score))}%`
  const color = gradeColor(grade)
  const transition = { duration: reduceMotion ? 0 : 1, ease: [0.16, 1, 0.3, 1] }

  return (
    <div className="db-hero">
      <div>
        <h1>Your resume scores {score} out of 100</h1>
        <p className="db-sub">
          {atsScore.label && <>{atsScore.label}. </>}
          The breakdown below shows where your points come from.
        </p>
      </div>
      <div className="db-grade" style={{ color }} aria-label={`Grade ${grade}`}>{grade}</div>

      <div className="db-scale" role="meter" aria-label="Resume score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}>
        <div className="db-track">
          <Motion.div className="db-fill" style={{ background: color }} initial={{ width: 0 }} animate={{ width: position }} transition={transition} />
          <Motion.span className="db-pin" initial={{ left: '0%' }} animate={{ left: position }} transition={transition} />
        </div>
        <div className="db-ticks" aria-hidden="true">
          {[0, 25, 50, 75, 100].map(n => <span key={n}>{n}</span>)}
        </div>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const navigate      = useNavigate()
  const location      = useLocation()
  const reduceMotion  = useReducedMotion()
  const clearAnalysis = useResumeStore(s => s.clearAnalysis)
  const fileName      = useResumeStore(s => s.rawFile?.name ?? null)
  const sections      = useResumeStore(s => s.sections)
  const sectionDetection = useResumeStore(s => s.sectionDetection)
  const skills        = useResumeStore(s => s.skills)
  const atsScore      = useResumeStore(s => s.atsScore)
  const matchResult   = useResumeStore(s => s.matchResult)
  const feedback      = useResumeStore(s => s.feedback)

  // Before the first analysis
  if (!atsScore) {
    return (
      <div className="db">
        <style>{styles}</style>
        <Navbar />
        <main className="db-wrap">
          <div className="db-empty">
            <h1>See how your resume reads to an ATS</h1>
            <p className="db-sub">
              Analyse a resume to get your score, the skills we detect, and a check of each section.
            </p>
            <button type="button" className="db-btn db-primary" onClick={() => navigate('/analysis')}>
              Analyse a resume
            </button>
          </div>
        </main>
      </div>
    )
  }

  const hasNextSteps = Boolean(matchResult || feedback)
  const links = [
    ['score', 'Score'],
    ['skills', 'Skills'],
    ['sections', 'Sections'],
    ...(hasNextSteps ? [['improve', 'Improve']] : []),
  ]

  function handleReset() {
    clearAnalysis()
    navigate('/analysis')
  }

  function handleBack() {
    navigate(location.pathname.startsWith('/history/') ? '/history' : '/analysis')
  }

  return (
    <div className="db">
      <style>{styles}</style>

      <Navbar fileName={fileName} links={links}>
        <NavbarAction icon={ArrowLeft} label="Back" onClick={handleBack} />
        <NavbarAction icon={Clock3} label="History" onClick={() => navigate('/history')} />
        <NavbarAction icon={Download} label="Save as PDF" onClick={() => window.print()} />
        <NavbarAction icon={RotateCcw} label="New analysis" onClick={handleReset} primary />
      </Navbar>

      <Motion.main
        className="db-wrap db-main"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.4 }}
      >
        <Hero atsScore={atsScore} reduceMotion={reduceMotion} />

        <Block id="score" title="Score breakdown">
          <div className="db-split">
            <ATSGauge atsScore={atsScore} />
            <ScoreBreakdown atsScore={atsScore} />
          </div>
        </Block>

        <Block id="skills" title="Skills found">
          <SkillBadges skills={skills} />
        </Block>

        <Block id="sections" title="Resume sections">
          <SectionCards sections={sections} sectionDetection={sectionDetection} />
        </Block>

        {hasNextSteps && (
          <Block id="improve" title="How to improve">
            <div className="db-pair">
              {matchResult && <JobMatchPanel matchResult={matchResult} />}
              {feedback && <FeedbackPanel feedback={feedback} />}
            </div>
          </Block>
        )}
      </Motion.main>
    </div>
  )
}