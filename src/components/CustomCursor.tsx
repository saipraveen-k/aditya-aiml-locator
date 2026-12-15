'use client';

import React, { useEffect, useState } from 'react';

export const CustomCursor: React.FC = () => {
  const [position, setPosition] = useState({ x: -100, y: -100 });
  const [isHovered, setIsHovered] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Only enable on desktop pointer devices
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const onMouseMove = (e: MouseEvent) => {
      setPosition({ x: e.clientX, y: e.clientY });
      if (!isVisible) setIsVisible(true);

      const target = e.target as HTMLElement | null;
      if (target) {
        const interactive = target.closest(
          'button, a, input, select, textarea, [role="button"], .cursor-pointer'
        );
        setIsHovered(!!interactive);
      }
    };

    const onMouseDown = () => setIsClicking(true);
    const onMouseUp = () => setIsClicking(false);
    const onMouseLeave = () => setIsVisible(false);
    const onMouseEnter = () => setIsVisible(true);

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseenter', onMouseEnter);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseenter', onMouseEnter);
    };
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <div
      className="fixed top-0 left-0 pointer-events-none z-[99999] select-none will-change-transform"
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
      }}
    >
      {/* Centered Official Aditya Logo Cursor (Hotspot directly at center of A) */}
      <div
        className={`relative -top-[18px] -left-[18px] flex items-center justify-center transition-all duration-150 ${
          isHovered
            ? 'scale-125 drop-shadow-[0_0_16px_rgba(212,175,55,0.95)] drop-shadow-[0_0_6px_rgba(255,226,122,0.8)]'
            : isClicking
            ? 'scale-90 drop-shadow-[0_0_8px_rgba(212,175,55,0.7)]'
            : 'scale-100 drop-shadow-[0_0_10px_rgba(212,175,55,0.75)]'
        }`}
        style={{ width: 36, height: 36 }}
      >
        {/* Exact Official Aditya University Logo - Transparent Gold Theme */}
        <img
          src="/aditya-cursor-gold.png"
          alt="Aditya Gold Cursor"
          className="w-full h-full object-contain pointer-events-none"
          draggable={false}
        />

        {/* Outer Pulsing Golden Halo when Hovering interactive elements */}
        {isHovered && (
          <span className="absolute -inset-1 rounded-full border border-aditya-gold/70 animate-ping opacity-60 pointer-events-none" />
        )}
      </div>
    </div>
  );
};

