export default function Logo({ className = '' }) {
  return (
    <span className={`logo ${className}`} aria-label="CSDSGN">
      <span className="logo__cs">CS</span>
      <span className="logo__dsgn">DSGN</span>
    </span>
  )
}
