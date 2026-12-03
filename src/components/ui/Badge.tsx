import React from 'react';

type BadgeTone = 'sky' | 'dark' | 'success' | 'warning' | 'danger' | 'neutral';

const toneStyles: Record<BadgeTone, string> = {
  sky: 'bg-[#6DB6F4]/15 text-[#1E75C4] border-[#6DB6F4]/30',
  dark: 'bg-[#1A120F] text-white border-[#1A120F]',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
  neutral: 'bg-[#F3F4F6] text-[#1A120F]/70 border-black/5',
};

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}> = ({ children, tone = 'neutral', className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${toneStyles[tone]} ${className}`}
  >
    {children}
  </span>
);
