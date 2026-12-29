import { useId } from 'react';

interface BrandLogoProps {
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  label?: string;
}

export function BrandLogo({
  tone = 'light',
  size = 'md',
  showWordmark = true,
  label = 'Swift Store',
}: BrandLogoProps) {
  const gradId = useId();
  const iconDims =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-9 h-9' : 'w-8 h-8';
  const textSize =
    size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-[15.5px]';

  const isDark = tone === 'dark';
  const barFill = '#FFFFFF';
  const accentFill = '#93C5FD';
  const wordmarkColor = isDark ? 'text-white' : 'text-[#0F172A]';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDims} shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2563EB" />
            <stop offset="1" stopColor="#6D28D9" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="8" fill={`url(#${gradId})`} />
        <rect x="9" y="10.5" width="18" height="3" rx="0.75" fill={barFill} />
        <rect x="9" y="16.5" width="11.5" height="9" rx="0.75" fill={barFill} />
        <rect x="23" y="16.5" width="4" height="9" rx="0.75" fill={accentFill} />
      </svg>

      {showWordmark && (
        <span
          className={`${textSize} font-bold tracking-[-0.025em] ${wordmarkColor} leading-none`}
        >
          {label.replace(/\s+AI$/i, '')}
        </span>
      )}
    </span>
  );
}
