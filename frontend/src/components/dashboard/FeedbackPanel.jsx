import { useState } from 'react'
import { Check, Copy, Sparkles } from 'lucide-react'

const priorityColors = {
  high: '#FF6B7A',
  medium: '#FFB800',
  low: '#00D4FF',
}

function FeedbackList({ title, items, renderItem }) {
  if (!items.length) return null

  return (
    <section>
      <h3 style={sectionTitle}>{title}</h3>
      <ul style={{ display: 'grid', gap: '10px', listStyle: 'none', margin: 0, padding: 0 }}>
        {items.map((item, index) => (
          <li key={`${title}-${index}`} style={{ color: 'rgba(255,255,255,0.72)', lineHeight: 1.6 }}>
            {renderItem ? renderItem(item) : item}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function FeedbackPanel({ feedback }) {
  const [copyState, setCopyState] = useState('')
  const strengths = Array.isArray(feedback?.strengths) ? feedback.strengths : []
  const improvements = Array.isArray(feedback?.improvements) ? feedback.improvements : []
  const quickWins = Array.isArray(feedback?.quickWins) ? feedback.quickWins : []
  const missingKeywords = Array.isArray(feedback?.missingKeywords) ? feedback.missingKeywords : []
  const rewrittenSummary = typeof feedback?.rewrittenSummary === 'string'
    ? feedback.rewrittenSummary.trim()
    : ''

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(rewrittenSummary)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }

  return (
    <section style={{
      position: 'relative',
      borderRadius: '20px',
      border: '1px solid rgba(167,139,250,0.2)',
      background: 'rgba(16,18,27,0.88)',
      padding: '28px',
      color: '#fff',
      overflow: 'hidden',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
        <Sparkles size={18} color="#A78BFA" />
        <div>
          <p style={{ ...sectionTitle, margin: 0 }}>Resume improvement plan</p>
          <span style={{ color: 'rgba(255,255,255,0.38)', fontSize: '0.72rem' }}>
            {feedback?.source === 'ai-groq' ? 'AI-generated guidance' : 'Resume analysis guidance'}
          </span>
        </div>
      </div>

      {feedback?.overallFeedback && (
        <p style={{
          margin: '0 0 22px',
          color: 'rgba(255,255,255,0.72)',
          fontSize: '0.9rem',
          lineHeight: 1.7,
        }}>
          {feedback.overallFeedback}
        </p>
      )}

      <div style={{ display: 'grid', gap: '22px' }}>
        <FeedbackList title="What is working" items={strengths} />

        <FeedbackList
          title="Recommended improvements"
          items={improvements}
          renderItem={(item) => {
            if (typeof item === 'string') return item

            const priority = item?.priority?.toLowerCase()
            const priorityColor = priorityColors[priority] || '#A78BFA'
            return (
              <div style={{
                borderLeft: `2px solid ${priorityColor}`,
                paddingLeft: '12px',
              }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  {item?.section && <strong style={{ color: '#fff' }}>{item.section}</strong>}
                  {priority && (
                    <span style={{
                      color: priorityColor,
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                    }}>
                      {priority} priority
                    </span>
                  )}
                </div>
                {item?.issue && <p style={{ margin: '0 0 3px' }}>{item.issue}</p>}
                {item?.suggestion && (
                  <p style={{ margin: 0, color: 'rgba(255,255,255,0.52)' }}>{item.suggestion}</p>
                )}
              </div>
            )
          }}
        />

        {rewrittenSummary ? (
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
              <h3 style={{ ...sectionTitle, margin: 0 }}>Suggested summary rewrite</h3>
              <button
                type="button"
                onClick={copySummary}
                aria-label="Copy suggested summary"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  border: '1px solid rgba(167,139,250,0.3)',
                  borderRadius: '8px', padding: '7px 10px',
                  background: 'rgba(167,139,250,0.08)',
                  color: '#C4B5FD', cursor: 'pointer',
                  fontSize: '0.75rem',
                }}
              >
                {copyState === 'copied' ? <Check size={14} /> : <Copy size={14} />}
                {copyState === 'copied' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p style={{
              margin: 0, padding: '14px',
              borderRadius: '10px',
              background: 'rgba(255,255,255,0.04)',
              color: 'rgba(255,255,255,0.72)',
              lineHeight: 1.7,
              whiteSpace: 'pre-wrap',
            }}>
              {rewrittenSummary}
            </p>
            {copyState === 'failed' && (
              <p role="status" style={{ margin: '8px 0 0', color: '#FFB800', fontSize: '0.75rem' }}>
                Copy is unavailable in this browser. Select the text to copy it.
              </p>
            )}
            <p style={{ margin: '8px 0 0', color: 'rgba(255,255,255,0.38)', fontSize: '0.72rem', lineHeight: 1.5 }}>
              Review and personalize this suggestion before adding it to your resume.
            </p>
          </section>
        ) : (
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.45)', fontSize: '0.8rem', lineHeight: 1.6 }}>
            No rewritten summary was returned. Use the recommendations above to revise your resume manually.
          </p>
        )}

        <FeedbackList title="Quick wins" items={quickWins} />

        {missingKeywords.length > 0 && (
          <section>
            <h3 style={sectionTitle}>Keywords to consider</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {missingKeywords.map((keyword, index) => (
                <span key={`${keyword}-${index}`} style={{
                  border: '1px solid rgba(0,212,255,0.22)',
                  borderRadius: '999px',
                  padding: '5px 10px',
                  background: 'rgba(0,212,255,0.06)',
                  color: '#8DEBFF',
                  fontSize: '0.72rem',
                }}>
                  {keyword}
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </section>
  )
}

const sectionTitle = {
  margin: 0,
  color: 'rgba(255,255,255,0.82)',
  fontSize: '0.78rem',
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
}
