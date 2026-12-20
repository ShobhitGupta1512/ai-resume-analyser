import { Target } from 'lucide-react'

function KeywordList({ title, keywords, accent }) {
  if (!keywords?.length) return null

  return (
    <section>
      <h3 style={sectionTitle}>{title}</h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
        {keywords.map((keyword) => (
          <span key={keyword} style={{
            border: `1px solid ${accent}40`,
            borderRadius: '999px',
            padding: '4px 9px',
            background: `${accent}12`,
            color: accent,
            fontSize: '0.7rem',
          }}>
            {keyword}
          </span>
        ))}
      </div>
    </section>
  )
}

export default function JobMatchPanel({ matchResult }) {
  const score = Math.max(0, Math.min(100, Number(matchResult?.jobCompatibilityScore ?? matchResult?.matchScore) || 0))
  const sectionScores = matchResult?.sectionScores || {}

  return (
    <section style={{
      borderRadius: '20px',
      border: '1px solid rgba(0,229,160,0.2)',
      background: 'rgba(16,18,27,0.88)',
      padding: '28px',
      color: '#fff',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
        <Target size={18} color="#00E5A0" />
        <div>
          <p style={{ ...sectionTitle, margin: 0 }}>Job compatibility</p>
          <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.72rem' }}>
            Separate from general resume quality
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
        <strong style={{ color: '#00E5A0', fontSize: '2.2rem', lineHeight: 1 }}>{score}</strong>
        <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem' }}>/ 100</span>
        <span style={{ marginLeft: 'auto', color: '#00E5A0', fontSize: '0.78rem' }}>
          {matchResult?.matchLabel || 'Compatibility'}
        </span>
      </div>

      <div style={{ height: '6px', margin: '14px 0 20px', borderRadius: '999px', background: 'rgba(255,255,255,0.08)' }}>
        <div style={{
          width: `${score}%`,
          height: '100%',
          borderRadius: 'inherit',
          background: 'linear-gradient(90deg, #00D4FF, #00E5A0)',
        }} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginBottom: '20px' }}>
        {['experience', 'projects'].map((key) => (
          <div key={key} style={{
            padding: '12px',
            borderRadius: '10px',
            background: 'rgba(255,255,255,0.04)',
          }}>
            <p style={{ margin: '0 0 5px', color: 'rgba(255,255,255,0.45)', fontSize: '0.68rem', textTransform: 'capitalize' }}>
              Relevant {key}
            </p>
            <strong style={{ color: '#fff', fontSize: '0.9rem' }}>
              {sectionScores[key]?.score ?? 0}%
            </strong>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gap: '18px' }}>
        <KeywordList title="Matched skills" keywords={matchResult?.matchedSkills} accent="#00E5A0" />
        <KeywordList title="Missing skills" keywords={matchResult?.missingSkills} accent="#FFB800" />
        <KeywordList title="Other matched keywords" keywords={matchResult?.matchedKeywords} accent="#8DEBFF" />
        {Array.isArray(matchResult?.suggestions) && matchResult.suggestions.length > 0 && (
          <section>
            <h3 style={sectionTitle}>Role-specific recommendations</h3>
            <ul style={{ display: 'grid', gap: '8px', margin: 0, paddingLeft: '18px', color: 'rgba(255,255,255,0.65)', fontSize: '0.8rem', lineHeight: 1.6 }}>
              {matchResult.suggestions.map((suggestion, index) => (
                <li key={`${index}-${suggestion}`}>{suggestion}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </section>
  )
}

const sectionTitle = {
  margin: '0 0 9px',
  color: 'rgba(255,255,255,0.82)',
  fontSize: '0.75rem',
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
}
