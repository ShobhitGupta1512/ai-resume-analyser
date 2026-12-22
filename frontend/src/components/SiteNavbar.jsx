import { createElement } from 'react'
import { motion as Motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'

const styles = `
.site-nav {
  position: sticky;
  top: 0;
  z-index: 100;
  width: 100%;
  color: #f5f7fa;
  background: rgba(10, 14, 21, .92);
  border-bottom: 1px solid rgba(255, 255, 255, .08);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}
.site-nav--fixed { position: fixed; left: 0; right: 0; }
.site-nav-inner {
  width: min(1120px, calc(100% - 48px));
  min-height: 68px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}
.site-nav-brand {
  min-width: 0;
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #f5f7fa;
  font: 800 1rem var(--font-display, system-ui, sans-serif);
  letter-spacing: -.025em;
  text-decoration: none;
}
.site-nav-mark {
  width: 32px;
  height: 32px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 9px;
  color: #071116;
  background: linear-gradient(135deg, #72d8ee, #83e2b2);
  box-shadow: 0 4px 16px rgba(0, 212, 255, .16);
}
.site-nav-suffix {
  max-width: 260px;
  min-width: 0;
  overflow: hidden;
  padding-left: 13px;
  border-left: 1px solid rgba(255,255,255,.12);
  color: #a6afbd;
  font: 400 .78rem var(--font-body, system-ui, sans-serif);
  letter-spacing: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.site-nav-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
.site-nav-action {
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 0 12px;
  border: 1px solid rgba(255,255,255,.12);
  border-radius: 9px;
  color: #e7ebf1;
  background: rgba(255,255,255,.025);
  font: 600 .8rem var(--font-body, system-ui, sans-serif);
  cursor: pointer;
  text-decoration: none;
  transition: background .18s ease, border-color .18s ease, transform .18s ease;
}
.site-nav-action:hover { background: rgba(255,255,255,.08); border-color: rgba(255,255,255,.22); }
.site-nav-action:active { transform: translateY(1px); }
.site-nav-action--primary {
  color: #071116;
  border-color: transparent;
  background: linear-gradient(135deg, #72d8ee, #83e2b2);
  font-weight: 700;
}
.site-nav-action--primary:hover { background: linear-gradient(135deg, #8be5f7, #9af0c4); }
.site-nav-links {
  width: min(1120px, calc(100% - 48px));
  margin: -1px auto 0;
  display: flex;
  gap: 24px;
  overflow-x: auto;
}
.site-nav-links a {
  flex: 0 0 auto;
  padding: 0 0 12px;
  color: #9aa4b3;
  font-size: .8rem;
  font-weight: 600;
  text-decoration: none;
}
.site-nav-links a:hover { color: #fff; }
.site-nav a:focus-visible, .site-nav button:focus-visible {
  outline: 2px solid #72d8ee;
  outline-offset: 3px;
}
@media (max-width: 640px) {
  .site-nav-inner, .site-nav-links { width: calc(100% - 32px); }
  .site-nav-inner { min-height: 62px; gap: 10px; }
  .site-nav-brand { gap: 8px; font-size: .95rem; }
  .site-nav-mark { width: 30px; height: 30px; }
  .site-nav-suffix { display: none; }
  .site-nav-links { gap: 18px; }
  .site-nav-links a { padding-bottom: 10px; font-size: .74rem; }
  .site-nav-action { width: 38px; min-height: 38px; padding: 0; }
  .site-nav-action span { display: none; }
}
@media (max-width: 900px) {
  .landing-nav-sections, .landing-nav-account { display: none !important; }
}
`

export default function SiteNavbar({
  children,
  fixed = false,
  links = [],
  motionProps = {},
  brandSuffix,
  className = '',
  onBrandClick,
}) {
  return (
    <>
      <style>{styles}</style>
      <Motion.nav
        {...motionProps}
        className={`site-nav${fixed ? ' site-nav--fixed' : ''}${className ? ` ${className}` : ''}`}
        aria-label="Main navigation"
      >
        <div className="site-nav-inner">
          <Link className="site-nav-brand" to="/" onClick={onBrandClick} aria-label="ResumeAI home">
            <span className="site-nav-mark"><FileText size={16} strokeWidth={2.3} /></span>
            <span>ResumeAI</span>
            {brandSuffix && <span className="site-nav-suffix" title={brandSuffix}>{brandSuffix}</span>}
          </Link>
          <div className="site-nav-actions">{children}</div>
        </div>
        {links.length > 0 && (
          <div className="site-nav-links" aria-label="Report sections">
            {links.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
          </div>
        )}
      </Motion.nav>
    </>
  )
}

export function NavbarAction({ icon, label, onClick, primary = false }) {
  return (
    <button
      type="button"
      className={`site-nav-action${primary ? ' site-nav-action--primary' : ''}`}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      {createElement(icon, { size: 15, 'aria-hidden': true })}
      <span>{label}</span>
    </button>
  )
}
