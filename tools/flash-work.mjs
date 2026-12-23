// Recalcule js/flash-work.js (travail, épaisseurs et encres de chaque flash). Usage : node tools/flash-work.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const js = path.join(path.dirname(fileURLToPath(import.meta.url)), '../js'), out = path.join(js, 'flash-work.js'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flash-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}'); for (const f of ['flash.js', 'flash-parts.js', 'flash-book.js', 'designs.js']) fs.copyFileSync(path.join(js, f), path.join(tmp, f)); fs.writeFileSync(path.join(tmp, 'flash-work.js'), 'export const WORK = {};\n');
const { DESIGNS } = await import(path.join(tmp, 'designs.js'));
fs.writeFileSync(out, `// Fichier produit par tools/flash-work.mjs : travail, épaisseurs de trait et encres de chaque flash.\nexport const WORK = {\n${DESIGNS.map(d => `  ${d.id}: ${JSON.stringify([d.work, d.widths, d.inks])},`).join('\n')}\n};\n`);
for (const d of DESIGNS) console.log(d.level, d.work, d.price, d.diff, d.min, d.id); fs.rmSync(tmp, { recursive: true });
