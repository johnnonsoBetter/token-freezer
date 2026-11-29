'use client';

import * as React from 'react';

export function AuroraBackground({ className }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className ?? ''}`}>
      <div
        className="absolute -top-40 left-1/2 h-[600px] w-[800px] -translate-x-1/2 rounded-full opacity-40 blur-[120px]"
        style={{
          background:
            'radial-gradient(circle, hsl(173 80% 42% / 0.5) 0%, transparent 70%)',
        }}
      />
      <div
        className="absolute top-1/3 -left-40 h-[500px] w-[500px] rounded-full opacity-25 blur-[120px]"
        style={{
          background:
            'radial-gradient(circle, hsl(200 75% 55% / 0.6) 0%, transparent 70%)',
        }}
      />
      <div
        className="absolute -bottom-40 right-0 h-[500px] w-[600px] rounded-full opacity-20 blur-[120px]"
        style={{
          background:
            'radial-gradient(circle, hsl(152 60% 45% / 0.5) 0%, transparent 70%)',
        }}
      />
    </div>
  );
}

export function GridOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 bg-grid mask-fade-b opacity-[0.15]" />
  );
}
