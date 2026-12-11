import { useEffect, useState } from 'react';
import { sanitizeExternalUrl } from '../lib/utils';

interface BrandLogoProps {
  logoUrl?: string;
  businessName?: string;
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
}

export function BrandLogo({
  logoUrl,
  businessName = 'E-Invite Hub',
  size = 'md',
  inverted = false,
}: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);
  const safeLogo = sanitizeExternalUrl(logoUrl);

  useEffect(() => {
    setImgError(false);
  }, [safeLogo]);

  const heightClass = size === 'sm' ? 'h-7' : size === 'lg' ? 'h-10' : 'h-8';
  const textClass =
    size === 'sm'
      ? 'text-lg'
      : size === 'lg'
        ? 'text-2xl'
        : 'text-[22px]';

  if (safeLogo && !imgError) {
    return (
      <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
        <img
          src={safeLogo}
          alt={businessName}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`${heightClass} w-auto object-contain`}
        />
        <span
          className={`font-display font-semibold tracking-tight ${textClass} ${
            inverted ? 'text-[#FAF6F0]' : 'text-[#2A2421]'
          }`}
        >
          {businessName}
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        viewBox="0 0 36 36"
        className={`${heightClass} w-auto shrink-0`}
        aria-hidden="true"
        fill="none"
      >
        <circle
          cx="14.5"
          cy="18"
          r="9.5"
          stroke={inverted ? '#C9A86A' : '#9E7B47'}
          strokeWidth="1.4"
        />
        <circle
          cx="21.5"
          cy="18"
          r="9.5"
          stroke={inverted ? '#FAF6F0' : '#5C1E2E'}
          strokeWidth="1.4"
        />
      </svg>
      <span
        className={`font-display font-semibold tracking-tight ${textClass} ${
          inverted ? 'text-[#FAF6F0]' : 'text-[#2A2421]'
        }`}
      >
        {businessName}
      </span>
    </span>
  );
}
