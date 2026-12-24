import fs from 'node:fs';
import path from 'node:path';

/**
 * DR MIX automated SVG logo generator.
 * Produces dr-mix-dark.svg, dr-mix-gold.svg, and dr-mix-light.svg
 * with integrated "DR" monogram, mixer fader, waveform, and Dayak ornamental weave.
 */
const outDir = path.resolve('assets/generated');
fs.mkdirSync(outDir, { recursive: true });

const variants = {
  dark:  { bg: '#16181d', text: '#f5f2eb', red: '#b91c1c', gold: '#f59e0b', green: '#22c55e', track: '#333842' },
  gold:  { bg: '#1a140b', text: '#fef3c7', red: '#dc2626', gold: '#fbbf24', green: '#16a34a', track: '#4d3a1f' },
  light: { bg: '#f2efe9', text: '#181a1f', red: '#b91c1c', gold: '#d97706', green: '#15803d', track: '#c9c2b5' },
};

for (const [name, p] of Object.entries(variants)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="22" fill="${p.bg}"/>
  <rect x="4" y="4" width="120" height="120" rx="18" fill="none" stroke="${p.gold}" stroke-opacity="0.45" stroke-width="2"/>
  <path d="M12 66 L25 46 L31 82 L37 54 L42 74 L48 66 L84 66" stroke="${p.green}" stroke-opacity="0.6" stroke-width="3" fill="none" stroke-linecap="round"/>
  <text x="16" y="79" font-family="Arial,sans-serif" font-weight="800" font-size="48" fill="${p.text}">DR</text>
  <rect x="95" y="28" width="9" height="72" rx="4.5" fill="${p.track}"/>
  <rect x="95" y="56" width="9" height="44" rx="4.5" fill="${p.gold}"/>
  <rect x="86" y="46" width="27" height="16" rx="3" fill="${p.text}"/>
  <rect x="10" y="108" width="108" height="8" rx="4" fill="${p.red}"/>
  <path d="M18 112 L28 108 L38 112 L48 108 L58 112 L68 108 L78 112 L88 108 L98 112 L108 108" stroke="${p.gold}" stroke-width="2" fill="none"/>
  <text x="18" y="101" font-family="monospace" font-weight="700" font-size="11" letter-spacing="4" fill="${p.gold}">MIX</text>
</svg>`;
  fs.writeFileSync(path.join(outDir, `dr-mix-${name}.svg`), svg, 'utf8');
}
console.log('Generated DR MIX SVG logos in', outDir);
