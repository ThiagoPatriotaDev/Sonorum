import React, { useState } from 'react';

const WIDTH = 720;
const wave = (phase, amplitude, offset = 0) => Array.from({ length: 140 }, (_, i) => {
  const x = i * WIDTH / 139;
  const envelope = Math.pow(Math.sin(Math.PI * i / 139), 1.35);
  const y = 235 + offset + Math.sin(i * 0.128 + phase) * amplitude * envelope + Math.cos(i * 0.068 + phase) * 26 * envelope;
  return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
}).join(' ');

export default function SonicSculpture({ compact = false }) {
  const [move, setMove] = useState({ x: 0, y: 0 });
  return (
    <div
      className={`sculpture ${compact ? 'sculpture-compact' : ''}`}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const box = e.currentTarget.getBoundingClientRect();
        setMove({
          x: ((e.clientX - box.left) / box.width - 0.5) * 9,
          y: ((e.clientY - box.top) / box.height - 0.5) * -9,
        });
      }}
      onPointerLeave={() => setMove({ x: 0, y: 0 })}
      role="img"
      aria-label="Escultura abstrata com ondas sonoras, fitas luminosas e um núcleo tridimensional do Sonorum"
    >
      <div className="sculpture-glow" />
      <div className="sculpture-static-backdrop" aria-hidden="true" />
      <div className="sculpture-inner" style={{ '--mx': `${move.x}deg`, '--my': `${move.y}deg` }}>
        <div className="sculpture-beam sculpture-beam-one" aria-hidden="true" />
        <div className="sculpture-beam sculpture-beam-two" aria-hidden="true" />
        <div className="sculpture-core" aria-hidden="true">
          <div className="sculpture-core-badge">SONORUM</div>
          <div className="sculpture-core-mark">
            <span />
            <span />
            <span />
          </div>
        </div>
        <svg className="wave-art" viewBox="0 0 720 470" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="sonorum-emerald" x1="40" y1="50" x2="650" y2="430" gradientUnits="userSpaceOnUse">
              <stop stopColor="#8fe5cc" />
              <stop offset="0.48" stopColor="#7fc7c7" />
              <stop offset="1" stopColor="#d2f0e3" />
            </linearGradient>
            <linearGradient id="sonorum-violet" x1="0" y1="110" x2="720" y2="390" gradientUnits="userSpaceOnUse">
              <stop stopColor="#d9b5ff" />
              <stop offset="0.55" stopColor="#8f87f4" />
              <stop offset="1" stopColor="#efccb3" />
            </linearGradient>
          </defs>
          {Array.from({ length: 19 }, (_, i) => (
            <path
              key={i}
              d={wave(i * 0.13, 116 - i * 2.8, (i - 9) * 3)}
              stroke={i % 2 ? 'url(#sonorum-emerald)' : 'url(#sonorum-violet)'}
              strokeWidth={i % 5 === 0 ? 2.55 : 1.35}
              opacity={0.36 + i * 0.024}
            />
          ))}
        </svg>
        <div className="sculpture-caption sculpture-caption-top" aria-hidden="true">SOM · MATÉRIA · MOVIMENTO</div>
        <div className="sculpture-caption sculpture-caption-bottom" aria-hidden="true">CURSO DE MÚSICA · EXPERIÊNCIA DIGITAL</div>
      </div>
    </div>
  );
}
