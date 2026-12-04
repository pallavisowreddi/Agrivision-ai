import React from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface PageHeaderProps {
  /** Main heading text */
  title: string;
  /** Optional sub-heading beneath the title */
  subtitle?: string;
  /** Optional text to render as a pill badge in the top-right corner */
  badge?: string;
  /**
   * URL / imported image path to use as the hero background.
   * When omitted a solid dark-green gradient is used.
   */
  bgImage?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Hero-style page header (~220 px tall) with:
 * - Optional full-bleed background image
 * - Dark-green gradient overlay for legibility
 * - Large white title + smaller subtitle
 * - Optional pill badge (top-right)
 */
const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  badge,
  bgImage,
}) => {
  return (
    <header
      className="relative w-full overflow-hidden rounded-b-3xl"
      style={{ height: 220 }}
      role="banner"
    >
      {/* ── Background image (optional) ───────────────────────────────────── */}
      {bgImage && (
        <img
          src={bgImage}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center"
          draggable={false}
        />
      )}

      {/* ── Gradient overlay ──────────────────────────────────────────────── */}
      <div
        className="absolute inset-0"
        style={{
          background: bgImage
            ? 'linear-gradient(135deg, rgba(3,20,14,0.88) 0%, rgba(3,20,14,0.65) 55%, rgba(12,48,38,0.80) 100%)'
            : 'linear-gradient(135deg, #03140e 0%, #0a2e1e 60%, #0c3026 100%)',
        }}
        aria-hidden="true"
      />

      {/* ── Scan-line decorative stripe ───────────────────────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(67,229,165,1) 2px, rgba(67,229,165,1) 3px)',
        }}
        aria-hidden="true"
      />

      {/* ── Emerald accent line at bottom ─────────────────────────────────── */}
      <div
        className="absolute bottom-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(67,229,165,0.45), transparent)' }}
        aria-hidden="true"
      />

      {/* ── Content ───────────────────────────────────────────────────────── */}
      <div className="relative z-10 flex flex-col justify-end h-full px-8 pb-8 gap-1.5">
        <h1
          className="text-white font-bold font-poppins leading-tight"
          style={{ fontSize: 'clamp(1.6rem, 3vw, 2.25rem)' }}
        >
          {title}
        </h1>

        {subtitle && (
          <p className="text-agri-light/65 font-inter text-sm max-w-xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {/* ── Optional badge (top-right) ────────────────────────────────────── */}
      {badge && (
        <div className="absolute top-5 right-6 z-10">
          <span
            className={[
              'inline-flex items-center',
              'px-3.5 py-1 rounded-full',
              'bg-agri-emerald/15 border border-agri-emerald/30',
              'text-agri-emerald text-xs font-semibold tracking-wider font-inter',
              'backdrop-blur-sm',
            ].join(' ')}
          >
            {badge}
          </span>
        </div>
      )}
    </header>
  );
};

export default PageHeader;
