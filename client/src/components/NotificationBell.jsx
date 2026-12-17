import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { Icon } from './ui.jsx';
import { endOfLocalDay, todayInputValue } from '../utils/format';

const POLL_MS = 5 * 60 * 1000;
const TYPE_ICON = { revision: 'repeat', exam: 'target', weak: 'activity', test: 'tests', milestone: 'check' };
// Browser pop-ups are only used for things that need action, not for every message.
const POPUP_TYPES = new Set(['revision', 'exam']);

const readSet = (key) => {
  try {
    return new Set(JSON.parse(localStorage.getItem(key) || '[]'));
  } catch {
    return new Set();
  }
};
const writeSet = (key, set) => {
  try {
    localStorage.setItem(key, JSON.stringify([...set].slice(-200)));
  } catch {
    /* storage unavailable: the bell still works, it just forgets what was read */
  }
};

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const readKey = `preptrack_read_${user._id}`;
  const shownKey = `preptrack_shown_${user._id}`;
  const popupKey = `preptrack_popups_${user._id}`;

  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState(() => readSet(readKey));
  const [popups, setPopups] = useState(() => localStorage.getItem(popupKey) === '1' && typeof Notification !== 'undefined' && Notification.permission === 'granted');
  const [popupNote, setPopupNote] = useState('');
  const ref = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/notifications', { params: { today: todayInputValue(), before: endOfLocalDay().toISOString() } });
      setItems(res.data.data.notifications);
    } catch {
      /* the bell stays quiet on errors; pages show their own */
    }
  }, []);

  // Refresh on page change, every few minutes, when the tab regains focus, and after edits.
  useEffect(() => {
    load();
  }, [load, pathname]);
  useEffect(() => {
    const id = setInterval(load, POLL_MS);
    window.addEventListener('focus', load);
    window.addEventListener('preptrack:changed', load);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', load);
      window.removeEventListener('preptrack:changed', load);
    };
  }, [load]);

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Optional browser pop-ups: once per notification, and only while a PrepTrack tab is open.
  useEffect(() => {
    if (!popups || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const shown = readSet(shownKey);
    items
      .filter((n) => POPUP_TYPES.has(n.type) && !readIds.has(n.id) && !shown.has(n.id))
      .forEach((n) => {
        try {
          new Notification(n.title, { body: n.message, tag: n.id });
        } catch {
          /* some browsers block constructors; the in-app bell still shows it */
        }
        shown.add(n.id);
      });
    writeSet(shownKey, shown);
  }, [items, popups, readIds, shownKey]);

  const unread = items.filter((n) => !readIds.has(n.id)).length;

  const markRead = (ids) => {
    const next = new Set(readIds);
    ids.forEach((id) => next.add(id));
    setReadIds(next);
    writeSet(readKey, next);
  };

  const openItem = (n) => {
    markRead([n.id]);
    setOpen(false);
    navigate(n.link);
  };

  const togglePopups = async () => {
    setPopupNote('');
    if (popups) {
      localStorage.setItem(popupKey, '0');
      setPopups(false);
      return;
    }
    if (typeof Notification === 'undefined') {
      setPopupNote('This browser does not support notifications.');
      return;
    }
    const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (permission === 'granted') {
      localStorage.setItem(popupKey, '1');
      setPopups(true);
    } else {
      setPopupNote('Notifications are blocked. Allow them for this site in your browser settings.');
    }
  };

  return (
    <div className="bell" ref={ref}>
      <button
        className="bell-btn"
        onClick={() => setOpen((o) => !o)}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <Icon name="bell" size={20} />
        {unread > 0 && <span className="bell-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="notif-panel" role="region" aria-label="Notifications">
          <div className="notif-head">
            <h2>Notifications</h2>
            {unread > 0 && (
              <button className="link-btn" onClick={() => markRead(items.map((n) => n.id))}>
                Mark all as read
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="notif-empty">You are all caught up. New reminders will show up here.</p>
          ) : (
            <ul className="notif-list">
              {items.map((n) => (
                <li key={n.id}>
                  <button className={`notif-item sev-${n.severity} ${readIds.has(n.id) ? '' : 'unread'}`} onClick={() => openItem(n)}>
                    <span className="notif-icon"><Icon name={TYPE_ICON[n.type] || 'bell'} size={18} /></span>
                    <span className="notif-body">
                      <strong>{n.title}</strong>
                      <span>{n.message}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="notif-foot">
            <label className="switch-row">
              <input type="checkbox" checked={popups} onChange={togglePopups} />
              <span>Browser reminders</span>
            </label>
            <span className="muted">{popupNote || 'Pop-ups for revision and exam alerts while PrepTrack is open in a tab.'}</span>
          </div>
        </div>
      )}
    </div>
  );
}
