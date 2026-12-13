#!/usr/bin/env node
/**
 * Build script zero-dependance pour Shelly-like Flow Cards.
 *
 * Assemble src/shelly-like-power-flow-card.js et src/shelly-like-energy-flow-card.js
 * dans un unique module dist/shelly-like-flow-cards.js compatible avec le Marketplace
 * Home Assistant (HA 2026.11+) et HACS.
 *
 * Chaque source est encapsulee dans une IIFE ('use strict') afin d'eviter toute collision
 * de constantes ou de helpers globaux (CARD_VERSION, TILE_HEIGHT, CARD_CSS, etc.).
 *
 * Usage :
 *   node scripts/build.mjs          # Genere dist/shelly-like-flow-cards.js
 *   node scripts/build.mjs --check  # Verifie la syntaxe et la fraicheur du bundle
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const SOURCES = [
  {
    type: 'shelly-like-power-flow-card',
    legacyType: 'shelly-energy-flow-card',
    file: path.join(ROOT_DIR, 'src', 'shelly-like-power-flow-card.js'),
  },
  {
    type: 'shelly-like-energy-flow-card',
    legacyType: 'shelly-energy-period-card',
    file: path.join(ROOT_DIR, 'src', 'shelly-like-energy-flow-card.js'),
  },
];

const OUT_FILE = path.join(ROOT_DIR, 'dist', 'shelly-like-flow-cards.js');
const CHECK_MODE = process.argv.includes('--check');

function extractVersion(source, filePath) {
  const match = source.match(/const\s+CARD_VERSION\s*=\s*'([^']+)';/);
  if (!match) {
    throw new Error(`CARD_VERSION introuvable dans ${path.relative(ROOT_DIR, filePath)}`);
  }
  return match[1];
}

function validateSyntax(code, label) {
  new vm.Script(code, { filename: label });
}

function normalizeNewlines(text) {
  return text.replace(/\r\n/g, '\n');
}

function main() {
  const sections = [];
  const manifestLines = [];

  for (const entry of SOURCES) {
    const raw = normalizeNewlines(fs.readFileSync(entry.file, 'utf8')).trimEnd();
    const relPath = path.relative(ROOT_DIR, entry.file).replace(/\\/g, '/');
    validateSyntax(raw, relPath);

    const version = extractVersion(raw, entry.file);
    manifestLines.push(
      ` *   - ${entry.type} v${version} (alias: ${entry.legacyType}) <- ${relPath}`
    );

    sections.push(
      [
        `// ============================================================================`,
        `// ${entry.type} v${version} (${relPath})`,
        `// ============================================================================`,
        `(() => {`,
        `  'use strict';`,
        raw,
        `})();`,
      ].join('\n')
    );
  }

  const banner = [
    `/**`,
    ` * Shelly-like Flow Cards — Combined Home Assistant Dashboard Bundle`,
    ` *`,
    ` * Cartes incluses :`,
    ...manifestLines,
    ` *`,
    ` * Genere automatiquement via : npm run build (node scripts/build.mjs)`,
    ` * Licence : MIT`,
    ` */`,
    ``,
  ].join('\n');

  const bundle = `${banner}${sections.join('\n\n')}\n`;
  validateSyntax(bundle, 'dist/shelly-like-flow-cards.js');

  if (CHECK_MODE) {
    if (!fs.existsSync(OUT_FILE)) {
      console.error(`ERREUR: ${path.relative(ROOT_DIR, OUT_FILE)} est manquant. Lancez "npm run build".`);
      process.exit(1);
    }
    const current = normalizeNewlines(fs.readFileSync(OUT_FILE, 'utf8'));
    if (current !== bundle) {
      console.error(
        `ERREUR: ${path.relative(ROOT_DIR, OUT_FILE)} n'est pas a jour par rapport a src/. Lancez "npm run build".`
      );
      process.exit(1);
    }
    console.log(
      `OK: dist/shelly-like-flow-cards.js est valide et a jour (${Buffer.byteLength(bundle, 'utf8')} octets).`
    );
    return;
  }

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, bundle, 'utf8');
  console.log(
    `Build termine: ${path.relative(ROOT_DIR, OUT_FILE).replace(/\\/g, '/')} (${Buffer.byteLength(bundle, 'utf8')} octets)`
  );
  for (const entry of SOURCES) {
    const size = fs.statSync(entry.file).size;
    console.log(`  - ${path.relative(ROOT_DIR, entry.file).replace(/\\/g, '/')} (${size} octets)`);
  }
}

main();
