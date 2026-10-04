import React from 'react';

const FAQS = [
  {
    q: 'What is Compass?',
    a: 'Compass is a universal Linux app store that provides one graphical place to discover and install applications from multiple software sources.'
  },
  {
    q: 'Is Compass beginner friendly?',
    a: 'Yes. It is designed to make software discovery feel familiar for people who are new to Linux, especially users transitioning from another operating system.'
  },
  {
    q: 'Does Compass support Snap?',
    a: 'Yes, partially. Snap search and installs work today; deeper integration — automatic snapd setup and menu shortcuts for installed snaps — is still being hardened.'
  },
  {
    q: 'Does Compass work on every Linux distribution?',
    a: "Compass is designed to be distro-independent, but the exact sources available depend on your distribution and which package systems are installed and supported."
  },
  {
    q: 'Is Compass open source?',
    a: 'Yes. The project is publicly developed on GitHub under the MIT License.'
  }
];

export default function FAQ() {
  return (
    <section className="section faq" id="faq">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">FAQ</span>
          <h2>Questions, answered.</h2>
        </div>
        <div className="faq-list">
          {FAQS.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
      <style>{`
        .faq-list { max-width: 700px; }
        details {
          border-top: 1px solid var(--line);
          padding: 18px 0;
        }
        details:last-child { border-bottom: 1px solid var(--line); }
        summary {
          cursor: pointer; font-size: 16px; font-weight: 600; color: var(--bone);
          list-style: none; display: flex; justify-content: space-between; align-items: center;
        }
        summary::-webkit-details-marker { display: none; }
        summary::after { content: '+'; color: var(--brass); font-size: 20px; }
        details[open] summary::after { content: '−'; }
        details p { margin-top: 12px; font-size: 14.5px; }
      `}</style>
    </section>
  );
}
