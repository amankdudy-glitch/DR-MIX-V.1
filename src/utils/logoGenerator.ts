export type LogoVariant = 'dark' | 'gold' | 'light';

export function buildDrMixLogoSvg(variant: LogoVariant = 'dark', size = 256): string {
  const palette = {
    dark: {
      bg: '#16181d',
      bgAccent: '#23262e',
      text: '#f5f2eb',
      primary: '#b91c1c',
      gold: '#f59e0b',
      jade: '#22c55e',
      track: '#333842',
    },
    gold: {
      bg: '#1a140b',
      bgAccent: '#2c200f',
      text: '#fef3c7',
      primary: '#dc2626',
      gold: '#fbbf24',
      jade: '#16a34a',
      track: '#4d3a1f',
    },
    light: {
      bg: '#f2efe9',
      bgAccent: '#e5e0d6',
      text: '#181a1f',
      primary: '#b91c1c',
      gold: '#d97706',
      jade: '#15803d',
      track: '#c9c2b5',
    },
  }[variant];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128" fill="none">
  <rect width="128" height="128" rx="22" fill="${palette.bg}"/>
  <rect x="4" y="4" width="120" height="120" rx="18" stroke="${palette.gold}" stroke-opacity="0.45" stroke-width="2"/>
  <!-- Top Dayak geometric ornament -->
  <path d="M20 16 L32 10 L44 16 L56 10 L68 16 L80 10 L92 16 L104 10 L108 12" stroke="${palette.primary}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M20 16 L32 22 L44 16 L56 22 L68 16 L80 22 L92 16 L104 22" stroke="${palette.gold}" stroke-opacity="0.8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- Waveform flowing behind monogram -->
  <path d="M12 66 L20 66 L25 46 L31 82 L37 54 L42 74 L48 66 L84 66" stroke="${palette.jade}" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- DR Monogram -->
  <text x="16" y="79" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="48" letter-spacing="-2.5" fill="${palette.text}">DR</text>
  <!-- Integrated Mixer Fader -->
  <rect x="95" y="28" width="9" height="72" rx="4.5" fill="${palette.track}"/>
  <rect x="95" y="56" width="9" height="44" rx="4.5" fill="${palette.gold}"/>
  <rect x="86" y="46" width="27" height="16" rx="3" fill="${palette.text}" stroke="${palette.bg}" stroke-width="2"/>
  <rect x="90" y="53" width="19" height="2" rx="1" fill="${palette.primary}"/>
  <!-- Mini tick marks -->
  <line x1="83" y1="36" x2="87" y2="36" stroke="${palette.gold}" stroke-width="1.5"/>
  <line x1="83" y1="54" x2="87" y2="54" stroke="${palette.gold}" stroke-width="1.5"/>
  <line x1="83" y1="72" x2="87" y2="72" stroke="${palette.gold}" stroke-width="1.5"/>
  <line x1="83" y1="90" x2="87" y2="90" stroke="${palette.gold}" stroke-width="1.5"/>
  <!-- Bottom Dayak Talawang woven accent bar -->
  <rect x="10" y="108" width="108" height="8" rx="4" fill="${palette.primary}"/>
  <path d="M18 112 L28 108 L38 112 L48 108 L58 112 L68 108 L78 112 L88 108 L98 112 L108 108" stroke="${palette.gold}" stroke-width="2" stroke-linejoin="round"/>
  <text x="18" y="101" font-family="JetBrains Mono, monospace" font-weight="700" font-size="11" letter-spacing="4" fill="${palette.gold}">MIX</text>
</svg>`;
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadLogoSvg(variant: LogoVariant): void {
  const svg = buildDrMixLogoSvg(variant, 512);
  triggerFileDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `dr-mix-logo-${variant}.svg`);
}

export async function downloadLogoPng(variant: LogoVariant, size: number): Promise<void> {
  const svg = buildDrMixLogoSvg(variant, size);
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, size, size);
      canvas.toBlob((pngBlob) => {
        URL.revokeObjectURL(url);
        if (pngBlob) {
          triggerFileDownload(pngBlob, `dr-mix-icon-${size}x${size}-${variant}.png`);
        }
        resolve();
      }, 'image/png');
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}
