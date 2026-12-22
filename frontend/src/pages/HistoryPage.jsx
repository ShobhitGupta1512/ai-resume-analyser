import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Clock3, FileText, Plus, Trash2 } from 'lucide-react'
import { deleteHistory, getHistory } from '../services/api'
import SiteNavbar, { NavbarAction } from '../components/SiteNavbar'

const styles = `
.history-page { min-height:100vh; color:var(--text-primary,#f5f7fa); background:radial-gradient(circle at top left,rgba(0,212,255,.09),transparent 28rem),var(--bg-base,#0a0a0f); font-family:var(--font-body,system-ui,sans-serif); }
.history-wrap { width:min(1120px,calc(100% - 48px)); margin:0 auto; }
.history-btn { min-height:38px; display:inline-flex; align-items:center; justify-content:center; gap:7px; padding:0 12px; border:1px solid var(--border-subtle,rgba(255,255,255,.1)); border-radius:9px; background:transparent; color:inherit; cursor:pointer; }
.history-btn:hover { background:rgba(255,255,255,.07); }
.history-btn.primary { color:#05070d; border-color:transparent; background:var(--accent-cyan,#00d4ff); }
.history-main { padding:48px 0 90px; }
.history-header { display:flex; align-items:end; justify-content:space-between; gap:20px; margin-bottom:24px; }
.history-header h1 { margin:7px 0 0; font-size:clamp(2rem,5vw,3.2rem); letter-spacing:-.04em; }
.history-eyebrow { display:flex; align-items:center; gap:7px; color:var(--accent-cyan,#00d4ff); font-size:.72rem; text-transform:uppercase; letter-spacing:.12em; }
.history-list { display:grid; gap:12px; }
.history-card { display:grid; grid-template-columns:auto minmax(0,1fr) auto auto; align-items:center; gap:16px; padding:16px; border:1px solid var(--border-subtle,rgba(255,255,255,.08)); border-radius:15px; background:rgba(17,19,28,.82); }
.history-card-icon { width:42px; height:42px; display:grid; place-items:center; border-radius:11px; color:var(--accent-cyan,#00d4ff); background:rgba(0,212,255,.08); border:1px solid rgba(0,212,255,.16); }
.history-card-main { min-width:0; }
.history-card-main strong { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.history-card-main span { display:block; margin-top:5px; color:var(--text-secondary,#9aa1b2); font-size:.78rem; }
.history-score { min-width:86px; text-align:right; }
.history-score strong { display:block; font-size:1.25rem; }
.history-score span { color:var(--text-secondary,#9aa1b2); font-size:.7rem; }
.history-delete { width:38px; height:38px; display:grid; place-items:center; border:1px solid var(--border-subtle,rgba(255,255,255,.08)); border-radius:9px; color:#ff8295; background:transparent; cursor:pointer; }
.history-delete:hover { background:rgba(255,130,149,.09); }
.history-empty { padding:58px 24px; text-align:center; border:1px dashed var(--border-subtle,rgba(255,255,255,.12)); border-radius:16px; color:var(--text-secondary,#9aa1b2); }
.history-error { margin-bottom:16px; color:#ff8295; }
@media (max-width:640px) {
  .history-wrap { width:calc(100% - 30px); }
  .history-card { grid-template-columns:auto minmax(0,1fr) auto; }
  .history-card-icon { display:none; }
  .history-score { min-width:64px; }
}
`

function formatDate(value) {
  if (!value) return 'Unknown date'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Unknown date'
    : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function scoreValue(entry) {
  if (typeof entry?.atsScore === 'number') return entry.atsScore
  return entry?.atsScore?.totalScore ?? null
}

export default function HistoryPage() {
  const navigate = useNavigate()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getHistory()
      .then((response) => {
        if (active) setHistory(Array.isArray(response.history) ? response.history : [])
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load resume history.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  async function handleDelete(id) {
    if (!window.confirm('Delete this resume from your history?')) return
    try {
      await deleteHistory(id)
      setHistory((items) => items.filter((item) => String(item._id) !== String(id)))
    } catch (err) {
      setError(err.message || 'Could not delete the history entry.')
    }
  }

  return (
    <div className="history-page">
      <style>{styles}</style>
      <SiteNavbar>
        <NavbarAction icon={ArrowLeft} label="Back" onClick={() => navigate('/analysis')} />
        <NavbarAction icon={Plus} label="New analysis" onClick={() => navigate('/analysis')} primary />
      </SiteNavbar>

      <main className="history-wrap history-main">
        <div className="history-header">
          <div>
            <div className="history-eyebrow"><Clock3 size={13} /> Analysis history</div>
            <h1>Previously analysed resumes</h1>
          </div>
        </div>

        {error && <div className="history-error">{error}</div>}
        {loading ? (
          <div className="history-empty">Loading your resume history...</div>
        ) : history.length === 0 ? (
          <div className="history-empty">
            <FileText size={28} />
            <p>You have not analysed a resume yet.</p>
            <button type="button" className="history-btn primary" onClick={() => navigate('/analysis')}>
              <Plus size={15} /> Analyse your first resume
            </button>
          </div>
        ) : (
          <div className="history-list">
            {history.map((entry) => {
              const score = scoreValue(entry)
              return (
                <article className="history-card" key={String(entry._id)}>
                  <div className="history-card-icon"><FileText size={19} /></div>
                  <button
                    type="button"
                    className="history-card-main"
                    style={{ border: 0, background: 'transparent', color: 'inherit', textAlign: 'left', cursor: 'pointer', padding: 0 }}
                    onClick={() => navigate(`/history/${entry._id}`)}
                  >
                    <strong>{entry.fileName || 'Resume'}</strong>
                    <span>{formatDate(entry.uploadedAt)}</span>
                  </button>
                  <div className="history-score">
                    <strong>{score == null ? '—' : `${score}/100`}</strong>
                    <span>{entry.grade || 'Saved report'}</span>
                  </div>
                  <button
                    type="button"
                    className="history-delete"
                    onClick={() => handleDelete(entry._id)}
                    aria-label={`Delete ${entry.fileName || 'resume'}`}
                    title="Delete"
                  >
                    <Trash2 size={15} />
                  </button>
                </article>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
