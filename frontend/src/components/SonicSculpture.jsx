import React, { useRef } from 'react';

// Temporary A/B comparison. No database or saved preferences are changed.
// Use ?hero=violino before the hash to test the alternative.
export default function SonicSculpture() {
  const host = useRef(null);
  const variant = typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('hero') === 'piano' ? 'piano' : 'violino';
  function reset() {
    host.current?.style.setProperty('--hero-x', '0px');
    host.current?.style.setProperty('--hero-y', '0px');
  }
  function move(event) {
    if (event.pointerType !== 'mouse' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.classList.contains('sonorum-less-motion')) return;
    const box = event.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) return;
    host.current?.style.setProperty('--hero-x', `${((event.clientX - box.left) / box.width - .5) * 12}px`);
    host.current?.style.setProperty('--hero-y', `${((event.clientY - box.top) / box.height - .5) * 8}px`);
  }
  return (
    <div className={`hero-instrument-art hero-instrument-${variant}`} ref={host}
      onPointerMove={move} onPointerLeave={reset} aria-hidden="true">
      <div className="hero-instrument-parallax">
        <img className="hero-instrument-image" src={`${import.meta.env.BASE_URL}images/hero/${variant}.webp`}
          width="1023" height="854" alt="" fetchPriority="high" decoding="async" draggable="false" />
      </div>
    </div>
  );
}
