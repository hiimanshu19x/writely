'use client';

import React from 'react';

interface WritelyLogoMarkProps {
  className?: string;
  label?: string;
}

/**
 * High-resolution fountain pen emblem derived directly from Writely's signature mark.
 * Uses CSS alpha-masking over a 768x768 lossless RGBA bitmap so it remains razor-sharp
 * across 1x/2x/3x displays while seamlessly adapting to any theme accent or contrast color.
 */
export default function WritelyLogoMark({
  className = 'w-6 h-6',
  label,
}: WritelyLogoMarkProps) {
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{
        WebkitMaskImage: "url('/icons/writely-mark.png')",
        maskImage: "url('/icons/writely-mark.png')",
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        backgroundColor: 'currentColor',
      }}
      className={`inline-block shrink-0 select-none ${className}`}
    />
  );
}
