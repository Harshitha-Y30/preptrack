import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { Icon } from './ui.jsx';
import ExamBar from './ExamBar.jsx';
import NotificationBell from './NotificationBell.jsx';
import ExamModal from './ExamModal.jsx';

const links = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/topics', label: 'Topics', icon: 'topics' },
  { to: '/tests', label: 'Mock tests', icon: 'tests' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [examOpen, setExamOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0); // remounts the page so its data reloads after an exam change
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="logo"><Icon name="activity" size={18} /></span>
          PrepTrack
        </div>
        <nav>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
              <Icon name={l.icon} />
              <span>{l.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <div className="user">
            <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
            <div className="user-text">
              <div className="who">{user.name}</div>
              <div className="who-mail">{user.email}</div>
            </div>
          </div>
          <div className="foot-actions">
            <button className="btn btn-ghost-dark btn-sm" onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
            <button className="btn btn-ghost-dark btn-sm" onClick={() => { logout(); navigate('/'); }}>
              <Icon name="logout" size={16} />
              Log out
            </button>
          </div>
        </div>
      </aside>
      <main className="main">
        <div className="topbar">
          <NotificationBell />
        </div>
        <ExamBar onEdit={() => setExamOpen(true)} />
        <div key={refreshKey}>
          <Outlet />
        </div>
        {examOpen && (
          <ExamModal
            onClose={() => setExamOpen(false)}
            onSaved={() => {
              setExamOpen(false);
              setRefreshKey((k) => k + 1);
            }}
          />
        )}
      </main>
    </div>
  );
}
