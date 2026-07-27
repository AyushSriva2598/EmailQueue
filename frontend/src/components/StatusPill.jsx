export default function StatusPill({ status }) {
  return (
    <span className={`status-pill status-pill--${status}`}>
      <span className="status-pill-dot" />
      {status}
    </span>
  );
}
