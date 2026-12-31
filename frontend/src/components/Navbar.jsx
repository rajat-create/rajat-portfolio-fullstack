import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { publicApi } from '../api/client';

export default function Navbar({ profile }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header
      id="navbar"
      className={`site-header hero-navbar ${scrolled ? 'scrolled' : ''}`}
    >
      <div className="nav-container hero-nav-inner">
        <a href="#top" className="nav-brand" id="brand-logo" onClick={closeMenu}>
          <span className="status-dot" aria-hidden="true" />
          <span>{(profile?.name || 'RAJAT').toUpperCase()}</span>
        </a>

        <button
          className="nav-toggle"
          id="nav-toggle"
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} id="nav-links">
          <a href="#top" onClick={closeMenu}>
            HOME
          </a>
          <a href="#skills" onClick={closeMenu}>
            SKILLS
          </a>
          <a href="#projects" onClick={closeMenu}>
            PROJECTS
          </a>
          <a href="#contact" onClick={closeMenu}>
            CONTACT
          </a>
          {profile?.resume_url && (
            <a
              href={publicApi.getResumeDownloadUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-resume"
              onClick={closeMenu}
            >
              RESUME ↓
            </a>
          )}
          <Link to="/admin" className="nav-admin-link" onClick={closeMenu}>
            ADMIN CMS
          </Link>
        </nav>
      </div>
    </header>
  );
}
