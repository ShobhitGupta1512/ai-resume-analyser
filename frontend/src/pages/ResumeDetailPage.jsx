import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { getHistoryEntry } from '../services/api'
import useResumeStore from '../store/resumeStore'
import DashboardPage from './DashboardPage'

export default function ResumeDetailPage() {
  const { resumeId } = useParams()
  const navigate = useNavigate()
  const setRawFile = useResumeStore((state) => state.setRawFile)
  const setResult = useResumeStore((state) => state.setResult)
  const clearAnalysis = useResumeStore((state) => state.clearAnalysis)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    clearAnalysis()

    getHistoryEntry(resumeId)
      .then((response) => {
        if (!active) return
        const entry = response.entry
        if (!entry) throw new Error('Resume details were not found.')

        setRawFile({ name: entry.fileName || 'Saved resume.pdf' })
        const atsScore = typeof entry.atsScore === 'number'
          ? { totalScore: entry.atsScore, grade: entry.grade || '—' }
          : entry.atsScore

        setResult({
          sections: entry.sections,
          sectionDetection: entry.sectionDetection,
          skills: entry.skills,
          atsScore,
          matchResult: entry.matchResult,
          feedback: entry.feedback,
        })
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load this resume.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [clearAnalysis, resumeId, setRawFile, setResult])

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--bg-base, #0a0a0f)', color: 'var(--text-primary, #fff)' }}>
        Loading resume report...
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--bg-base, #0a0a0f)', color: 'var(--text-primary, #fff)', textAlign: 'center', padding: 24 }}>
        <div>
          <p>{error}</p>
          <button type="button" onClick={() => navigate('/history')} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 42, padding: '0 14px', cursor: 'pointer' }}>
            <ArrowLeft size={15} /> Back to history
          </button>
        </div>
      </div>
    )
  }

  return <DashboardPage />
}
