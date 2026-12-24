import { LogoVariant, buildDrMixLogoSvg } from '../utils/logoGenerator';

/**
 * Authentic minimalist Dayak Kalimantan ornamental geometric border ribbon
 * (motif Talawang / Burung Enggang / Zigzag diamond weave)
 * rendered as a razor-thin 4px hairline accent.
 */
export function DayakRibbon({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`h-[4px] w-full shrink-0 overflow-hidden bg-[#181a1f] dark:bg-[#111317] ${className}`}
    >
      <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 1200 8">
        <defs>
          <pattern id="dayakWeave" x="0" y="0" width="48" height="8" patternUnits="userSpaceOnUse">
            <rect width="48" height="8" fill="#181a1f" />
            <polygon points="0,8 12,0 24,8" fill="#b91c1c" />
            <polygon points="24,8 36,0 48,8" fill="#d97706" />
            <polyline points="0,8 12,0 24,8 36,0 48,8" fill="none" stroke="#fef3c7" strokeWidth="0.9" strokeOpacity="0.65" />
            <circle cx="12" cy="5.2" r="1.1" fill="#fef3c7" fillOpacity="0.7" />
            <circle cx="36" cy="5.2" r="1.1" fill="#15803d" />
          </pattern>
        </defs>
        <rect width="1200" height="8" fill="url(#dayakWeave)" />
      </svg>
    </div>
  );
}

export function DrMixEmblem({
  size = 24,
  variant = 'dark',
}: {
  size?: number;
  variant?: LogoVariant;
}) {
  const svgData = encodeURIComponent(buildDrMixLogoSvg(variant, size));
  return (
    <img
      src={`data:image/svg+xml;utf8,${svgData}`}
      alt="DR MIX"
      width={size}
      height={size}
      className="shrink-0 rounded-[4px] select-none"
      draggable={false}
    />
  );
}
