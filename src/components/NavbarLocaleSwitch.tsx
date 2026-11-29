'use client';

import React from 'react';
import { Globe } from 'lucide-react';
import type { UiLocale } from '@/lib/i18n';

interface NavbarLocaleSwitchProps {
  locale: UiLocale;
  onChange: (next: UiLocale) => void;
}

export function NavbarLocaleSwitch({ locale, onChange }: NavbarLocaleSwitchProps) {
  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#161C28]/80 p-1 backdrop-blur-md"
      role="group"
      aria-label="Language switcher"
    >
      <Globe className="ml-2 h-3.5 w-3.5 text-blue-400" />
      <button
        type="button"
        onClick={() => onChange('en')}
        className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all duration-200 ${
          locale === 'en'
            ? 'bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] text-white shadow-[0_0_16px_rgba(29,99,255,0.45)]'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => onChange('id')}
        className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all duration-200 ${
          locale === 'id'
            ? 'bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] text-white shadow-[0_0_16px_rgba(29,99,255,0.45)]'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        ID
      </button>
    </div>
  );
}

