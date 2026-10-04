import React, { useState } from 'react';
import { LINKS } from '../data/features.js';
import compassIcon from '../assets/compass-icon-transparent.png';

export default function Navigation() {
  const [open, setOpen] = useState(false);

  return (
    <header className="nav" role="banner">
      <a className="brand" href="#top" aria-label="Compass home">
        <img src={compassIcon} alt="" width="28" height="28" />
        <span>Compass</span>
      </a>

      <button
        className="menu-toggle"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        onClick={() => setOpen(v => !v)}
      >
        {open ? '✕' : '☰'}
      </button>

      <nav className={`links ${open ? 'open' : ''}`} aria-label="Main navigation">
        <a href="#features" onClick={() => setOpen(false)}>Features</a>
        <a href="#screenshots" onClick={() => setOpen(false)}>Screenshots</a>
        <a href="#install" onClick={() => setOpen(false)}>Install</a>
        <a href="#faq" onClick={() => setOpen(false)}>FAQ</a>
        <a href={LINKS.repo} target="_blank" rel="noopener noreferrer">GitHub</a>
      </nav>

      <a className="btn nav-download" href={LINKS.releases}>Download</a>

      <style>{`
        .nav {
          position: fixed;
          top: 0; left: 0; right: 0;
          z-index: 50;
          display: flex;
          align-items: center;
          gap: 20px;
          padding: 18px 28px;
          background: linear-gradient(to bottom, rgba(10,9,8,0.85), transparent);
          backdrop-filter: blur(6px);
        }
        .brand {
          display: flex; align-items: center; gap: 10px;
          font-family: var(--font-display);
          font-weight: 600;
          font-size: 18px;
          margin-right: auto;
        }
        .links { display: flex; gap: 28px; align-items: center; font-size: 14.5px; }
        .links a { color: var(--bone-dim); transition: color 0.3s var(--ease-out); }
        .links a:hover { color: var(--brass-bright); }
        .nav-download { padding: 9px 18px; font-size: 13px; }
        .menu-toggle {
          display: none;
          background: none; border: none; color: var(--bone);
          font-size: 20px;
        }
        @media (max-width: 780px) {
          .menu-toggle { display: block; order: 3; }
          .links {
            position: fixed; top: 62px; left: 0; right: 0;
            flex-direction: column; align-items: flex-start;
            background: var(--charcoal); padding: 20px 28px;
            gap: 16px;
            transform: translateY(-8px);
            opacity: 0; pointer-events: none;
            transition: opacity 0.2s ease, transform 0.2s ease;
            border-bottom: 1px solid var(--line);
          }
          .links.open { opacity: 1; pointer-events: auto; transform: translateY(0); }
          .nav-download { display: none; }
        }
      `}</style>
    </header>
  );
}
