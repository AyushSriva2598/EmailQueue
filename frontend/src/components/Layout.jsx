import { Link, useLocation } from 'react-router-dom';

export default function Layout({ children }) {
  const location = useLocation();
  const getPageTitle = () => {
    if (location.pathname === '/') return 'OVERVIEW';
    if (location.pathname === '/submit') return 'COMPOSE WORKFLOW';
    if (location.pathname.startsWith('/workflow')) return 'WORKFLOW DETAIL';
    return '';
  };

  return (
    <div className="app-layout">
      <header className="topbar">
        <div className="topbar-left">
          <Link to="/" className="topbar-brand">WORKFLOW</Link>
          <span className="topbar-separator">/</span>
          <span className="topbar-page-title">{getPageTitle()}</span>
        </div>

        <div className="topbar-right">
          <Link to="/submit" className="compose-btn">
            + Compose
          </Link>
          <div className="system-status">
            <span className="status-dot"></span>
            SYSTEM HEALTHY
          </div>
        </div>
      </header>

      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
