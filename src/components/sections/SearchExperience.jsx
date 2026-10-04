import React, { useEffect, useRef, useState } from 'react';
import firefox from '../../assets/icons/firefox.png';
import vlc from '../../assets/icons/vlc.png';
import gimp from '../../assets/icons/gimp.png';
import steam from '../../assets/icons/steam.png';
import vscode from '../../assets/icons/vscode.png';
import spotify from '../../assets/icons/spotify.png';

const APPS = [
  { name: 'Firefox', source: 'APT', icon: firefox },
  { name: 'VS Code', source: 'Flatpak', icon: vscode },
  { name: 'VLC', source: 'DNF', icon: vlc },
  { name: 'GIMP', source: 'Pacman', icon: gimp },
  { name: 'Steam', source: 'Flatpak', icon: steam },
  { name: 'Spotify', source: 'Snap', icon: spotify }
];

const QUERY = 'code';

export default function SearchExperience() {
  const [typed, setTyped] = useState('');
  const ref = useRef(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { threshold: 0.4 }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!active) {
      setTyped('');
      return;
    }
    let i = 0;
    const id = setInterval(() => {
      i++;
      setTyped(QUERY.slice(0, i));
      if (i >= QUERY.length) clearInterval(id);
    }, 160);
    return () => clearInterval(id);
  }, [active]);

  const results = APPS.filter((a) => a.name.toLowerCase().includes(typed.toLowerCase()) || typed === '');
  const showAll = typed.length === 0;

  return (
    <section className="section search-exp" ref={ref}>
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Unified search</span>
          <h2>Type once. Compass checks every source.</h2>
          <p>One search bar reaches your native package manager, plus Flatpak and Snap where available — no need to know which one has what you want.</p>
        </div>
        <div className="search-demo">
          <div className="search-bar">
            <span aria-hidden="true">⌕</span>
            <span className="search-typed">{typed}<span className="caret" aria-hidden="true">|</span></span>
          </div>
          <div className="search-results">
            {(showAll ? APPS : results).map((app) => (
              <div className="result-row" key={app.name}>
                <img src={app.icon} alt="" width="28" height="28" />
                <span className="result-name">{app.name}</span>
                <span className="result-source">{app.source}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <style>{`
        .search-demo {
          max-width: 560px;
          border: 1px solid var(--line);
          border-radius: 8px;
          overflow: hidden;
          background: var(--charcoal-2);
        }
        .search-bar {
          display: flex; align-items: center; gap: 10px;
          padding: 16px 20px; border-bottom: 1px solid var(--line);
          font-size: 16px; color: var(--bone-dim);
        }
        .caret { color: var(--brass); animation: blink 1s step-end infinite; }
        @keyframes blink { 50% { opacity: 0; } }
        .search-results { max-height: 280px; overflow: hidden; }
        .result-row {
          display: flex; align-items: center; gap: 14px;
          padding: 12px 20px; border-bottom: 1px solid var(--line);
          font-size: 14.5px;
        }
        .result-row:last-child { border-bottom: none; }
        .result-name { flex: 1; }
        .result-source { color: var(--steel); font-size: 12px; }
      `}</style>
    </section>
  );
}
