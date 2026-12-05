import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PortalConfig } from '../types/portal';

export type ActiveRoute = 'home' | 'register' | 'admin' | 'guide';

interface HeaderProps {
  config: PortalConfig;
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute, sectionId?: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  config,
  activeRoute,
  onNavigate,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (route: ActiveRoute, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(route, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark (single line, clean, no pill clutter) */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-3 text-right cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#19B7B0]"
        >
          {config.logo_url ? (
            <img
              src={config.logo_url}
              alt={config.service_name}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded object-cover border border-slate-200"
            />
          ) : (
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded bg-[#14243A] text-[#D4AF37] flex items-center justify-center font-bold text-sm"
            >
              ☩
            </span>
          )}
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#14243A] whitespace-nowrap shrink-0 truncate max-w-[200px] sm:max-w-none">
            {config.service_name.split('–')[0].trim()}
          </span>
        </button>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeRoute === 'home'
                ? 'text-[#14243A] border-[#19B7B0]'
                : 'border-transparent hover:text-[#14243A] hover:border-slate-300'
            }`}
          >
            الرئيسية
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', 'departments')}
            className="py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 border-transparent hover:text-[#14243A] hover:border-slate-300"
          >
            القطاعات
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('register')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeRoute === 'register'
                ? 'text-[#14243A] border-[#19B7B0]'
                : 'border-transparent hover:text-[#14243A] hover:border-slate-300'
            }`}
          >
            التسجيل
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('guide')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeRoute === 'guide'
                ? 'text-[#14243A] border-[#19B7B0]'
                : 'border-transparent hover:text-[#14243A] hover:border-slate-300'
            }`}
          >
            دليل النظام
          </button>
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() =>
              handleNavClick(activeRoute === 'admin' ? 'register' : 'admin')
            }
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#14243A] rounded-lg hover:bg-[#1d3454] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeRoute === 'admin' ? 'نموذج التقديم' : 'لوحة الإدارة'}
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden w-11 h-11 flex items-center justify-center rounded-lg border border-slate-200 text-[#14243A] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium text-[#14243A] hover:bg-[#F4F7FA]"
          >
            الرئيسية
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', 'departments')}
            className="w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium text-[#14243A] hover:bg-[#F4F7FA]"
          >
            القطاعات الثلاثة
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('register')}
            className="w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium text-[#14243A] hover:bg-[#F4F7FA]"
          >
            التسجيل للانضمام
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('guide')}
            className="w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium text-[#14243A] hover:bg-[#F4F7FA]"
          >
            دليل النظام
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('admin')}
            className="w-full text-center px-4 py-3 rounded-lg text-sm font-medium bg-[#14243A] text-white"
          >
            لوحة تحكم أمين الخدمة
          </button>
        </div>
      )}
    </header>
  );
};
