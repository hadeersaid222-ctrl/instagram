import { useState, type CSSProperties } from 'react';
import { Package } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  style?: CSSProperties;
}

export function SafeImage({ src, alt, className = '', fallbackTitle, style }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50 text-slate-500 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
        style={style}
      >
        <Package className="w-7 h-7 mb-2 text-slate-400" strokeWidth={1.5} />
        {fallbackTitle && (
          <span className="text-xs font-medium text-slate-600 line-clamp-2 max-w-[180px]">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      style={style}
    />
  );
}
