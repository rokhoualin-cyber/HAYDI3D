import React, {useId} from 'react';

interface PlatformLogoProps {
  serviceId: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-7 sm:h-8 w-auto max-w-[140px]',
  md: 'h-9 sm:h-11 w-auto max-w-[180px]',
  lg: 'h-8 sm:h-10 w-auto max-w-[165px]',
};

export const PlatformLogo: React.FC<PlatformLogoProps> = ({
  serviceId,
  name,
  size = 'md',
  className = '',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const sizeClass = SIZE_CLASSES[size];

  switch (serviceId) {
    case 'netflix': {
      const clipId = `nf-arch-${uid}`;
      return (
        <svg
          viewBox="0 0 222 64"
          direction="ltr"
          role="img"
          aria-label={name}
          className={`${sizeClass} block select-none ${className}`}
        >
          <defs>
            <clipPath id={clipId}>
              <path d="M 0,0 H 222 V 60 Q 111,45 0,60 Z" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`} fill="#E50914">
            {/* N */}
            <rect x="12" y="5" width="9" height="56" />
            <rect x="31" y="5" width="9" height="56" />
            <polygon points="12,5 21,5 40,61 31,61" />
            {/* E */}
            <rect x="50" y="5" width="9" height="56" />
            <rect x="50" y="5" width="23" height="9" />
            <rect x="50" y="26" width="18" height="8" />
            <rect x="50" y="45" width="23" height="16" />
            {/* T */}
            <rect x="81" y="5" width="26" height="9" />
            <rect x="89.5" y="5" width="9" height="56" />
            {/* F */}
            <rect x="115" y="5" width="9" height="56" />
            <rect x="115" y="5" width="22" height="9" />
            <rect x="115" y="26" width="17" height="8" />
            {/* L */}
            <rect x="145" y="5" width="9" height="56" />
            <rect x="145" y="43" width="22" height="18" />
            {/* I */}
            <rect x="174" y="5" width="9" height="56" />
            {/* X */}
            <polygon points="191,5 200,5 215,61 206,61" />
            <polygon points="206,5 215,5 200,61 191,61" />
          </g>
        </svg>
      );
    }

    case 'disneyplus': {
      const arcGradId = `dp-arc-${uid}`;
      return (
        <svg
          viewBox="0 0 218 76"
          direction="ltr"
          role="img"
          aria-label={name}
          className={`${sizeClass} block select-none ${className}`}
        >
          <defs>
            <linearGradient id={arcGradId} x1="0%" y1="60%" x2="100%" y2="20%">
              <stop offset="0%" stopColor="#1FA2FF" stopOpacity="0" />
              <stop offset="28%" stopColor="#1FA2FF" stopOpacity="0.95" />
              <stop offset="76%" stopColor="#72E3FF" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
          </defs>
          {/* Iconic sweeping arc over Disney into the + sign */}
          <path
            d="M 14,38 C 46,-2 138,-6 184,33"
            fill="none"
            stroke={`url(#${arcGradId})`}
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <circle cx="185" cy="34" r="2.6" fill="#FFFFFF" opacity="0.95" />
          {/* Calligraphic Disney wordmark */}
          <text
            x="10"
            y="60"
            fill="#FFFFFF"
            style={{
              fontFamily: "'Berkshire Swash', 'Cormorant Garamond', Georgia, serif",
              fontSize: '46px',
              letterSpacing: '-0.5px',
            }}
          >
            Disney
          </text>
          {/* Plus emblem */}
          <g fill="#5ED2FF">
            <rect x="180" y="37" width="5.5" height="24" rx="2.75" />
            <rect x="170.75" y="46.25" width="24" height="5.5" rx="2.75" />
          </g>
        </svg>
      );
    }

    case 'prime': {
      return (
        <svg
          viewBox="0 0 198 70"
          direction="ltr"
          role="img"
          aria-label={name}
          className={`${sizeClass} block select-none ${className}`}
        >
          <text
            x="99"
            y="38"
            textAnchor="middle"
            fill="#FFFFFF"
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontSize: '42px',
              fontWeight: 700,
              letterSpacing: '-1.5px',
            }}
          >
            prime
          </text>
          {/* Signature curved smile arrow */}
          <path
            d="M 38,47 Q 99,68 160,48"
            fill="none"
            stroke="#00A8E1"
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          <path
            d="M 150,45 L 163,47 L 156,59"
            fill="none"
            stroke="#00A8E1"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case 'hbomax': {
      return (
        <svg
          viewBox="0 0 228 56"
          direction="ltr"
          role="img"
          aria-label={name}
          className={`${sizeClass} block select-none ${className}`}
        >
          {/* Classic HBO geometric monogram with bullseye O */}
          <g fill="#FFFFFF">
            {/* H */}
            <rect x="4" y="10" width="11" height="36" />
            <rect x="26" y="10" width="11" height="36" />
            <rect x="13" y="23" width="15" height="10" />
            {/* B */}
            <path d="M 43,10 H 63 C 72,10 76,14 76,20 C 76,24 73,26.8 69,27.6 C 74,28.5 77.5,31.5 77.5,36.2 C 77.5,42.5 72.5,46 63.5,46 H 43 Z M 53.5,17.5 V 24.5 H 61.5 C 64.5,24.5 66,23.2 66,21 C 66,18.8 64.5,17.5 61.5,17.5 Z M 53.5,31.5 V 38.5 H 62.5 C 65.8,38.5 67.5,37.2 67.5,35 C 67.5,32.7 65.8,31.5 62.5,31.5 Z" />
            {/* O with iconic bullseye dot */}
            <circle cx="101" cy="28" r="18.2" />
            <circle cx="101" cy="28" r="8.2" fill="#070709" />
            <circle cx="101" cy="28" r="4.6" fill="#FFFFFF" />
          </g>
          {/* Sleek MAX wordmark */}
          <text
            x="128"
            y="41"
            fill="#6C8EFF"
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontSize: '37px',
              fontWeight: 800,
              letterSpacing: '-1px',
            }}
          >
            max
          </text>
        </svg>
      );
    }

    case 'youtube': {
      return (
        <svg
          viewBox="0 0 214 54"
          direction="ltr"
          role="img"
          aria-label={name}
          className={`${sizeClass} block select-none ${className}`}
        >
          {/* Red rounded play badge */}
          <rect x="4" y="8" width="54" height="38" rx="11" fill="#FF0000" />
          <polygon points="25,18.5 25,35.5 40,27" fill="#FFFFFF" />
          {/* Wordmark */}
          <text
            x="67"
            y="38"
            fill="#FFFFFF"
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontSize: '34px',
              fontWeight: 800,
              letterSpacing: '-1.5px',
            }}
          >
            YouTube
          </text>
        </svg>
      );
    }

    case 'appletv': {
      return (
        <svg
          viewBox="0 0 176 58"
          direction="ltr"
          role="img"
          aria-label={name}
          className={`${sizeClass} block select-none ${className}`}
        >
          {/* Clean Apple mark */}
          <g fill="#F5F5F7" transform="translate(18, 6) scale(1.18)">
            <path d="M21.4 16.5c-.04-3.7 3.02-5.48 3.16-5.56-1.72-2.52-4.4-2.86-5.35-2.9-2.27-.23-4.44 1.34-5.59 1.34-1.15 0-2.93-1.3-4.82-1.27-2.48.04-4.76 1.44-6.04 3.66-2.58 4.47-.66 11.09 1.85 14.72 1.23 1.77 2.69 3.77 4.61 3.7 1.85-.07 2.55-1.2 4.78-1.2 2.23 0 2.86 1.2 4.82 1.16 1.99-.03 3.25-1.81 4.47-3.59 1.41-2.06 1.99-4.06 2.02-4.16-.04-.02-3.87-1.48-3.91-5.9z" />
            <path d="M17.75 5.4c1.02-1.24 1.71-2.96 1.52-4.68-1.47.06-3.25.98-4.3 2.21-.94 1.09-1.77 2.84-1.55 4.52 1.64.13 3.31-.83 4.33-2.05z" />
          </g>
          {/* tv+ wordmark */}
          <text
            x="64"
            y="43"
            fill="#F5F5F7"
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontSize: '43px',
              fontWeight: 600,
              letterSpacing: '-1.5px',
            }}
          >
            tv+
          </text>
        </svg>
      );
    }

    case 'spotify': {
      return (
        <svg
          viewBox="0 0 206 58"
          direction="ltr"
          role="img"
          aria-label={name}
          className={`${sizeClass} block select-none ${className}`}
        >
          {/* Green Spotify icon */}
          <circle cx="29" cy="29" r="22" fill="#1DB954" />
          <path
            d="M 18,22.5 C 26,20.2 35.5,21 42,24.8"
            fill="none"
            stroke="#070709"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path
            d="M 19.8,29.8 C 26.8,28 34.4,28.8 39.8,32"
            fill="none"
            stroke="#070709"
            strokeWidth="3.1"
            strokeLinecap="round"
          />
          <path
            d="M 21.4,36.8 C 27,35.4 33,36 37.5,38.7"
            fill="none"
            stroke="#070709"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <text
            x="60"
            y="39"
            fill="#1DB954"
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontSize: '34px',
              fontWeight: 800,
              letterSpacing: '-1px',
            }}
          >
            Spotify
          </text>
        </svg>
      );
    }

    case 'twitch': {
      return (
        <svg
          viewBox="0 0 206 58"
          direction="ltr"
          role="img"
          aria-label={name}
          className={`${sizeClass} block select-none ${className}`}
        >
          {/* Twitch glitch bubble */}
          <path
            d="M 13,6 L 6,15 V 45 H 18 V 53 L 26,45 H 36 L 49,32 V 6 Z"
            fill="#9146FF"
          />
          <path
            d="M 43,12 V 29.5 L 36.5,36 H 26 L 19.5,42.5 V 36 H 12.5 V 12 Z"
            fill="#070709"
          />
          <rect x="33.5" y="18" width="4.2" height="10.5" fill="#9146FF" />
          <rect x="23.5" y="18" width="4.2" height="10.5" fill="#9146FF" />
          <text
            x="59"
            y="40"
            fill="#FFFFFF"
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontSize: '35px',
              fontWeight: 900,
              letterSpacing: '-1px',
            }}
          >
            twitch
          </text>
        </svg>
      );
    }

    case 'shahid': {
      return (
        <svg
          viewBox="0 0 214 58"
          direction="ltr"
          role="img"
          aria-label={name}
          className={`${sizeClass} block select-none ${className}`}
        >
          <circle cx="24" cy="29" r="14" fill="none" stroke="#00C853" strokeWidth="4" />
          <polygon points="20,22 20,36 32,29" fill="#00C853" />
          <text
            x="48"
            y="40"
            fill="#FFFFFF"
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontSize: '34px',
              fontWeight: 800,
              letterSpacing: '-0.8px',
            }}
          >
            SHAHID
          </text>
        </svg>
      );
    }

    case 'starzplay': {
      return (
        <svg
          viewBox="0 0 236 58"
          direction="ltr"
          role="img"
          aria-label={name}
          className={`${sizeClass} block select-none ${className}`}
        >
          <text
            x="118"
            y="40"
            textAnchor="middle"
            fill="#FFFFFF"
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontSize: '32px',
              fontWeight: 900,
              letterSpacing: '1.5px',
            }}
          >
            STARZ<tspan fill="#00E5FF">PLAY</tspan>
          </text>
        </svg>
      );
    }

    case 'osnplus': {
      return (
        <svg
          viewBox="0 0 180 58"
          direction="ltr"
          role="img"
          aria-label={name}
          className={`${sizeClass} block select-none ${className}`}
        >
          <text
            x="82"
            y="41"
            textAnchor="middle"
            fill="#FFFFFF"
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontSize: '40px',
              fontWeight: 900,
              letterSpacing: '2px',
            }}
          >
            OSN
          </text>
          <g fill="#FF2D55">
            <rect x="139" y="16" width="6" height="26" rx="3" />
            <rect x="129" y="26" width="26" height="6" rx="3" />
          </g>
        </svg>
      );
    }

    case 'tod': {
      return (
        <svg
          viewBox="0 0 160 58"
          direction="ltr"
          role="img"
          aria-label={name}
          className={`${sizeClass} block select-none ${className}`}
        >
          <text
            x="80"
            y="42"
            textAnchor="middle"
            fill="#C084FC"
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontSize: '42px',
              fontWeight: 900,
              letterSpacing: '4px',
            }}
          >
            TOD
          </text>
        </svg>
      );
    }

    case 'crunchyroll': {
      return (
        <svg
          viewBox="0 0 236 58"
          direction="ltr"
          role="img"
          aria-label={name}
          className={`${sizeClass} block select-none ${className}`}
        >
          <circle cx="24" cy="29" r="16" fill="#F47521" />
          <circle cx="27" cy="29" r="10.5" fill="#070709" />
          <circle cx="29.5" cy="29" r="6" fill="#F47521" />
          <text
            x="48"
            y="39"
            fill="#F47521"
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontSize: '28px',
              fontWeight: 800,
              letterSpacing: '-0.8px',
            }}
          >
            crunchyroll
          </text>
        </svg>
      );
    }

    default:
      return (
        <span className="font-display text-2xl font-bold tracking-wide text-[#F5EFE0]">
          {name}
        </span>
      );
  }
};
