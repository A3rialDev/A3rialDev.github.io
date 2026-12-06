// Builds assets/icons.svg, the single sprite the page uses.
// Brand marks come from simple-icons (CC0); UI glyphs are drawn here.
// Usage: node tools/build-icons.mjs <path-to-simple-icons/icons>
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = process.argv[2];
if (!src) throw new Error('Pass the simple-icons "icons" directory.');

const brands = {
  java: 'openjdk', javascript: 'javascript', python: 'python', shell: 'gnubash',
  html: 'html5', css: 'css', node: 'nodedotjs', mysql: 'mysql', redis: 'redis',
  discordjs: 'discorddotjs', discord: 'discord', gradle: 'gradle', git: 'git',
  github: 'github', pterodactyl: 'pterodactyl', vercel: 'vercel', blade: 'laravel',
};

const stroke = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
const glyphs = {
  // Paper: a server block. Velocity: traffic fanning out from one entry point.
  paper: `<g ${stroke}><path d="M12 2.8 20 7v10l-8 4.2L4 17V7z"/><path d="M4 7l8 4.2L20 7M12 11.2v10"/></g>`,
  velocity: `<g ${stroke}><path d="M3 12h7"/><path d="M10 12c3 0 3-6 7-6h4M10 12c3 0 3 6 7 6h4M10 12h11"/></g>`,
  arrow: `<g ${stroke}><path d="M5 12h14M13 6l6 6-6 6"/></g>`,
  down: `<g ${stroke}><path d="M12 5v14M6 13l6 6 6-6"/></g>`,
  copy: `<g ${stroke}><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></g>`,
  check: `<g ${stroke}><path d="M5 12.5l4.5 4.5L19 7.5"/></g>`,
  lock: `<g ${stroke}><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></g>`,
  external: `<g ${stroke}><path d="M8 16 18 6M10 6h8v8"/></g>`,
};

let out = '<svg xmlns="http://www.w3.org/2000/svg">\n';
for (const [id, slug] of Object.entries(brands)) {
  const svg = readFileSync(join(src, `${slug}.svg`), 'utf8');
  const d = svg.match(/<path d="([^"]+)"/)[1];
  out += `<symbol id="${id}" viewBox="0 0 24 24"><path fill="currentColor" d="${d}"/></symbol>\n`;
}
for (const [id, body] of Object.entries(glyphs)) {
  out += `<symbol id="${id}" viewBox="0 0 24 24">${body}</symbol>\n`;
}
out += '</svg>\n';

const dest = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'icons.svg');
writeFileSync(dest, out);
console.log(`wrote ${dest} (${(out.length / 1024).toFixed(1)} kB)`);
