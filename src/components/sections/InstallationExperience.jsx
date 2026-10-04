import React, { useEffect, useRef, useState } from 'react';

const STEPS = [
  { label: 'Discover', detail: 'Find the app across your available sources.' },
  { label: 'Select', detail: 'Pick a source if more than one has it.' },
  { label: 'Install', detail: 'Compass runs the underlying package manager.' },
  { label: 'Progress', detail: 'Live dependency and package counters.' },
  { label: 'Complete', detail: 'Ready to open, right from Compass.' }
];

export default function InstallationExperience() {
  const ref = useRef(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        let i = 0;
        setStep(0);
        const id = setInterval(() => {
          i++;
          setStep(i);
          if (i >= STEPS.length - 1) clearInterval(id);
        }, 700);
        obs.disconnect();
      },
      { threshold: 0.5 }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  return (
    <section className="section install-exp" ref={ref}>
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Installing an app</span>
          <h2>From search to installed, without the terminal.</h2>
          <p>The full loop, exactly as it happens inside Compass.</p>
        </div>
        <ol className="install-steps">
          {STEPS.map((s, i) => (
            <li key={s.label} className={i <= step ? 'active' : ''}>
              <div className="step-index">{String(i + 1).padStart(2, '0')}</div>
              <div>
                <h3>{s.label}</h3>
                <p>{s.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <style>{`
        .install-steps { list-style: none; padding: 0; margin: 0; max-width: 620px; }
        .install-steps li {
          display: flex; gap: 20px; padding: 18px 0;
          border-top: 1px solid var(--line);
          opacity: 0.35; transition: opacity 0.4s ease;
        }
        .install-steps li.active { opacity: 1; }
        .install-steps li:last-child { border-bottom: 1px solid var(--line); }
        .step-index { font-family: var(--font-display); font-size: 20px; color: var(--brass); width: 40px; flex-shrink: 0; }
        .install-steps h3 { font-size: 16px; margin-bottom: 4px; }
        .install-steps p { font-size: 14px; }
      `}</style>
    </section>
  );
}
