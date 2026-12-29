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
  label = 'Swift Store AI',
}: BrandLogoProps) {
  const iconDims =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textSize =
    size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-[17px]';

  const isDark = tone === 'dark';
  const containerFill = isDark ? '#6D28D9' : '#1B1023';
  const accentFill = isDark ? '#EDE9FE' : '#8B5CF6';
  const mainInk = '#FFFFFF';
  const wordmarkColor = isDark ? 'text-white' : 'text-[#1B1023]';
  const aiAccentColor = isDark ? 'text-[#C4B5FD]' : 'text-[#6D28D9]';

  // Split "Swift Store AI" cleanly so only the final "AI" token carries the violet accent
  const parts = label.trim().split(' ');
  const endsWithAi = parts.length > 1 && parts[parts.length - 1].toUpperCase() === 'AI';
  const primaryText = endsWithAi ? parts.slice(0, -1).join(' ') : label;
  const accentText = endsWithAi ? parts[parts.length - 1] : '';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDims} shrink-0`}
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="9" fill={containerFill} />
        {/* Angled storefront awning representing swift social-to-store launch */}
        <path
          d="M9 12.5L13.2 8.5H27L22.8 12.5H9Z"
          fill={accentFill}
        />
        {/* Clean structured storefront bag & window mark */}
        <path
          d="M9 15.5H23.2L20.4 27.5H9V15.5Z"
          fill={mainInk}
        />
        {/* Swift forward fold accent */}
        <path
          d="M25.2 15.5H27L24.2 27.5H22.4L25.2 15.5Z"
          fill={accentFill}
        />
        {/* Minimalist handle arc cut */}
        <path
          d="M13 18.8V19.6C13 21.3 14.3 22.5 16 22.5C17.7 22.5 19 21.3 19 19.6V18.8"
          stroke={containerFill}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>

      {showWordmark && (
        <span className={`${textSize} font-bold tracking-tight ${wordmarkColor} leading-none`}>
          {primaryText}
          {accentText && (
            <span className={`ms-1 ${aiAccentColor}`}>{accentText}</span>
          )}
        </span>
      )}
    </span>
  );
}
