function SignalCard({ kind = 'verify', kicker, title, children, className = '' }) {
  return (
    <section className={`signal-card signal-${kind} ${className}`.trim()}>
      {kicker ? <p className="signal-kicker">{kicker}</p> : null}
      {title ? <h3 className="signal-title">{title}</h3> : null}
      {children}
    </section>
  )
}

export default SignalCard
