'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Menu,
  Mic,
  Sparkles,
  Video,
  Wand2,
  X,
} from 'lucide-react';
import { THEMES, type ThemeCategory } from '@/themes/registry';
import { formatIdr, VOUCHER_PACKAGE_LIST } from '@/lib/packages';
import {
  getStoredLocale,
  LANDING_COPY,
  setStoredLocale,
  type UiLocale,
} from '@/lib/i18n';
import { NavbarLocaleSwitch } from '@/components/NavbarLocaleSwitch';
import { ThemeStageThumbnail } from '@/components/ThemeStageThumbnail';
import { LiveStagePreview } from '@/components/LiveStagePreview';

type FilterTab = 'all' | ThemeCategory;

export default function LandingPage() {
  const [locale, setLocale] = useState<UiLocale>('en');
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeGallerySlug, setActiveGallerySlug] = useState<string>('roblox_bot');

  useEffect(() => {
    setLocale(getStoredLocale('en'));
  }, []);

  const handleLocaleChange = (next: UiLocale) => {
    setLocale(next);
    setStoredLocale(next);
  };

  const copy = LANDING_COPY[locale];

  const filteredThemes = useMemo(() => {
    if (activeFilter === 'all') return THEMES;
    return THEMES.filter((t) => t.category === activeFilter);
  }, [activeFilter]);

  const galleryThemes = useMemo(
    () =>
      THEMES.filter((t) =>
        ['roblox_bot', 'mgtext', 'music_beat', 'brick_duo', 'video_podcast'].includes(t.slug)
      ),
    []
  );

  return (
    <div className="min-h-screen text-[#F8FAFC]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0E14]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D63FF] to-[#3B82F6] shadow-[0_0_24px_rgba(29,99,255,0.45)]">
              <Video className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-white">
              {copy.brand}
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#94A3B8] md:flex">
            <a href="#how-it-works" className="transition hover:text-white">
              {copy.nav.howItWorks}
            </a>
            <a href="#themes" className="transition hover:text-white">
              {copy.nav.themes}
            </a>
            <a href="#gallery" className="transition hover:text-white">
              {copy.nav.gallery}
            </a>
            <a href="#pricing" className="transition hover:text-white">
              {copy.nav.pricing}
            </a>
            <a href="#faq" className="transition hover:text-white">
              {copy.nav.faq}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <NavbarLocaleSwitch locale={locale} onChange={handleLocaleChange} />
            <Link
              href="/playground#tema=roblox_bot"
              className="hidden items-center gap-2 rounded-full bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] px-5 py-2 text-sm font-semibold text-white shadow-[0_0_25px_rgba(29,99,255,0.35)] transition-all duration-200 hover:brightness-110 sm:inline-flex"
            >
              <span>{copy.nav.cta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#161C28] text-slate-200 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#0B0E14]/95 px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm font-medium text-slate-300">
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 hover:bg-white/5"
              >
                {copy.nav.howItWorks}
              </a>
              <a
                href="#themes"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 hover:bg-white/5"
              >
                {copy.nav.themes}
              </a>
              <a
                href="#gallery"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 hover:bg-white/5"
              >
                {copy.nav.gallery}
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 hover:bg-white/5"
              >
                {copy.nav.pricing}
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 hover:bg-white/5"
              >
                {copy.nav.faq}
              </a>
              <Link
                href="/playground#tema=roblox_bot"
                className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] px-5 py-2.5 text-sm font-semibold text-white"
              >
                <span>{copy.nav.cta}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}

        {/* Infinite Spec Ticker */}
        <div className="overflow-hidden border-t border-white/5 bg-[#111622]/90 py-2">
          <div className="animate-marquee text-xs font-semibold tracking-wider text-[#60A5FA]">
            <span className="px-6">{copy.ticker}</span>
            <span className="px-6">{copy.ticker}</span>
          </div>
        </div>
      </header>

      <main>
        {/* SECTION 1: Hero Split Section */}
        <section
          id="how-it-works"
          className="relative mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:pt-20"
        >
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#60A5FA]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{copy.hero.badge}</span>
              </div>

              <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
                {copy.hero.title}
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#94A3B8] sm:text-lg">
                {copy.hero.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/playground#tema=roblox_bot"
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] px-7 py-3.5 text-sm font-bold text-white shadow-[0_0_30px_rgba(29,99,255,0.4)] transition-all duration-200 hover:scale-[1.02] hover:brightness-110"
                >
                  <Mic className="h-4 w-4" />
                  <span>{copy.hero.cta}</span>
                </Link>
                <a
                  href="#themes"
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#161C28]/75 px-6 py-3.5 text-sm font-semibold text-slate-200 backdrop-blur-md transition-all duration-200 hover:border-blue-500/40 hover:text-white"
                >
                  <span>{copy.hero.secondaryCta}</span>
                </a>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-6">
              {copy.hero.steps.map((item, idx) => (
                <div
                  key={item.step}
                  className={`lumio-glass rounded-2xl p-5 transition-all duration-200 hover:border-blue-500/40 ${
                    idx === 0 ? 'lumio-glow border-blue-500/30' : ''
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="rounded-full bg-blue-500/15 px-3 py-1 text-[11px] font-bold tracking-wider text-[#60A5FA]">
                      [ {item.step} ]
                    </span>
                    <Wand2 className="h-4 w-4 text-blue-400/70" />
                  </div>
                  <h2 className="text-lg font-bold text-white">{item.title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#94A3B8]">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 2: Interactive Theme Catalog */}
        <section id="themes" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold tracking-widest text-[#60A5FA]">
                {copy.themes.eyebrow}
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                {copy.themes.title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#94A3B8] sm:text-base">
                {copy.themes.subtitle}
              </p>
            </div>

            {/* Pill Filter Tabs */}
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: copy.themes.tabs.all },
                  { id: '3D Motion', label: copy.themes.tabs['3D Motion'] },
                  { id: 'Motion Graphic', label: copy.themes.tabs['Motion Graphic'] },
                  { id: 'Video Edit', label: copy.themes.tabs['Video Edit'] },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                    activeFilter === tab.id
                      ? 'bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] text-white shadow-[0_0_24px_rgba(29,99,255,0.35)]'
                      : 'border border-white/10 bg-[#161C28]/75 text-slate-300 hover:border-blue-500/40 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredThemes.map((theme) => {
              const tags = locale === 'id' ? theme.bestForId : theme.bestFor;
              const desc = locale === 'id' ? theme.descriptionId : theme.description;
              return (
                <div
                  key={theme.slug}
                  className="lumio-glass group flex flex-col rounded-2xl p-4 transition-all duration-200 hover:-translate-y-1 hover:border-blue-500/40"
                >
                  <ThemeStageThumbnail theme={theme} locale={locale} />

                  <div className="mt-4 flex flex-1 flex-col">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-blue-500/25 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#60A5FA]">
                        {theme.category}
                      </span>
                      {theme.supportsFacePhotos && (
                        <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                          Face Stickers
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-lg font-bold text-white">{theme.name}</h3>
                    <p className="mt-1 flex-1 text-xs leading-relaxed text-[#94A3B8]">{desc}</p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-white/10 bg-[#0B0E14]/60 px-2.5 py-0.5 text-[10px] font-medium text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <Link
                      href={`/playground#tema=${theme.slug}`}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] px-4 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(29,99,255,0.25)] transition-all duration-200 hover:brightness-110"
                    >
                      <span>{copy.themes.cta}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 3: Gallery Showcase ("Made with AI") */}
        <section id="gallery" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="mb-8">
            <p className="text-xs font-bold tracking-widest text-[#60A5FA]">
              {copy.gallery.eyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {copy.gallery.title}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#94A3B8] sm:text-base">
              {copy.gallery.subtitle}
            </p>
          </div>

          <div className="flex gap-5 overflow-x-auto pb-4">
            {galleryThemes.map((theme) => {
              const isSelected = activeGallerySlug === theme.slug;
              return (
                <div
                  key={theme.slug}
                  onClick={() => setActiveGallerySlug(theme.slug)}
                  className={`lumio-glass w-64 shrink-0 cursor-pointer rounded-2xl p-3 transition-all duration-200 ${
                    isSelected
                      ? 'lumio-glow border-blue-500/60'
                      : 'hover:border-blue-500/40'
                  }`}
                >
                  {isSelected ? (
                    <LiveStagePreview
                      theme={theme}
                      locale={locale}
                      interactiveSampleMode
                      showAudioButton
                    />
                  ) : (
                    <ThemeStageThumbnail theme={theme} locale={locale} />
                  )}

                  <div className="mt-3 flex items-center justify-between px-1">
                    <div>
                      <p className="text-sm font-bold text-white">{theme.name}</p>
                      <p className="text-[11px] text-slate-400">{theme.category}</p>
                    </div>
                    <Link
                      href={`/playground#tema=${theme.slug}`}
                      className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-blue-300 hover:border-blue-400 hover:text-white"
                    >
                      Use
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 4: Prepaid Voucher Pricing */}
        <section id="pricing" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="mb-10 text-center">
            <p className="text-xs font-bold tracking-widest text-[#60A5FA]">
              {copy.pricing.eyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {copy.pricing.title}
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-[#94A3B8] sm:text-base">
              {copy.pricing.subtitle}
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {VOUCHER_PACKAGE_LIST.map((pkg) => {
              const badge = locale === 'id' ? pkg.badgeId : pkg.badgeEn;
              return (
                <div
                  key={pkg.key}
                  className={`lumio-glass relative flex flex-col justify-between rounded-2xl p-6 transition-all duration-200 ${
                    pkg.highlighted
                      ? 'lumio-glow border-blue-500/60 bg-gradient-to-b from-blue-600/15 to-[#161C28]/90'
                      : 'hover:border-blue-500/40'
                  }`}
                >
                  {badge && (
                    <span className="absolute -top-3 right-6 rounded-full bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] px-3.5 py-1 text-[11px] font-extrabold tracking-wider text-white shadow-[0_0_20px_rgba(29,99,255,0.45)]">
                      {badge}
                    </span>
                  )}

                  <div>
                    <p className="text-sm font-bold text-[#60A5FA]">
                      {pkg.minutes} {copy.pricing.minutesLabel}
                    </p>
                    <p className="mt-3 text-4xl font-extrabold text-white">
                      {formatIdr(pkg.priceIdr)}
                    </p>
                    <p className="mt-2 text-xs text-[#94A3B8]">
                      {formatIdr(pkg.perMinuteIdr)} {copy.pricing.perMinuteLabel} ·{' '}
                      {copy.pricing.validLabel} {pkg.validDays} {copy.pricing.daysLabel}
                    </p>
                  </div>

                  <Link
                    href={`/playground?buy=${pkg.key}#tema=roblox_bot`}
                    className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold transition-all duration-200 ${
                      pkg.highlighted
                        ? 'bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] text-white shadow-[0_0_25px_rgba(29,99,255,0.4)] hover:brightness-110'
                        : 'border border-white/15 bg-white/5 text-white hover:border-blue-500/50 hover:bg-blue-600/20'
                    }`}
                  >
                    <span>{copy.pricing.buyBtn}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              );
            })}
          </div>

          <div className="lumio-glass mt-8 grid gap-4 rounded-2xl p-6 md:grid-cols-3">
            {copy.pricing.guarantees.map((item) => (
              <div key={item} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-blue-400">
                  <Check className="h-3.5 w-3.5" />
                </div>
                <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">{item}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 5: FAQ Accordion */}
        <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
          <div className="mb-10 text-center">
            <p className="text-xs font-bold tracking-widest text-[#60A5FA]">
              {copy.faq.eyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {copy.faq.title}
            </h2>
          </div>

          <div className="space-y-3">
            {copy.faq.items.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="lumio-glass overflow-hidden rounded-2xl transition-all duration-200 hover:border-blue-500/40"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-bold text-white sm:text-base">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-blue-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/5 px-5 py-4 text-xs leading-relaxed text-[#94A3B8] sm:text-sm">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 6: Final CTA Banner */}
        <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
          <div className="lumio-glow relative overflow-hidden rounded-2xl border border-blue-500/40 bg-gradient-to-r from-[#1D63FF]/25 via-[#161C28] to-[#3B82F6]/20 p-8 text-center sm:p-12">
            <h2 className="text-2xl font-extrabold text-white sm:text-4xl">
              {copy.finalCta.title}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
              {copy.finalCta.subtitle}
            </p>
            <Link
              href="/playground#tema=roblox_bot"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] px-8 py-3.5 text-sm font-bold text-white shadow-[0_0_30px_rgba(29,99,255,0.45)] transition hover:brightness-110"
            >
              <span>{copy.finalCta.btn}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* 4-Column Footer */}
      <footer className="border-t border-white/10 bg-[#080B10] py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D63FF] to-[#3B82F6]">
                <Video className="h-4 w-4 text-white" />
              </div>
              <span className="text-base font-extrabold text-white">{copy.brand}</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">{copy.footer.tagline}</p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              {copy.footer.linksTitle}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#94A3B8]">
              <li>
                <a href="#how-it-works" className="hover:text-white">
                  {copy.nav.howItWorks}
                </a>
              </li>
              <li>
                <a href="#themes" className="hover:text-white">
                  {copy.nav.themes}
                </a>
              </li>
              <li>
                <a href="#pricing" className="hover:text-white">
                  {copy.nav.pricing}
                </a>
              </li>
              <li>
                <Link href="/playground#tema=roblox_bot" className="text-blue-400 hover:text-blue-300">
                  Playground
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              {copy.footer.termsTitle}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#94A3B8]">
              {copy.footer.terms.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              {copy.footer.privacyTitle}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#94A3B8]">
              {copy.footer.privacy.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}

