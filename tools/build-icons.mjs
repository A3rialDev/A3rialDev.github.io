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
  typescript: 'typescript', kotlin: 'kotlin', csharp: 'dotnet', cpp: 'cplusplus', lua: 'lua',
  react: 'react', next: 'nextdotjs', tailwind: 'tailwindcss', vue: 'vuedotjs', svelte: 'svelte',
  figma: 'figma', linux: 'linux', nginx: 'nginx', docker: 'docker', postgres: 'postgresql',
  mongodb: 'mongodb', sqlite: 'sqlite', roblox: 'robloxstudio', blender: 'blender', blockbench: 'blockbench', spigot: 'spigotmc',
};

const stroke = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
const glyphs = {
  // Paper: a server block. Velocity: traffic fanning out from one entry point.
  paper: `<g ${stroke}><path d="M12 2.8 20 7v10l-8 4.2L4 17V7z"/><path d="M4 7l8 4.2L20 7M12 11.2v10"/></g>`,
  velocity: `<g ${stroke}><path d="M3 12h7"/><path d="M10 12c3 0 3-6 7-6h4M10 12c3 0 3 6 7 6h4M10 12h11"/></g>`,
  // Photoshop has no simple-icons mark; a plain "Ps" tile stands in.
  photoshop: `<g ${stroke}><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 16V8h2.3a2.4 2.4 0 0 1 0 4.8H7.5M16.8 11.4c-.5-.5-1.1-.7-1.8-.7-1 0-1.6.5-1.6 1.2 0 1.7 3.6.8 3.6 2.7 0 .8-.7 1.4-1.9 1.4-.8 0-1.5-.3-2-.8"/></g>`,
  design: `<g ${stroke}><path d="M4 20l1.2-4.6L16.5 4.1a1.6 1.6 0 0 1 2.3 0l1.1 1.1a1.6 1.6 0 0 1 0 2.3L8.6 18.8z"/><path d="M14.5 6.1l3.4 3.4"/></g>`,
  // Minecraft and Discord libraries have no brand marks; these are neutral glyphs.
  folia: `<g ${stroke}><path d="M5 19c0-8 5-14 14-14 0 9-5 14-14 14z"/><path d="M5 19 14 10"/></g>`,
  bungee: `<g ${stroke}><path d="M21 12h-7"/><path d="M14 12c-3 0-3-6-7-6H3M14 12c-3 0-3 6-7 6H3M14 12H3"/></g>`,
  shield: `<g ${stroke}><path d="M12 3 5 6v5.5c0 4.4 2.9 7.6 7 9.5 4.1-1.9 7-5.1 7-9.5V6z"/><path d="m9 12 2.2 2.2L15 10.4"/></g>`,
  // Bukkit: a bucket. Waterfall: a drop. WorldEdit: a selected region.
  bucket: `<g ${stroke}><path d="M5 9h14l-1.5 10a2 2 0 0 1-2 1.7h-7a2 2 0 0 1-2-1.7z"/><path d="M5.5 9a6.5 6 0 0 1 13 0"/></g>`,
  drop: `<g ${stroke}><path d="M12 3.5c3.2 3.9 6 7 6 10.400a6 6 0 0 1-12 0c0-3.400 2.800-6.500 6-10.400z"/></g>`,
  region: `<g ${stroke}><path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/><rect x="9" y="9" width="6" height="6" rx="1"/></g>`,
  key: `<g ${stroke}><circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l3 3M14 9l2 2"/></g>`,
  braces: `<g ${stroke}><path d="M8 4c-2 0-3 1-3 3v2c0 1.5-.8 3-2 3 1.200 0 2 1.500 2 3v2c0 2 1 3 3 3M16 4c2 0 3 1 3 3v2c0 1.500.800 3 2 3-1.200 0-2 1.500-2 3v2c0 2-1 3-3 3"/><path d="M10 15l4-6"/></g>`,
  packet: `<g ${stroke}><rect x="3" y="7" width="10" height="10" rx="1.500"/><path d="M16 9h5M16 12h3M16 15h5"/></g>`,
  vault: `<g ${stroke}><rect x="3" y="4" width="18" height="15" rx="2"/><circle cx="12" cy="11.500" r="3.500"/><path d="M12 8v1.500M12 13.500V15M7 19v2M17 19v2"/></g>`,
  chat: `<g ${stroke}><path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8 9h8M8 12h5"/></g>`,
  slash: `<g ${stroke}><rect x="3" y="3" width="18" height="18" rx="3"/><path d="m10 16 4-8"/></g>`,
  webhook: `<g ${stroke}><circle cx="12" cy="6" r="2.500"/><circle cx="5.500" cy="17" r="2.500"/><circle cx="18.500" cy="17" r="2.500"/><path d="m10.800 8.200-4 6.500M13.300 8.200l3.900 6.600M8 17h8"/></g>`,
  web: `<g ${stroke}><rect x="3" y="4" width="18" height="16" rx="2.500"/><path d="M3 9h18M7 6.500h.010M10 6.500h.010M9.500 13l-2 2 2 2M14.500 13l2 2-2 2"/></g>`,
  mail: `<g ${stroke}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.500 7 8.500 6 8.500-6"/></g>`,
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
