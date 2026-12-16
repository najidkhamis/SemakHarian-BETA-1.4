import { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface ActivityImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ActivityImage({
  src,
  alt,
  className = '',
  fallbackLabel = 'Tiada gambar',
}: ActivityImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 bg-surface-container-low text-on-surface-variant p-3 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-5 h-5 text-outline shrink-0" aria-hidden="true" />
        <span className="text-xs font-medium leading-tight">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
