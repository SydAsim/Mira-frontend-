interface LiquidGlassBackdropProps {
  variant?: 'v2' | 'v3';
  primaryRgb?: string;
  silkLightHex?: string;
  silkDeepHex?: string;
}

export function LiquidGlassBackdrop({
  variant = 'v2',
  primaryRgb = '19, 122, 85',
  silkLightHex = '#8DE0C2',
  silkDeepHex = '#26A678',
}: LiquidGlassBackdropProps) {
  if (variant === 'v3') {
    return (
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden select-none z-0"
        aria-hidden="true"
      >
        <div
          className="absolute inset-0 transition-colors duration-300 dark:hidden"
          style={{
            background:
              'linear-gradient(140deg, #F4F7FA 0%, #EFF5F7 55%, #EEF6F3 100%)',
          }}
        />
        <div
          className="absolute inset-0 hidden dark:block transition-colors duration-300"
          style={{
            background:
              'linear-gradient(140deg, #0B141A 0%, #0D1920 55%, #0A151B 100%)',
          }}
        />
        <div
          className="absolute -top-28 right-[-4%] h-[420px] w-[520px] rounded-full opacity-60 dark:opacity-30 blur-[95px] transition-all duration-300"
          style={{
            background: `radial-gradient(circle, rgba(${primaryRgb}, 0.24) 0%, rgba(196, 224, 250, 0.35) 55%, transparent 78%)`,
          }}
        />
        <div
          className="absolute -bottom-24 -left-20 h-[360px] w-[400px] rounded-full opacity-55 dark:opacity-25 blur-[90px] transition-all duration-300"
          style={{
            background: `radial-gradient(circle, rgba(${primaryRgb}, 0.2) 0%, rgba(208, 228, 248, 0.25) 55%, transparent 78%)`,
          }}
        />
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden select-none z-0"
      aria-hidden="true"
    >
      {/* Cool glacial atmospheric base */}
      <div
        className="absolute inset-0 transition-colors duration-300 dark:hidden"
        style={{
          background:
            'linear-gradient(132deg, #D6E7F4 0%, #E4F1ED 44%, #DCE8F6 76%, #E8F2F0 100%)',
        }}
      />
      <div
        className="absolute inset-0 hidden dark:block transition-colors duration-300"
        style={{
          background:
            'linear-gradient(132deg, #071118 0%, #0A1822 48%, #09131D 100%)',
        }}
      />

      {/* Luminous ambient light sources positioned behind sidebar, KPI cards, and analytics */}
      {/* 1. Behind sidebar: soft tinted glow so sidebar frost visibly refracts */}
      <div
        className="absolute -top-24 -left-24 h-[520px] w-[460px] rounded-full opacity-85 dark:opacity-45 blur-[85px] transition-all duration-300"
        style={{
          background: `radial-gradient(circle, rgba(${primaryRgb}, 0.42) 0%, rgba(130, 212, 240, 0.32) 52%, transparent 78%)`,
        }}
      />
      <div
        className="absolute bottom-[-110px] left-[40px] h-[420px] w-[440px] rounded-full opacity-90 dark:opacity-40 blur-[80px] transition-all duration-300"
        style={{
          background: `radial-gradient(circle, rgba(${primaryRgb}, 0.46) 0%, rgba(${primaryRgb}, 0.18) 48%, transparent 76%)`,
        }}
      />

      {/* 2. Top-center pale blue + accent band bleeding softly behind KPI row & floating header */}
      <div
        className="absolute -top-28 left-[28%] h-[420px] w-[580px] rounded-full opacity-85 dark:opacity-40 blur-[90px] transition-all duration-300"
        style={{
          background: `radial-gradient(ellipse, rgba(132, 194, 248, 0.52) 0%, rgba(${primaryRgb}, 0.20) 55%, transparent 78%)`,
        }}
      />

      {/* 3. Top-right optical light source */}
      <div
        className="absolute -top-24 right-[-6%] h-[520px] w-[660px] rounded-full opacity-90 dark:opacity-45 blur-[95px] transition-all duration-300"
        style={{
          background: `radial-gradient(ellipse at 45% 45%, rgba(${primaryRgb}, 0.46) 0%, rgba(110, 196, 240, 0.34) 50%, transparent 78%)`,
        }}
      />

      {/* 4. Center-right & lower ambient prism behind Verification Trace & Gauge */}
      <div
        className="absolute top-[42%] left-[44%] h-[480px] w-[620px] rounded-full opacity-75 dark:opacity-35 blur-[100px] transition-all duration-300"
        style={{
          background: `radial-gradient(ellipse, rgba(${primaryRgb}, 0.32) 0%, rgba(145, 196, 246, 0.30) 52%, transparent 78%)`,
        }}
      />

      {/* Subtle translucent optical glass lens shapes (Apple Glass Materials refraction) */}
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        className="absolute inset-0 w-full h-full opacity-75 dark:opacity-35"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="glass-lens-1" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
            <stop offset="65%" stopColor={silkLightHex} stopOpacity="0.30" />
            <stop offset="100%" stopColor="#5BB6E8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="glass-lens-2" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
            <stop offset="60%" stopColor="#93C5FD" stopOpacity="0.26" />
            <stop offset="100%" stopColor={silkDeepHex} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="glass-ribbon" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="50%" stopColor={silkLightHex} stopOpacity="0.26" />
            <stop offset="100%" stopColor="#86C5F8" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        {/* Soft refractive orb behind top-right / gauge */}
        <circle cx="1180" cy="240" r="290" fill="url(#glass-lens-1)" />
        {/* Soft refractive orb behind KPI/Trace center */}
        <circle cx="620" cy="520" r="320" fill="url(#glass-lens-2)" />
        {/* Delicate sweeping specular refraction arc */}
        <path
          d="M-60,640 C260,460 540,760 880,520 C1150,330 1320,160 1520,210 L1520,940 L-60,940 Z"
          fill="url(#glass-ribbon)"
        />
        <path
          d="M-60,640 C260,460 540,760 880,520 C1150,330 1320,160 1520,210"
          stroke="rgba(255,255,255,0.58)"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
