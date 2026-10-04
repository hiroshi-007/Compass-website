import React from 'react';

export default function Ending() {
  return (
    <section className="section ending">
      <div className="container ending-inner">
        <p className="ending-line">Find your way.</p>
        <p className="ending-line">Find your apps.</p>
        <h2 className="ending-title">Compass.</h2>
      </div>
      <style>{`
        .ending { text-align: center; border-top: none; padding: 100px 0 60px; }
        .ending-inner { display: flex; flex-direction: column; align-items: center; gap: 6px; }
        .ending-line { font-family: var(--font-display); font-style: italic; font-size: clamp(18px, 2.4vw, 22px); color: var(--bone-dim); }
        .ending-title { font-size: clamp(40px, 7vw, 72px); color: var(--brass-bright); margin-top: 10px; }
      `}</style>
    </section>
  );
}
