import { Link } from 'react-router-dom';
import { Icon } from '../components/ui.jsx';

const FEATURES = [
  { icon: 'repeat', title: 'Smart revision schedule', text: 'Finish a topic and it returns after 1, 3, 7 and 15 days, so you revise right before you forget.' },
  { icon: 'target', title: 'Weak-area radar', text: 'Subject-wise averages from every mock test show exactly where you lose marks.' },
  { icon: 'activity', title: 'Score trends', text: 'Watch your percentage climb test after test, with the change from your last attempt.' },
  { icon: 'topics', title: 'Syllabus by subject', text: 'Organise every topic under its subject, search it, filter it and track what is left.' },
  { icon: 'check', title: 'Progress on every topic', text: 'Set a 0 to 100% progress bar per topic. At 100% it is completed and scheduled for revision.' },
  { icon: 'moon', title: 'Light and dark mode', text: 'A clean interface that is easy on the eyes, whether you study in the morning or at midnight.' },
];

const STEPS = [
  { title: 'Add your syllabus', text: 'List the subjects and topics you need to cover for your exam.' },
  { title: 'Study and log tests', text: 'Update topic progress and enter marks from each mock test.' },
  { title: 'Follow the dashboard', text: 'Revise what is due today and focus on your weakest subject.' },
];

export default function Landing() {
  return (
    <div className="lp">
      <header className="lp-nav">
        <Link to="/" className="lp-brand">
          <span className="logo"><Icon name="activity" size={18} /></span>
          PrepTrack
        </Link>
        <nav className="lp-links" aria-label="Page sections">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
        </nav>
        <div className="lp-nav-actions">
          <Link to="/register" className="btn btn-outline-light btn-sm">Sign up</Link>
          <Link to="/login" className="btn btn-light btn-sm">Login</Link>
        </div>
      </header>

      <section className="lp-hero">
        <div className="lp-hero-copy">
          <span className="lp-pill">Built for exam preparation</span>
          <h1>
            Study smarter.<br />
            Revise on time.<br />
            <span className="lp-grad">Score higher.</span>
          </h1>
          <p>
            PrepTrack turns your syllabus and mock tests into a clear plan. See what to revise today, which subject is
            holding you back, and how your scores are moving.
          </p>
          <div className="lp-cta">
            <Link to="/register" className="btn btn-light">Get started free</Link>
            <Link to="/login" className="btn btn-outline-light">Login</Link>
          </div>
          <ul className="lp-trust">
            <li><strong>1 · 3 · 7 · 15</strong><span>day revision cycle</span></li>
            <li><strong>Weak areas</strong><span>found automatically</span></li>
            <li><strong>Any exam</strong><span>GATE, JEE, NEET, UPSC…</span></li>
          </ul>
        </div>

        <div className="lp-art" aria-hidden="true">
          <div className="orbit orbit-1">
            <span className="orb orb-top"><Icon name="repeat" size={22} /></span>
            <span className="orb orb-bottom"><Icon name="tests" size={22} /></span>
          </div>
          <div className="orbit orbit-2">
            <span className="orb orb-left"><Icon name="target" size={22} /></span>
            <span className="orb orb-right"><Icon name="topics" size={22} /></span>
          </div>
          <div className="lp-center">
            <div className="lp-logo-big"><Icon name="activity" size={68} /></div>
            <div className="lp-logo-name">PrepTrack</div>
            <div className="lp-logo-tag">Track. Revise. Improve.</div>
          </div>
        </div>
      </section>

      <section className="lp-section" id="features">
        <div className="lp-head">
          <span className="lp-kicker">Features</span>
          <h2>Everything you need to prepare with confidence</h2>
          <p>One place for your syllabus, your revision plan and your mock-test results.</p>
        </div>
        <div className="lp-grid">
          {FEATURES.map((f) => (
            <article className="lp-card" key={f.title}>
              <span className="lp-icon"><Icon name={f.icon} size={22} /></span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-section lp-section-alt" id="how">
        <div className="lp-head">
          <span className="lp-kicker">How it works</span>
          <h2>Three steps to a better routine</h2>
        </div>
        <ol className="lp-steps">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="lp-step-no">{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="lp-band">
        <h2>Ready to see where you stand?</h2>
        <p>Create a free account and add your first topic in under a minute.</p>
        <div className="lp-cta">
          <Link to="/register" className="btn btn-light">Create your account</Link>
          <Link to="/login" className="btn btn-outline-light">Login</Link>
        </div>
      </section>

      <footer className="lp-footer">
        <span>© 2026 PrepTrack</span>
        <span>Built with MongoDB, Express, React and Node</span>
      </footer>
    </div>
  );
}
