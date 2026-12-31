import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';

interface Slide {
  id: string;
  image: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaTo: string;
  theme: 'dark' | 'light';
}

const SLIDES: Slide[] = [
  {
    id: 'electronics',
    image: '/images/banners/electronics.jpg',
    eyebrow: 'Flagship Tech Event',
    title: 'Upgrade Your Everyday Tech.',
    subtitle: 'Smartphones, ultrabooks, audio & smartwatches with instant GPay UPI offers and 1-year brand warranty.',
    ctaLabel: 'Shop Electronics',
    ctaTo: '/products?category=mobiles-tablets',
    theme: 'dark',
  },
  {
    id: 'deals',
    image: '/images/banners/deals.jpg',
    eyebrow: 'Limited-Time Flash Deals',
    title: 'Up to 65% Off Bestsellers.',
    subtitle: 'Fresh drops across running footwear, skincare serums, earbuds, and insulated gear. Free express shipping over ₹499.',
    ctaLabel: 'Grab Flash Deals',
    ctaTo: '/products?flashDeal=true',
    theme: 'dark',
  },
  {
    id: 'fashion',
    image: '/images/banners/fashion.jpg',
    eyebrow: 'New Season Edit',
    title: 'Timeless Style, Curated.',
    subtitle: 'Minimalist wardrobe staples, crisp leather sneakers, structured totes & eyewear tailored for everyday wear.',
    ctaLabel: 'Explore Fashion',
    ctaTo: '/products?category=fashion',
    theme: 'light',
  },
  {
    id: 'home',
    image: '/images/banners/home.jpg',
    eyebrow: 'Home & Kitchen Studio',
    title: 'Designed for Modern Living.',
    subtitle: 'Espresso gear, cast-iron cookware, sculptural lighting & curated decor built to elevate every room.',
    ctaLabel: 'Shop Home & Kitchen',
    ctaTo: '/products?category=kitchen-dining',
    theme: 'light',
  },
];

export const HeroCarousel: React.FC = () => {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => setIdx((p) => (p + 1) % SLIDES.length), 5500);
    return () => window.clearInterval(t);
  }, [paused]);

  const slide = SLIDES[idx];
  const prev = () => setIdx((p) => (p - 1 + SLIDES.length) % SLIDES.length);
  const next = () => setIdx((p) => (p + 1) % SLIDES.length);

  return (
    <section
      aria-label="Featured promotions"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden rounded-3xl shadow-card ring-1 ring-slate-200/70 dark:ring-slate-800 h-[340px] sm:h-[420px] lg:h-[460px]"
    >
      {SLIDES.map((s, i) => {
        const active = i === idx;
        return (
          <div
            key={s.id}
            aria-hidden={!active}
            className={`absolute inset-0 transition-opacity duration-700 ${active ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}
          >
            <img
              src={s.image}
              alt={s.title}
              {...({ fetchpriority: i === 0 ? 'high' : 'low' } as React.ImgHTMLAttributes<HTMLImageElement>)}
              loading={i === 0 ? undefined : 'lazy'}
              className="h-full w-full object-cover object-center"
            />
            <div
              className={`absolute inset-0 ${
                s.theme === 'dark'
                  ? 'bg-gradient-to-r from-navy-950/90 via-navy-950/55 to-transparent'
                  : 'bg-gradient-to-r from-white/90 via-white/65 to-transparent'
              }`}
            />
          </div>
        );
      })}

      {/* Active Slide Copy */}
      <div className="relative z-20 flex h-full items-center px-6 sm:px-12 lg:px-16">
        <div className="max-w-lg">
          <span
            className={`inline-block rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
              slide.theme === 'dark'
                ? 'bg-saffron-500/20 text-saffron-300 ring-1 ring-saffron-400/40'
                : 'bg-navy-900/10 text-navy-900 ring-1 ring-navy-900/15'
            }`}
          >
            {slide.eyebrow}
          </span>
          <h1
            className={`mt-4 font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] ${
              slide.theme === 'dark' ? 'text-white' : 'text-navy-950'
            }`}
          >
            {slide.title}
          </h1>
          <p
            className={`mt-3.5 text-sm sm:text-base leading-relaxed ${
              slide.theme === 'dark' ? 'text-slate-200' : 'text-slate-700'
            }`}
          >
            {slide.subtitle}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={slide.ctaTo}
              className="inline-flex items-center gap-2 rounded-xl bg-saffron-500 hover:bg-saffron-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-saffron-500/25 transition"
            >
              {slide.ctaLabel} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/products"
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${
                slide.theme === 'dark'
                  ? 'bg-white/15 hover:bg-white/25 text-white backdrop-blur-sm'
                  : 'bg-navy-900/10 hover:bg-navy-900/20 text-navy-900'
              }`}
            >
              Browse All 180+ Items
            </Link>
          </div>
        </div>
      </div>

      {/* Controls */}
      <button
        type="button"
        onClick={prev}
        aria-label="Previous slide"
        className="absolute left-3 top-1/2 z-20 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 hover:bg-white text-slate-900 shadow-md backdrop-blur-sm transition"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={next}
        aria-label="Next slide"
        className="absolute right-3 top-1/2 z-20 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 hover:bg-white text-slate-900 shadow-md backdrop-blur-sm transition"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      {/* Dots */}
      <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
        {SLIDES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setIdx(i)}
            aria-label={`Go to slide ${i + 1}`}
            className={`h-2 rounded-full transition-all ${
              i === idx ? 'w-7 bg-saffron-500' : 'w-2 bg-white/60 hover:bg-white'
            }`}
          />
        ))}
      </div>
    </section>
  );
};
