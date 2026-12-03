import { useId } from 'react';

interface WorkSyncLogoProps {
  size?: number;
  withContainer?: boolean;
  className?: string;
}

export function WorkSyncLogo({
  size = 34,
  withContainer = false,
  className = '',
}: WorkSyncLogoProps) {
  const gradId = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="55%" stopColor="#9333EA" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
      </defs>
      {withContainer && (
        <rect x="2" y="2" width="36" height="36" rx="10" fill={`url(#${gradId})`} fillOpacity="0.12" />
      )}
      <path
        d={
          withContainer
            ? 'M7 11.5L13.2 28.5C13.8 30.1 16.1 30.1 16.8 28.5L20 20.8L23.2 28.5C23.9 30.1 26.2 30.1 26.8 28.5L33 11.5'
            : 'M6 10.5L12.6 29.2C13.3 31 15.8 31 16.5 29.2L20 20.6L23.5 29.2C24.2 31 26.7 31 27.4 29.2L34 10.5'
        }
        stroke={`url(#${gradId})`}
        strokeWidth={withContainer ? '4.2' : '4.5'}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
