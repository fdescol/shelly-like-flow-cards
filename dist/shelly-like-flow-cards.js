/**
 * Shelly-like Flow Cards — Combined Home Assistant Dashboard Bundle
 *
 * Cartes incluses :
 *   - shelly-like-power-flow-card v3.0.1 (alias: shelly-energy-flow-card) <- src/shelly-like-power-flow-card.js
 *   - shelly-like-energy-flow-card v2.0.0 (alias: shelly-energy-period-card) <- src/shelly-like-energy-flow-card.js
 *
 * Genere automatiquement via : npm run build (node scripts/build.mjs)
 * Licence : MIT
 */
// ============================================================================
// shelly-like-power-flow-card v3.0.1 (src/shelly-like-power-flow-card.js)
// ============================================================================
(() => {
  'use strict';
const CARD_VERSION = '3.0.1';
const TILE_HEIGHT = 54;
const TILE_GAP = 10;
const TILE_STRIDE = TILE_HEIGHT + TILE_GAP;

const DEFAULT_COLORS = [
  '#a855f7',
  '#06b6d4',
  '#f97316',
  '#eab308',
  '#10b981',
  '#ec4899',
  '#3b82f6',
  '#ef4444',
  '#84cc16',
  '#14b8a6',
  '#f59e0b',
  '#8b5cf6',
];

function cleanPowerSensorName(rawName) {
  if (!rawName) return '';
  return String(rawName)
    .replace(/\s*\((puissance|power)\)\s*$/i, '')
    .replace(/\s+(puissance|power)\s*$/i, '')
    .trim();
}

function slugifyId(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'item';
}

function resolveEntityAreaId(hass, entityId, explicitArea) {
  if (explicitArea) return explicitArea;
  if (!hass || !entityId) return '';
  const ent = hass.entities && hass.entities[entityId];
  if (ent && ent.area_id) return ent.area_id;
  if (ent && ent.device_id && hass.devices && hass.devices[ent.device_id]) {
    const dev = hass.devices[ent.device_id];
    if (dev && dev.area_id) return dev.area_id;
  }
  return '';
}

function formatAreaName(areaObj) {
  if (!areaObj) return '';
  if (areaObj.area_id === 'all_house' && areaObj.name === 'All House') {
    return 'Toute la maison';
  }
  return areaObj.name || areaObj.area_id || '';
}

function cloneConfig(cfg) {
  try {
    return typeof structuredClone === 'function'
      ? structuredClone(cfg || {})
      : JSON.parse(JSON.stringify(cfg || {}));
  } catch {
    return JSON.parse(JSON.stringify(cfg || {}));
  }
}

const CARD_CSS = `
:host {
  display: block;
  color-scheme: light dark;
  font-family: var(--ha-font-family-body, Roboto, system-ui, -apple-system, sans-serif);
  --card-bg: linear-gradient(155deg, #1d2838 0%, #151d2a 55%, #11161f 100%);
  --card-border: rgba(148, 197, 255, 0.16);
  --card-shadow: 0 14px 36px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  --glow-grid: rgba(59, 158, 255, 0.14);
  --glow-solar: rgba(255, 167, 38, 0.09);
  --text-primary: #eef4ff;
  --title-color: #f3f7ff;
  --pill-bg: rgba(255, 255, 255, 0.06);
  --pill-border: rgba(255, 255, 255, 0.11);
  --pill-text: #dce8ff;
  --export-bg: rgba(16, 185, 129, 0.14);
  --export-border: rgba(52, 211, 153, 0.35);
  --export-text: #6ee7b7;
  --idle-src-bg: linear-gradient(160deg, rgba(56, 68, 86, 0.48), rgba(34, 42, 56, 0.66));
  --idle-src-border: rgba(148, 163, 184, 0.26);
  --idle-src-text: rgba(226, 232, 240, 0.85);
  --idle-src-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.07);
  --neutral-tile-bg: linear-gradient(145deg, rgba(41, 49, 64, 0.88), rgba(26, 32, 43, 0.94));
  --neutral-tile-border: rgba(148, 163, 184, 0.42);
  --neutral-tile-shadow: 0 6px 16px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.07);
  --neutral-tile-name: rgba(241, 245, 249, 0.94);
  --neutral-tile-num: #ffffff;
  --neutral-tile-unit: rgba(226, 232, 240, 0.82);
  --neutral-tile-shadow-text: 0 1px 3px rgba(0, 0, 0, 0.8);
  --chevron-color: rgba(203, 213, 225, 0.85);
  --room-tile-bg: #162030;
  --room-tile-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
  --less-bg: rgba(255, 255, 255, 0.05);
  --less-bg-hover: rgba(255, 255, 255, 0.12);
  --less-border: rgba(148, 163, 184, 0.24);
  --less-text: rgba(203, 213, 225, 0.88);
  --less-text-hover: #ffffff;
  --seg-bg: rgba(255, 255, 255, 0.06);
  --seg-border: rgba(255, 255, 255, 0.12);
  --seg-text: rgba(203, 213, 225, 0.82);
  --seg-active-bg: rgba(56, 189, 248, 0.22);
  --seg-active-border: rgba(56, 189, 248, 0.55);
  --seg-active-text: #f0f9ff;
  --focus-ring: light-dark(#0284c7, #7dd3fc);
  color: var(--text-primary);
  -webkit-font-smoothing: antialiased;
}
:host([data-theme="dark"]) {
  color-scheme: dark;
}
:host([data-theme="light"]) {
  color-scheme: light;
  --card-bg: linear-gradient(155deg, #ffffff 0%, #f5f8fc 58%, #edf2f9 100%);
  --card-border: rgba(15, 23, 42, 0.10);
  --card-shadow: 0 8px 26px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  --glow-grid: rgba(59, 158, 255, 0.08);
  --glow-solar: rgba(255, 167, 38, 0.07);
  --text-primary: #0f172a;
  --title-color: #0f172a;
  --pill-bg: rgba(15, 23, 42, 0.05);
  --pill-border: rgba(15, 23, 42, 0.12);
  --pill-text: #1e293b;
  --export-bg: rgba(16, 185, 129, 0.12);
  --export-border: rgba(5, 150, 105, 0.28);
  --export-text: #047857;
  --idle-src-bg: linear-gradient(160deg, #f1f5f9, #e2e8f0);
  --idle-src-border: rgba(100, 116, 139, 0.30);
  --idle-src-text: #475569;
  --idle-src-shadow: 0 2px 8px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.8);
  --neutral-tile-bg: linear-gradient(145deg, #f8fafc, #e9eff7);
  --neutral-tile-border: rgba(100, 116, 139, 0.32);
  --neutral-tile-shadow: 0 4px 12px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.85);
  --neutral-tile-name: #334155;
  --neutral-tile-num: #0f172a;
  --neutral-tile-unit: #475569;
  --neutral-tile-shadow-text: none;
  --chevron-color: #475569;
  --room-tile-bg: #1e293b;
  --room-tile-shadow: 0 4px 14px rgba(15, 23, 42, 0.14);
  --less-bg: rgba(15, 23, 42, 0.05);
  --less-bg-hover: rgba(15, 23, 42, 0.10);
  --less-border: rgba(15, 23, 42, 0.16);
  --less-text: #334155;
  --less-text-hover: #0f172a;
  --seg-bg: rgba(15, 23, 42, 0.05);
  --seg-border: rgba(15, 23, 42, 0.12);
  --seg-text: #475569;
  --seg-active-bg: #ffffff;
  --seg-active-border: rgba(2, 132, 199, 0.35);
  --seg-active-text: #0369a1;
  color: var(--text-primary);
}
:host([hidden]),
[hidden],
.view-switch[hidden],
.show-more-tile[hidden],
.room-tile[hidden],
.pill[hidden],
.source-sub[hidden],
.show-less-wrap[hidden] {
  display: none !important;
}
*, *::before, *::after {
  box-sizing: border-box;
}

.card {
  position: relative;
  border-radius: 20px;
  padding: 18px 18px 16px;
  color: var(--text-primary);
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  box-shadow: var(--card-shadow);
  backdrop-filter: blur(14px);
  transition: background 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease, color 0.25s ease;
}

.card::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background:
    radial-gradient(circle at 12% 10%, var(--glow-grid), transparent 42%),
    radial-gradient(circle at 86% 14%, var(--glow-solar), transparent 44%);
}

.header {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.live-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #38bdf8;
  box-shadow: 0 0 10px rgba(56, 189, 248, 0.85);
  flex-shrink: 0;
}

.title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: var(--title-color);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.header-pills {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  background: var(--pill-bg);
  border: 1px solid var(--pill-border);
  color: var(--pill-text);
}

.pill-export {
  background: var(--export-bg);
  border-color: var(--export-border);
  color: var(--export-text);
}

.view-switch {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 999px;
  background: var(--seg-bg);
  border: 1px solid var(--seg-border);
  gap: 2px;
}

.view-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--seg-text);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 999px;
  cursor: pointer;
  line-height: 1.25;
  transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}

.view-btn:hover:not(.is-active) {
  color: var(--pill-text);
}

.view-btn.is-active {
  background: var(--seg-active-bg);
  border-color: var(--seg-active-border);
  color: var(--seg-active-text);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
}

.view-btn:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.zero-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 500;
  cursor: pointer;
  user-select: none;
  background: var(--pill-bg);
  border: 1px solid var(--pill-border);
  color: var(--pill-text);
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.zero-toggle:hover {
  border-color: var(--focus-ring);
}

.zero-checkbox {
  margin: 0;
  width: 13px;
  height: 13px;
  accent-color: #38bdf8;
  cursor: pointer;
}

.zero-checkbox:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.flow-stage {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: clamp(110px, 20%, 220px) 1fr clamp(170px, 34%, 340px);
  align-items: stretch;
}

.sources-col {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  transition: height 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}

.source-block {
  position: relative;
  appearance: none;
  font: inherit;
  color: #ffffff;
  text-align: left;
  width: 100%;
  min-height: 92px;
  padding: 12px 12px 11px;
  border-radius: 16px;
  border: 1.5px solid rgba(255, 255, 255, 0.22);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  transition:
    flex 0.55s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.35s ease,
    filter 0.35s ease,
    transform 0.2s ease,
    box-shadow 0.35s ease;
}

.source-block:hover {
  transform: translateY(-1px);
}

.source-block:focus-visible,
.room-tile:focus-visible,
.show-more-tile:focus-visible,
.show-less-btn:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.source-grid {
  background: linear-gradient(180deg, #217ef5 0%, #1757c2 55%, #113e96 100%);
  border-color: #4ca6ff;
  box-shadow:
    0 8px 26px rgba(33, 126, 245, 0.32),
    inset 0 1px 0 rgba(255, 255, 255, 0.26);
}

.source-solar {
  background: linear-gradient(180deg, #ffa726 0%, #f57c00 60%, #d85a00 100%);
  border-color: #ffb74d;
  box-shadow:
    0 8px 24px rgba(245, 124, 0, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.26);
}

.source-block.is-zero {
  background: var(--idle-src-bg);
  border-color: var(--idle-src-border);
  box-shadow: var(--idle-src-shadow);
  color: var(--idle-src-text);
}

.source-head {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.source-name {
  font-size: 0.8rem;
  font-weight: 500;
  opacity: 0.92;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.source-val-row {
  display: flex;
  align-items: baseline;
  gap: 3px;
  font-variant-numeric: tabular-nums;
}

.source-num {
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.source-unit {
  font-size: 0.72rem;
  font-weight: 600;
  opacity: 0.78;
}

.source-foot {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 6px;
  margin-top: 8px;
}

.source-foot-left {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 1px;
}

.source-subtitle {
  font-size: 0.72rem;
  font-weight: 500;
  opacity: 0.72;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.source-sub {
  font-size: 0.68rem;
  color: #a7f3d0;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.source-icon {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  opacity: 0.95;
}

.sankey-col {
  position: relative;
  min-width: 44px;
  overflow: visible;
  pointer-events: none;
}

.sankey-svg,
.particles-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
  pointer-events: none;
}

.rooms-col {
  position: relative;
  min-width: 0;
}

.rooms-track {
  position: relative;
  width: 100%;
  transition: height 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}

.room-tile,
.show-more-tile {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: ${TILE_HEIGHT}px;
  border-radius: 14px;
  padding: 6px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: #f8fbff;
  font: inherit;
  text-align: left;
  overflow: hidden;
  border: 1.5px solid color-mix(in srgb, var(--accent, #38bdf8) 82%, rgba(255, 255, 255, 0.15));
  background-color: var(--room-tile-bg);
  box-shadow:
    var(--room-tile-shadow),
    0 0 12px color-mix(in srgb, var(--accent, #38bdf8) 26%, transparent),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
  transition:
    transform 0.55s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.35s ease,
    border-color 0.3s ease,
    box-shadow 0.3s ease;
  will-change: transform;
}

button.room-tile,
button.show-more-tile {
  appearance: none;
  cursor: pointer;
}

button.room-tile:hover,
button.show-more-tile:hover {
  border-color: color-mix(in srgb, var(--accent, #38bdf8) 95%, #ffffff 15%);
  box-shadow:
    var(--room-tile-shadow),
    0 0 16px color-mix(in srgb, var(--accent, #38bdf8) 38%, transparent);
}

.room-tile.is-unknown {
  background: var(--neutral-tile-bg);
  border-color: var(--neutral-tile-border);
  box-shadow: var(--neutral-tile-shadow);
}

.room-tile.is-unknown .tile-name,
.show-more-tile .tile-name {
  color: var(--neutral-tile-name);
  text-shadow: var(--neutral-tile-shadow-text);
}

.room-tile.is-unknown .tile-num,
.show-more-tile .tile-num {
  color: var(--neutral-tile-num);
  text-shadow: var(--neutral-tile-shadow-text);
}

.room-tile.is-unknown .tile-unit,
.show-more-tile .tile-unit {
  color: var(--neutral-tile-unit);
  text-shadow: var(--neutral-tile-shadow-text);
}

.room-tile.is-idle:not(.is-unknown):not(.is-hidden) {
  opacity: 0.78;
}

.room-tile.is-hidden {
  opacity: 0 !important;
  visibility: hidden;
  pointer-events: none;
}

.tile-bg {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  transform: scale(1.04);
  z-index: 0;
}

.tile-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(10, 14, 22, 0.84) 0%,
    rgba(10, 14, 22, 0.52) 55%,
    rgba(10, 14, 22, 0.24) 100%
  );
  z-index: 1;
}

.tile-content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  gap: 2px;
  flex: 1;
}

.tile-name {
  font-size: 0.78rem;
  font-weight: 500;
  color: rgba(241, 245, 249, 0.94);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tile-val-row {
  display: flex;
  align-items: baseline;
  gap: 3px;
  font-variant-numeric: tabular-nums;
}

.tile-num {
  font-size: 1rem;
  font-weight: 700;
  color: #ffffff;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);
  line-height: 1.1;
}

.tile-unit {
  font-size: 0.7rem;
  font-weight: 600;
  color: rgba(226, 232, 240, 0.82);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
}

.tile-sub {
  font-size: 0.68rem;
  font-weight: 500;
  color: rgba(203, 213, 225, 0.78);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-left: 3px;
}

.tile-icon-badge {
  position: relative;
  z-index: 2;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: rgba(10, 14, 22, 0.56);
  border: 1px solid color-mix(in srgb, var(--accent, #38bdf8) 55%, rgba(255, 255, 255, 0.2));
  color: #f8fbff;
  --mdc-icon-size: 17px;
  backdrop-filter: blur(4px);
}

.tile-icon-badge ha-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
}

.show-more-tile {
  --accent: #64748b;
  background: var(--neutral-tile-bg);
  border-color: var(--neutral-tile-border);
  box-shadow: var(--neutral-tile-shadow);
}

.show-more-chevron {
  position: relative;
  z-index: 2;
  width: 16px;
  height: 16px;
  color: var(--chevron-color);
  align-self: flex-start;
  margin-top: 2px;
  flex-shrink: 0;
}

.show-less-wrap {
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.show-less-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: inherit;
  font-size: 0.78rem;
  font-weight: 500;
  color: var(--less-text);
  background: var(--less-bg);
  border: 1px solid var(--less-border);
  border-radius: 999px;
  padding: 5px 12px;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.show-less-btn:hover {
  background: var(--less-bg-hover);
  color: var(--less-text-hover);
}

@media (max-width: 520px) {
  .card {
    padding: 14px 12px;
  }
  .flow-stage {
    grid-template-columns: minmax(92px, 28%) 1fr minmax(132px, 38%);
  }
  .source-block {
    padding: 10px 9px;
    min-height: 82px;
  }
  .source-num {
    font-size: 1rem;
  }
  .tile-name {
    font-size: 0.74rem;
  }
  .tile-num {
    font-size: 0.92rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sources-col,
  .source-block,
  .rooms-track,
  .room-tile,
  .show-more-tile {
    transition: none;
  }
}
`;

let sharedSheet = null;
if (typeof CSSStyleSheet !== 'undefined' && 'replaceSync' in CSSStyleSheet.prototype) {
  sharedSheet = new CSSStyleSheet();
  sharedSheet.replaceSync(CARD_CSS);
}

const CARD_TEMPLATE = document.createElement('template');
CARD_TEMPLATE.innerHTML = `
  <div class="card">
    <div class="header">
      <div class="title-wrap">
        <span class="live-dot" aria-hidden="true"></span>
        <h3 class="title"></h3>
      </div>
      <div class="header-pills">
        <div class="view-switch" role="group" aria-label="Mode d'affichage" hidden>
          <button type="button" class="view-btn" data-view="rooms" aria-pressed="true">Pièces</button>
          <button type="button" class="view-btn" data-view="devices" aria-pressed="false">Appareils</button>
        </div>
        <label class="zero-toggle" title="Afficher les éléments à 0 W">
          <input type="checkbox" class="zero-checkbox" checked />
          <span>Afficher 0 W</span>
        </label>
        <span class="pill pill-export" hidden></span>
        <span class="pill pill-total">0 W</span>
      </div>
    </div>

    <div class="flow-stage">
      <div class="sources-col">
        <button type="button" class="source-block source-grid">
          <div class="source-head">
            <span class="source-name">Réseau</span>
            <div class="source-val-row">
              <span class="source-num">0</span>
              <span class="source-unit">W</span>
            </div>
          </div>
          <div class="source-foot">
            <div class="source-foot-left">
              <span class="source-subtitle"></span>
              <span class="source-sub" hidden></span>
            </div>
            <svg class="source-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 2v20M7 6h10l-3 4H10L7 6Zm-2 7h14l-4 5H9l-4-5Z"/>
            </svg>
          </div>
        </button>

        <button type="button" class="source-block source-solar is-zero">
          <div class="source-head">
            <span class="source-name">Solaire</span>
            <div class="source-val-row">
              <span class="source-num">0</span>
              <span class="source-unit">W</span>
            </div>
          </div>
          <div class="source-foot">
            <div class="source-foot-left">
              <span class="source-subtitle"></span>
            </div>
            <svg class="source-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="11" rx="1.5"/>
              <path d="M3 10.5h18M9 5v11M15 5v11M12 16v4M8 20h8"/>
            </svg>
          </div>
        </button>
      </div>

      <div class="sankey-col" aria-hidden="true">
        <svg class="sankey-svg"></svg>
        <canvas class="particles-canvas"></canvas>
      </div>

      <div class="rooms-col">
        <div class="rooms-track"></div>
      </div>
    </div>

    <div class="show-less-wrap" hidden>
      <button type="button" class="show-less-btn">
        <span>Afficher moins</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m18 15-6-6-6 6"/>
        </svg>
      </button>
    </div>
  </div>
`;

function formatPowerParts(watts) {
  const abs = Math.abs(watts);
  if (abs >= 1000) {
    return { num: (watts / 1000).toFixed(2), unit: 'kW' };
  }
  const rounded = Math.round(watts * 10) / 10;
  const num = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return { num, unit: 'W' };
}

function formatPower(watts) {
  const { num, unit } = formatPowerParts(watts);
  return `${num} ${unit}`;
}

function cubicPoint(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function cubicTangent(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const dx =
    3 * u * u * (p1.x - p0.x) +
    6 * u * t * (p2.x - p1.x) +
    3 * t * t * (p3.x - p2.x);
  const dy =
    3 * u * u * (p1.y - p0.y) +
    6 * u * t * (p2.y - p1.y) +
    3 * t * t * (p3.y - p2.y);
  return { dx, dy };
}

class ShellyLikePowerFlowCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    if (sharedSheet && 'adoptedStyleSheets' in this.shadowRoot) {
      this.shadowRoot.adoptedStyleSheets = [sharedSheet];
    } else {
      const styleEl = document.createElement('style');
      styleEl.textContent = CARD_CSS;
      this.shadowRoot.appendChild(styleEl);
    }
    this.shadowRoot.appendChild(CARD_TEMPLATE.content.cloneNode(true));

    this._config = {};
    this._hass = null;
    this._expanded = false;
    this._tileNodes = new Map();
    this._showMoreNode = null;
    this._curves = [];
    this._particles = [];
    this._rafId = null;
    this._lastFrame = 0;
    this._animUntil = 0;
    this._settledNeedsDraw = false;
    this._resizeObserver = null;
    this._lastRenderSignature = '';
    this._resolvedMetaSig = '';
    this._showZero = true;
    this._rawRooms = [];
    this._rawDevices = [];
    this._roomItems = [];
    this._deviceItems = [];
    this._hasBothViews = false;
    this._viewMode = 'rooms';
    this._isDark = true;
    this._mediaDark =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    this._onMediaChange = () => this._syncTheme();
    this._reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this._els = {
      title: this.shadowRoot.querySelector('.title'),
      viewSwitch: this.shadowRoot.querySelector('.view-switch'),
      roomsViewBtn: this.shadowRoot.querySelector('.view-btn[data-view="rooms"]'),
      devicesViewBtn: this.shadowRoot.querySelector('.view-btn[data-view="devices"]'),
      zeroCheckbox: this.shadowRoot.querySelector('.zero-checkbox'),
      exportPill: this.shadowRoot.querySelector('.pill-export'),
      totalPill: this.shadowRoot.querySelector('.pill-total'),
      sourcesCol: this.shadowRoot.querySelector('.sources-col'),
      gridBtn: this.shadowRoot.querySelector('.source-grid'),
      gridName: this.shadowRoot.querySelector('.source-grid .source-name'),
      gridNum: this.shadowRoot.querySelector('.source-grid .source-num'),
      gridUnit: this.shadowRoot.querySelector('.source-grid .source-unit'),
      gridSubtitle: this.shadowRoot.querySelector('.source-grid .source-subtitle'),
      gridSub: this.shadowRoot.querySelector('.source-grid .source-sub'),
      solarBtn: this.shadowRoot.querySelector('.source-solar'),
      solarName: this.shadowRoot.querySelector('.source-solar .source-name'),
      solarNum: this.shadowRoot.querySelector('.source-solar .source-num'),
      solarUnit: this.shadowRoot.querySelector('.source-solar .source-unit'),
      solarSubtitle: this.shadowRoot.querySelector('.source-solar .source-subtitle'),
      sankeyCol: this.shadowRoot.querySelector('.sankey-col'),
      svg: this.shadowRoot.querySelector('.sankey-svg'),
      canvas: this.shadowRoot.querySelector('.particles-canvas'),
      roomsTrack: this.shadowRoot.querySelector('.rooms-track'),
      showLessWrap: this.shadowRoot.querySelector('.show-less-wrap'),
      showLessBtn: this.shadowRoot.querySelector('.show-less-btn'),
    };

    this._els.gridBtn.addEventListener('click', () => {
      if (this._config.grid_entity) {
        this._openMoreInfo(this._config.grid_entity);
      }
    });
    this._els.solarBtn.addEventListener('click', () => {
      const solarIds = this._getSolarEntities();
      if (solarIds.length > 0) {
        this._openMoreInfo(solarIds[0]);
      }
    });
    this._els.showLessBtn.addEventListener('click', () => {
      this._expanded = false;
      this._triggerAnim();
      this._updateView(true);
    });
    this._els.zeroCheckbox.addEventListener('change', () => {
      this._showZero = this._els.zeroCheckbox.checked;
      try {
        localStorage.setItem(this._storageKey(), this._showZero ? '1' : '0');
      } catch {
        // Ignore storage errors in restricted contexts
      }
      this._triggerAnim();
      this._updateView(true);
    });
    this._els.roomsViewBtn.addEventListener('click', () => {
      this._setViewMode('rooms');
    });
    this._els.devicesViewBtn.addEventListener('click', () => {
      this._setViewMode('devices');
    });
  }

  static getConfigElement() {
    return document.createElement('shelly-like-power-flow-card-editor');
  }

  static getStubConfig() {
    return {
      rooms_title: 'Puissance par pièce',
      devices_title: 'Puissance par appareil',
      grid_entity: 'sensor.grid_power',
      solar_entities: [],
      collapsed_count: 5,
      devices: [],
    };
  }

  getCardSize() {
    return this._expanded ? 11 : 7;
  }

  getGridOptions() {
    return {
      columns: 'full',
      min_columns: 6,
      rows: 'auto',
    };
  }

  setConfig(config) {
    if (!config || !config.grid_entity) {
      throw new Error('shelly-like-power-flow-card: grid_entity is required.');
    }
    const rawRooms = Array.isArray(config.rooms)
      ? config.rooms
      : !Array.isArray(config.devices) && Array.isArray(config.items)
        ? config.items
        : [];
    const rawDevices = Array.isArray(config.devices) ? config.devices : [];

    this._rawRooms = rawRooms;
    this._rawDevices = rawDevices;

    this._config = {
      theme: 'auto',
      grid_name: 'Réseau',
      grid_subtitle: 'Compteur réseau',
      solar_name: 'Solaire',
      solar_subtitle: 'Prises PV',
      invert_solar: false,
      collapsed_count: 5,
      show_unknown: true,
      unknown_name: 'Inconnu',
      unknown_color: '#64748b',
      default_view: 'rooms',
      rooms_label: 'Pièces',
      devices_label: 'Appareils',
      ...config,
      title: config.title || '',
      rooms_title: config.rooms_title || '',
      devices_title: config.devices_title || '',
    };

    this._resolvedMetaSig = '';
    this._resolveCollections();

    let viewMode = this._roomItems.length > 0 ? 'rooms' : 'devices';
    if (this._hasBothViews) {
      viewMode = config.default_view === 'devices' ? 'devices' : 'rooms';
      try {
        const savedView = localStorage.getItem(this._viewStorageKey());
        if (savedView === 'rooms' || savedView === 'devices') {
          viewMode = savedView;
        }
      } catch {
        // Ignore storage errors
      }
    }
    this._viewMode = viewMode;

    this._els.gridName.textContent = this._config.grid_name;
    this._els.gridSubtitle.textContent = this._config.grid_subtitle || '';
    this._els.solarName.textContent = this._config.solar_name;
    this._els.solarSubtitle.textContent = this._config.solar_subtitle || '';

    let showZero = config.show_zero !== false;
    try {
      const saved = localStorage.getItem(this._storageKey());
      if (saved === '0' || saved === '1') {
        showZero = saved === '1';
      }
    } catch {
      // Ignore storage errors
    }
    this._showZero = showZero;
    this._els.zeroCheckbox.checked = showZero;

    this._syncViewSwitchUI();
    this._rebuildTilePool();
    this._lastRenderSignature = '';
    this._syncTheme();
    this._triggerAnim();
    this._updateView(true);
  }

  set hass(hass) {
    this._hass = hass;
    if (this._resolveCollections()) {
      this._syncViewSwitchUI();
      this._rebuildTilePool();
      this._lastRenderSignature = '';
    }
    this._syncTheme();
    this._updateView(false);
  }

  connectedCallback() {
    if (!this._resizeObserver && typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => {
        this._syncCanvasResolution();
        this._redrawSankey();
      });
      this._resizeObserver.observe(this._els.sankeyCol);
      this._resizeObserver.observe(this._els.roomsTrack);
    }
    if (this._mediaDark && this._mediaDark.addEventListener) {
      this._mediaDark.addEventListener('change', this._onMediaChange);
    }
    this._syncTheme();
    this._syncCanvasResolution();
    this._startLoop();
    this._updateView(true);
  }

  disconnectedCallback() {
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this._mediaDark && this._mediaDark.removeEventListener) {
      this._mediaDark.removeEventListener('change', this._onMediaChange);
    }
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _resolveCollections() {
    const areas = (this._hass && this._hass.areas) || {};
    const states = (this._hass && this._hass.states) || {};

    const resolvedDevices = this._rawDevices.map((d, idx) => {
      const entityList = Array.isArray(d.entities)
        ? d.entities.filter(Boolean)
        : d.entity
          ? [d.entity]
          : [];
      const entityId = d.entity || entityList[0] || '';
      const areaId = resolveEntityAreaId(this._hass, entityId, d.area || '');
      const areaObj = areaId && areas[areaId] ? areas[areaId] : null;
      const areaName = formatAreaName(areaObj);
      const stateObj = entityId && states[entityId] ? states[entityId] : null;
      const attrs = (stateObj && stateObj.attributes) || {};

      return {
        ...d,
        id:
          d.id ||
          (entityId ? slugifyId(entityId.replace(/^sensor\./, '')) : `device_${idx}`),
        name:
          d.name ||
          cleanPowerSensorName(attrs.friendly_name) ||
          entityId ||
          `Appareil ${idx + 1}`,
        subtitle: d.subtitle || areaName || '',
        icon: d.icon || attrs.icon || 'mdi:flash',
        color: d.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
        image: d.image || (areaObj && areaObj.picture) || '',
        area: areaId,
        entity: d.entity || '',
        entities: entityList,
        subtract_entities: Array.isArray(d.subtract_entities)
          ? d.subtract_entities.filter(Boolean)
          : undefined,
      };
    });

    let resolvedRooms = [];
    if (this._rawRooms.length > 0) {
      resolvedRooms = this._rawRooms.map((r, idx) => {
        const areaId = r.area || '';
        const areaObj = areaId && areas[areaId] ? areas[areaId] : null;
        return {
          ...r,
          id: r.id || `room_${idx}`,
          name: r.name || formatAreaName(areaObj) || `Pièce ${idx + 1}`,
          color: r.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
          image: r.image || (areaObj && areaObj.picture) || '',
        };
      });
    } else if (resolvedDevices.length > 0) {
      const groups = new Map();
      resolvedDevices.forEach((dev) => {
        const groupKey =
          dev.area ||
          (dev.subtitle ? `sub:${dev.subtitle.toLowerCase()}` : '__other__');
        if (!groups.has(groupKey)) {
          groups.set(groupKey, []);
        }
        groups.get(groupKey).push(dev);
      });

      let groupIdx = 0;
      for (const [groupKey, list] of groups.entries()) {
        const firstDev = list[0];
        const areaId = firstDev.area || '';
        const areaObj = areaId && areas[areaId] ? areas[areaId] : null;
        const entitySet = new Set();
        const subSet = new Set();

        for (const dev of list) {
          for (const eid of dev.entities) {
            if (eid) entitySet.add(eid);
          }
          if (Array.isArray(dev.subtract_entities)) {
            for (const seid of dev.subtract_entities) {
              if (seid) subSet.add(seid);
            }
          }
        }

        const roomEntry = {
          id: groupKey,
          name: formatAreaName(areaObj) || firstDev.subtitle || 'Autres',
          image: (areaObj && areaObj.picture) || firstDev.image || '',
          color: firstDev.color || DEFAULT_COLORS[groupIdx % DEFAULT_COLORS.length],
          entities: Array.from(entitySet),
        };
        if (subSet.size > 0) {
          roomEntry.subtract_entities = Array.from(subSet);
        }
        resolvedRooms.push(roomEntry);
        groupIdx += 1;
      }
    }

    this._deviceItems = resolvedDevices;
    this._roomItems = resolvedRooms;
    this._hasBothViews = resolvedRooms.length > 0 && resolvedDevices.length > 0;

    if (!this._hasBothViews) {
      this._viewMode = resolvedRooms.length > 0 ? 'rooms' : 'devices';
    }

    const sig = [
      resolvedRooms
        .map(
          (r) =>
            `${r.id}|${r.name}|${r.image || ''}|${r.color}|${(r.entities || (r.entity ? [r.entity] : [])).join(',')}`
        )
        .join(';'),
      resolvedDevices
        .map(
          (d) =>
            `${d.id}|${d.name}|${d.image || ''}|${d.color}|${d.subtitle || ''}|${d.icon || ''}|${d.entities.join(',')}`
        )
        .join(';'),
      String(this._config.show_unknown !== false),
      String(this._config.unknown_name || ''),
      String(this._config.unknown_color || ''),
    ].join('||');

    if (sig === this._resolvedMetaSig) {
      return false;
    }
    this._resolvedMetaSig = sig;
    return true;
  }

  _storageBaseKey() {
    const label =
      (this._config && (this._config.title || this._config.rooms_title || this._config.devices_title)) ||
      'card';
    return `${label}:${this._roomItems.length}:${this._deviceItems.length}`;
  }

  _storageKey() {
    return `shelly_power_flow_show_zero:${this._storageBaseKey()}`;
  }

  _viewStorageKey() {
    return `shelly_power_flow_view_mode:${this._storageBaseKey()}`;
  }

  _activeItems() {
    return this._viewMode === 'devices' ? this._deviceItems : this._roomItems;
  }

  _syncViewSwitchUI() {
    if (!this._els.viewSwitch) return;
    this._els.viewSwitch.hidden = !this._hasBothViews;
    this._els.roomsViewBtn.textContent = this._config.rooms_label || 'Pièces';
    this._els.devicesViewBtn.textContent = this._config.devices_label || 'Appareils';

    const isDevices = this._viewMode === 'devices';
    this._els.roomsViewBtn.classList.toggle('is-active', !isDevices);
    this._els.roomsViewBtn.setAttribute('aria-pressed', String(!isDevices));
    this._els.devicesViewBtn.classList.toggle('is-active', isDevices);
    this._els.devicesViewBtn.setAttribute('aria-pressed', String(isDevices));

    const activeTitle = isDevices
      ? this._config.devices_title || this._config.title || 'Puissance par appareil'
      : this._config.rooms_title || this._config.title || 'Puissance par pièce';
    this._els.title.textContent = activeTitle;
  }

  _setViewMode(mode) {
    if (!this._hasBothViews) return;
    if (mode !== 'rooms' && mode !== 'devices') return;
    if (mode === this._viewMode) return;
    this._viewMode = mode;
    try {
      localStorage.setItem(this._viewStorageKey(), mode);
    } catch {
      // Ignore storage errors
    }
    this._syncViewSwitchUI();
    this._particles = [];
    this._rebuildTilePool();
    this._lastRenderSignature = '';
    this._triggerAnim();
    this._updateView(true);
  }

  _syncTheme() {
    const pref = this._config && this._config.theme ? String(this._config.theme).toLowerCase() : 'auto';
    let mode;
    if (pref === 'dark' || pref === 'light') {
      mode = pref;
    } else if (this._hass && this._hass.themes && typeof this._hass.themes.darkMode === 'boolean') {
      mode = this._hass.themes.darkMode ? 'dark' : 'light';
    } else {
      mode = this._mediaDark && !this._mediaDark.matches ? 'light' : 'dark';
    }

    const nextDark = mode === 'dark';
    const changed = this.dataset.theme !== mode || this._isDark !== nextDark;
    this.dataset.theme = mode;
    this._isDark = nextDark;
    if (changed && this._latestFlowData) {
      this._redrawSankey();
    }
  }

  _triggerAnim() {
    this._animUntil = performance.now() + 650;
    this._settledNeedsDraw = true;
  }

  _getSolarEntities() {
    if (Array.isArray(this._config.solar_entities)) {
      return this._config.solar_entities.filter(Boolean);
    }
    if (this._config.solar_entity) {
      return [this._config.solar_entity];
    }
    return [];
  }

  _readWatts(entityId, { allowNegative = false, invert = false } = {}) {
    if (!this._hass || !entityId) return 0;
    const stateObj = this._hass.states[entityId];
    if (!stateObj) return 0;
    let val = parseFloat(stateObj.state);
    if (!Number.isFinite(val)) return 0;
    const unit = (stateObj.attributes && stateObj.attributes.unit_of_measurement) || 'W';
    if (unit === 'kW') val *= 1000;
    if (invert) val = -val;
    return allowNegative ? val : Math.max(0, val);
  }

  _openMoreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(
      new CustomEvent('hass-more-info', {
        bubbles: true,
        composed: true,
        detail: { entityId },
      })
    );
  }

  _rebuildTilePool() {
    this._els.roomsTrack.replaceChildren();
    this._tileNodes.clear();
    this._showMoreNode = null;

    const specs = this._activeItems().map((room, idx) => ({
      id: room.id || `room_${idx}`,
      name: room.name || `Pièce ${idx + 1}`,
      subtitle: room.subtitle || '',
      icon: room.icon || '',
      color: room.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
      image: room.image || '',
      isUnknown: false,
    }));

    if (this._config.show_unknown !== false) {
      specs.push({
        id: '__unknown__',
        name: this._config.unknown_name || 'Inconnu',
        subtitle: '',
        icon: '',
        color: this._config.unknown_color || '#64748b',
        image: '',
        isUnknown: true,
      });
    }

    for (const spec of specs) {
      const node = document.createElement(spec.isUnknown ? 'div' : 'button');
      if (!spec.isUnknown) {
        node.type = 'button';
      }
      node.className = spec.isUnknown ? 'room-tile is-unknown' : 'room-tile';
      node.style.setProperty('--accent', spec.color);

      if (spec.image) {
        const bg = document.createElement('span');
        bg.className = 'tile-bg';
        bg.style.backgroundImage = `url("${spec.image}")`;
        node.appendChild(bg);
      }

      if (!spec.isUnknown) {
        const scrim = document.createElement('span');
        scrim.className = 'tile-scrim';
        node.appendChild(scrim);
      }

      const content = document.createElement('span');
      content.className = 'tile-content';

      const nameEl = document.createElement('span');
      nameEl.className = 'tile-name';
      nameEl.textContent = spec.name;

      const valRow = document.createElement('span');
      valRow.className = 'tile-val-row';
      const numEl = document.createElement('span');
      numEl.className = 'tile-num';
      numEl.textContent = '0';
      const unitEl = document.createElement('span');
      unitEl.className = 'tile-unit';
      unitEl.textContent = 'W';
      valRow.append(numEl, unitEl);

      if (spec.subtitle) {
        const subEl = document.createElement('span');
        subEl.className = 'tile-sub';
        subEl.textContent = `· ${spec.subtitle}`;
        valRow.appendChild(subEl);
      }

      content.append(nameEl, valRow);
      node.appendChild(content);

      if (spec.icon) {
        const badge = document.createElement('span');
        badge.className = 'tile-icon-badge';
        badge.setAttribute('aria-hidden', 'true');
        const haIcon = document.createElement('ha-icon');
        haIcon.setAttribute('icon', spec.icon);
        badge.appendChild(haIcon);
        node.appendChild(badge);
      }

      if (!spec.isUnknown) {
        node.addEventListener('click', () => {
          const target = node.dataset.entityId;
          if (target) this._openMoreInfo(target);
        });
      }

      this._tileNodes.set(spec.id, { node, nameEl, numEl, unitEl, spec });
      this._els.roomsTrack.appendChild(node);
    }

    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'show-more-tile';
    moreBtn.hidden = true;

    const content = document.createElement('span');
    content.className = 'tile-content';
    const nameEl = document.createElement('span');
    nameEl.className = 'tile-name';
    const valRow = document.createElement('span');
    valRow.className = 'tile-val-row';
    const numEl = document.createElement('span');
    numEl.className = 'tile-num';
    const unitEl = document.createElement('span');
    unitEl.className = 'tile-unit';
    valRow.append(numEl, unitEl);
    content.append(nameEl, valRow);

    const svgNS = 'http://www.w3.org/2000/svg';
    const chev = document.createElementNS(svgNS, 'svg');
    chev.setAttribute('class', 'show-more-chevron');
    chev.setAttribute('viewBox', '0 0 24 24');
    chev.setAttribute('fill', 'none');
    chev.setAttribute('stroke', 'currentColor');
    chev.setAttribute('stroke-width', '2.2');
    chev.setAttribute('stroke-linecap', 'round');
    chev.setAttribute('stroke-linejoin', 'round');
    chev.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', 'm6 9 6 6 6-6');
    chev.appendChild(path);

    moreBtn.append(content, chev);

    moreBtn.addEventListener('click', () => {
      this._expanded = true;
      this._triggerAnim();
      this._updateView(true);
    });

    this._showMoreNode = { node: moreBtn, nameEl, numEl, unitEl };
    this._els.roomsTrack.appendChild(moreBtn);
  }

  _computeData() {
    const rawGrid = this._readWatts(this._config.grid_entity, { allowNegative: true });
    const gridImport = Math.max(0, rawGrid);
    const gridExport = rawGrid < -1 ? Math.abs(rawGrid) : 0;

    const solarIds = this._getSolarEntities();
    let solarPower = 0;
    for (const id of solarIds) {
      solarPower += this._readWatts(id, { invert: Boolean(this._config.invert_solar) });
    }

    const totalSource = gridImport + solarPower;

    let sumRooms = 0;
    const roomEntries = this._activeItems().map((room, idx) => {
      const entityList = Array.isArray(room.entities)
        ? room.entities
        : room.entity
          ? [room.entity]
          : [];
      let power = 0;
      let primaryEntity = entityList[0] || '';
      let maxEntityPower = -1;

      for (const eid of entityList) {
        const w = this._readWatts(eid);
        power += w;
        if (w > maxEntityPower) {
          maxEntityPower = w;
          primaryEntity = eid;
        }
      }

      if (Array.isArray(room.subtract_entities)) {
        for (const eid of room.subtract_entities) {
          power -= this._readWatts(eid);
        }
      }

      power = Math.max(0, power);
      sumRooms += power;

      return {
        id: room.id || `room_${idx}`,
        name: room.name || `Pièce ${idx + 1}`,
        color: room.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
        power,
        primaryEntity,
        order: idx,
        isUnknown: false,
      };
    });

    if (this._config.show_unknown !== false) {
      const unknownPower = Math.max(0, totalSource - sumRooms);
      roomEntries.push({
        id: '__unknown__',
        name: this._config.unknown_name || 'Inconnu',
        color: this._config.unknown_color || '#64748b',
        power: unknownPower,
        primaryEntity: '',
        order: roomEntries.length + 100,
        isUnknown: true,
      });
    }

    roomEntries.sort((a, b) => {
      const diff = b.power - a.power;
      if (Math.abs(diff) > 0.05) return diff;
      return a.order - b.order;
    });

    return {
      rawGrid,
      gridImport,
      gridExport,
      solarPower,
      totalSource,
      roomEntries,
    };
  }

  _updateView(forceAnimation) {
    if (!this._config.grid_entity) return;

    const data = this._computeData();
    const displayedEntries = this._showZero
      ? data.roomEntries
      : data.roomEntries.filter((entry) => entry.power > 0.5);
    const displayedIds = new Set(displayedEntries.map((entry) => entry.id));

    const collapsedCount = Math.max(1, Number(this._config.collapsed_count) || 5);
    const canCollapse = displayedEntries.length > collapsedCount;
    const isCollapsed = canCollapse && !this._expanded;

    // Header pills
    this._els.totalPill.textContent = formatPower(data.totalSource);
    if (data.gridExport > 0) {
      this._els.exportPill.hidden = false;
      this._els.exportPill.textContent = `↗ ${formatPower(data.gridExport)} injectés`;
    } else {
      this._els.exportPill.hidden = true;
    }

    // Left source blocks
    const gridParts = formatPowerParts(data.gridImport);
    this._els.gridNum.textContent = gridParts.num;
    this._els.gridUnit.textContent = gridParts.unit;
    const gridZero = data.gridImport <= 0.5;
    this._els.gridBtn.classList.toggle('is-zero', gridZero);
    if (data.gridExport > 0) {
      this._els.gridSub.hidden = false;
      this._els.gridSub.textContent = `Injection ${formatPower(data.gridExport)}`;
    } else {
      this._els.gridSub.hidden = true;
    }

    const solarParts = formatPowerParts(data.solarPower);
    this._els.solarNum.textContent = solarParts.num;
    this._els.solarUnit.textContent = solarParts.unit;
    const solarZero = data.solarPower <= 0.5;
    this._els.solarBtn.classList.toggle('is-zero', solarZero);

    // Proportional sizing (compact fixed height when one source is 0 W)
    if (gridZero && solarZero) {
      this._els.gridBtn.style.flex = '1 1 0';
      this._els.solarBtn.style.flex = '1 1 0';
    } else if (solarZero) {
      this._els.gridBtn.style.flex = '1 1 auto';
      this._els.solarBtn.style.flex = '0 0 92px';
    } else if (gridZero) {
      this._els.gridBtn.style.flex = '0 0 92px';
      this._els.solarBtn.style.flex = '1 1 auto';
    } else {
      const gridPct = Math.min(76, Math.max(24, (data.gridImport / data.totalSource) * 100));
      this._els.gridBtn.style.flex = `${gridPct.toFixed(2)} 1 0`;
      this._els.solarBtn.style.flex = `${(100 - gridPct).toFixed(2)} 1 0`;
    }

    // Right column tiles
    const visibleCount = isCollapsed ? collapsedCount + 1 : displayedEntries.length;
    const trackHeight = Math.max(200, visibleCount > 0 ? visibleCount * TILE_STRIDE - TILE_GAP : 200);
    this._els.roomsTrack.style.height = `${trackHeight}px`;
    this._els.sourcesCol.style.height = `${trackHeight}px`;

    const orderSignature =
      displayedEntries.map((r) => r.id).join('|') +
      `|${isCollapsed}|${this._showZero}|${this._viewMode}`;
    if (forceAnimation || orderSignature !== this._lastRenderSignature) {
      this._triggerAnim();
      this._lastRenderSignature = orderSignature;
    }

    // Hide any tiles filtered out when showZero is false
    const parkY = Math.max(0, visibleCount - 1) * TILE_STRIDE;
    for (const [id, ref] of this._tileNodes.entries()) {
      if (!displayedIds.has(id)) {
        ref.node.classList.add('is-hidden');
        ref.node.tabIndex = -1;
        ref.node.setAttribute('aria-hidden', 'true');
        ref.node.style.transform = `translateY(${parkY}px)`;
      }
    }

    let hiddenSum = 0;
    let hiddenCount = 0;
    const visibleFlowTargets = [];

    displayedEntries.forEach((entry, idx) => {
      const ref = this._tileNodes.get(entry.id);
      if (!ref) return;

      const parts = formatPowerParts(entry.power);
      ref.numEl.textContent = parts.num;
      ref.unitEl.textContent = parts.unit;
      ref.node.dataset.entityId = entry.primaryEntity || '';
      ref.node.classList.toggle('is-idle', entry.power <= 0.5);

      if (isCollapsed && idx >= collapsedCount) {
        hiddenSum += entry.power;
        hiddenCount += 1;
        ref.node.classList.add('is-hidden');
        ref.node.tabIndex = -1;
        ref.node.setAttribute('aria-hidden', 'true');
        ref.node.style.transform = `translateY(${collapsedCount * TILE_STRIDE}px)`;
      } else {
        ref.node.classList.remove('is-hidden');
        if (!entry.isUnknown) {
          ref.node.removeAttribute('tabindex');
        }
        ref.node.removeAttribute('aria-hidden');
        ref.node.style.transform = `translateY(${idx * TILE_STRIDE}px)`;
        visibleFlowTargets.push({
          id: entry.id,
          color: entry.color,
          power: entry.power,
          slotIndex: idx,
          node: ref.node,
        });
      }
    });

    if (this._showMoreNode) {
      if (isCollapsed && hiddenCount > 0) {
        this._showMoreNode.node.hidden = false;
        this._showMoreNode.node.style.transform = `translateY(${collapsedCount * TILE_STRIDE}px)`;
        this._showMoreNode.nameEl.textContent = `Afficher ${hiddenCount} de plus`;
        const moreParts = formatPowerParts(hiddenSum);
        this._showMoreNode.numEl.textContent = moreParts.num;
        this._showMoreNode.unitEl.textContent = moreParts.unit;
        visibleFlowTargets.push({
          id: '__more__',
          color: '#64748b',
          power: hiddenSum,
          slotIndex: collapsedCount,
          node: this._showMoreNode.node,
        });
      } else {
        this._showMoreNode.node.hidden = true;
      }
    }

    this._els.showLessWrap.hidden = !(canCollapse && this._expanded);

    this._latestFlowData = {
      gridImport: data.gridImport,
      solarPower: data.solarPower,
      totalSource: data.totalSource,
      targets: visibleFlowTargets,
    };

    this._redrawSankey();
  }

  _syncCanvasResolution() {
    const col = this._els.sankeyCol;
    const canvas = this._els.canvas;
    if (!col || !canvas) return;
    const rect = col.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    this._canvasMetrics = { width: rect.width, height: rect.height, dpr };
  }

  _redrawSankey() {
    const svg = this._els.svg;
    const col = this._els.sankeyCol;
    if (!svg || !col || !this._latestFlowData) return;

    const colRect = col.getBoundingClientRect();
    if (colRect.width < 4 || colRect.height < 10) return;

    svg.setAttribute('viewBox', `0 0 ${colRect.width} ${colRect.height}`);

    const { gridImport, solarPower, totalSource, targets } = this._latestFlowData;
    const activeTargets = targets.filter((t) => t.power > 0.3);

    if (totalSource <= 0.5 || activeTargets.length === 0) {
      svg.replaceChildren();
      this._curves = [];
      return;
    }

    const activeSources = [];
    if (gridImport > 0.5) {
      const r = this._els.gridBtn.getBoundingClientRect();
      activeSources.push({
        id: 'grid',
        color: '#2684ff',
        power: gridImport,
        top: r.top - colRect.top + 14,
        bottom: r.bottom - colRect.top - 14,
      });
    }
    if (solarPower > 0.5) {
      const r = this._els.solarBtn.getBoundingClientRect();
      activeSources.push({
        id: 'solar',
        color: '#ffa726',
        power: solarPower,
        top: r.top - colRect.top + 14,
        bottom: r.bottom - colRect.top - 14,
      });
    }

    const svgNS = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(svgNS, 'defs');
    const frag = document.createDocumentFragment();
    const newCurves = [];

    const totalTargetPower = activeTargets.reduce((acc, t) => acc + t.power, 0) || totalSource;
    const width = colRect.width;
    const maxFlowRatio = Math.max(...activeTargets.map((t) => t.power / totalTargetPower), 0.01);
    const maxTileEdge = TILE_HEIGHT * 0.70;

    // Live vertical center and right-edge ribbon span for each visible tile
    const targetMetrics = activeTargets.map((t) => {
      const r = t.node.getBoundingClientRect();
      const center =
        r.height > 0
          ? r.top - colRect.top + r.height / 2
          : t.slotIndex * TILE_STRIDE + TILE_HEIGHT / 2;
      const share = t.power / totalTargetPower;
      const relScale = share / Math.max(maxFlowRatio, 0.25);
      const totalW1 = Math.max(
        2.5,
        Math.min(
          maxTileEdge,
          (t.power / Math.max(totalSource, 50)) * TILE_HEIGHT * 1.15 * Math.min(1.3, 0.7 + relScale * 0.5)
        )
      );
      return { ...t, centerY: center, share, totalW1 };
    });

    const activeSourceTotal = activeSources.reduce((acc, s) => acc + s.power, 0) || 1;

    activeSources.forEach((src, srcIdx) => {
      const srcSpan = Math.max(24, src.bottom - src.top);

      // Compute proportional source-edge band heights with a crisp 2px floor
      const rawSrcWidths = targetMetrics.map((tgt) => Math.max(2.2, tgt.share * srcSpan));
      const sumRaw = rawSrcWidths.reduce((a, b) => a + b, 0) || srcSpan;
      const scale = sumRaw > srcSpan ? srcSpan / sumRaw : 1;

      let cursorY = src.top + Math.max(0, (srcSpan - sumRaw * scale) / 2);

      targetMetrics.forEach((tgt, idx) => {
        const flowWatts = src.power * tgt.share;
        if (flowWatts <= 0.3) return;

        const w0 = rawSrcWidths[idx] * scale;
        const y0Top = cursorY;
        const y0Bot = cursorY + w0;
        const y0Mid = (y0Top + y0Bot) / 2;
        cursorY = y0Bot;

        let w1;
        let y1Top;
        let y1Bot;
        if (activeSources.length === 1) {
          w1 = tgt.totalW1;
          y1Top = tgt.centerY - w1 / 2;
          y1Bot = tgt.centerY + w1 / 2;
        } else {
          const gap = tgt.totalW1 > 8 ? 2 : 1;
          const avail = Math.max(3, tgt.totalW1 - gap);
          const frac0 = activeSources[0].power / activeSourceTotal;
          let wGrid = Math.max(1.5, avail * frac0);
          let wSolar = Math.max(1.5, avail - wGrid);
          const maxTotal = TILE_HEIGHT * 0.74;
          if (wGrid + wSolar + gap > maxTotal) {
            const k = (maxTotal - gap) / (wGrid + wSolar);
            wGrid *= k;
            wSolar *= k;
          }
          const pairTop = tgt.centerY - (wGrid + gap + wSolar) / 2;
          if (srcIdx === 0) {
            w1 = wGrid;
            y1Top = pairTop;
            y1Bot = pairTop + wGrid;
          } else {
            w1 = wSolar;
            y1Top = pairTop + wGrid + gap;
            y1Bot = y1Top + wSolar;
          }
        }
        const y1Mid = (y1Top + y1Bot) / 2;

        const c1x = width * 0.46;
        const c2x = width * 0.54;

        const gradId = `sg-${src.id}-${idx}`;
        const grad = document.createElementNS(svgNS, 'linearGradient');
        grad.setAttribute('id', gradId);
        grad.setAttribute('gradientUnits', 'userSpaceOnUse');
        grad.setAttribute('x1', '0');
        grad.setAttribute('y1', String(y0Mid));
        grad.setAttribute('x2', String(width));
        grad.setAttribute('y2', String(y1Mid));

        const stop1 = document.createElementNS(svgNS, 'stop');
        stop1.setAttribute('offset', '0%');
        stop1.setAttribute('stop-color', src.color);
        stop1.setAttribute('stop-opacity', this._isDark ? '0.72' : '0.58');

        const stop2 = document.createElementNS(svgNS, 'stop');
        stop2.setAttribute('offset', '100%');
        stop2.setAttribute('stop-color', tgt.color);
        stop2.setAttribute('stop-opacity', this._isDark ? '0.76' : '0.66');

        grad.append(stop1, stop2);
        defs.appendChild(grad);

        // Filled closed ribbon path: top edge left->right, right cap, bottom edge right->left
        const d = [
          `M 0 ${y0Top.toFixed(1)}`,
          `C ${c1x.toFixed(1)} ${y0Top.toFixed(1)}, ${c2x.toFixed(1)} ${y1Top.toFixed(1)}, ${width.toFixed(1)} ${y1Top.toFixed(1)}`,
          `L ${width.toFixed(1)} ${y1Bot.toFixed(1)}`,
          `C ${c2x.toFixed(1)} ${y1Bot.toFixed(1)}, ${c1x.toFixed(1)} ${y0Bot.toFixed(1)}, 0 ${y0Bot.toFixed(1)}`,
          'Z',
        ].join(' ');

        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', d);
        path.setAttribute('fill', `url(#${gradId})`);
        frag.appendChild(path);

        newCurves.push({
          key: `${src.id}:${tgt.id}`,
          p0: { x: 0, y: y0Mid },
          p1: { x: c1x, y: y0Mid },
          p2: { x: c2x, y: y1Mid },
          p3: { x: width, y: y1Mid },
          watts: flowWatts,
          w0,
          w1,
        });
      });
    });

    svg.replaceChildren(defs, frag);
    this._curves = newCurves;
    this._reconcileParticles();
  }

  _reconcileParticles() {
    if (this._reducedMotion || this._curves.length === 0) {
      this._particles = [];
      return;
    }

    const desiredByKey = new Map();
    for (const c of this._curves) {
      const targetCount = Math.max(2, Math.min(10, Math.round(2 + c.watts / 90)));
      const speed = Math.min(0.65, Math.max(0.15, 0.14 + c.watts / 1100));
      desiredByKey.set(c.key, { curve: c, count: targetCount, speed });
    }

    const nextParticles = [];
    const groupedExisting = new Map();
    for (const p of this._particles) {
      if (!desiredByKey.has(p.key)) continue;
      if (!groupedExisting.has(p.key)) groupedExisting.set(p.key, []);
      groupedExisting.get(p.key).push(p);
    }

    for (const [key, info] of desiredByKey.entries()) {
      const list = groupedExisting.get(key) || [];
      while (list.length < info.count) {
        const idx = list.length;
        list.push({
          key,
          t: (idx / info.count + Math.random() * 0.12) % 1,
          lane: (Math.random() - 0.5) * 0.55,
          dashLen: Math.max(5, Math.min(9, 5 + info.curve.w1 * 0.12)),
        });
      }
      if (list.length > info.count) {
        list.length = info.count;
      }
      for (const p of list) {
        p.speed = info.speed;
        p.curve = info.curve;
        nextParticles.push(p);
      }
    }

    this._particles = nextParticles;
  }

  _startLoop() {
    if (this._rafId !== null) return;
    this._lastFrame = performance.now();

    const tick = (now) => {
      this._rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastFrame) / 1000));
      this._lastFrame = now;

      if (document.hidden) return;

      if (now < this._animUntil) {
        this._syncCanvasResolution();
        this._redrawSankey();
      } else if (this._settledNeedsDraw) {
        this._settledNeedsDraw = false;
        this._syncCanvasResolution();
        this._redrawSankey();
      }

      const canvas = this._els.canvas;
      const metrics = this._canvasMetrics;
      if (!canvas || !metrics) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(metrics.dpr, 0, 0, metrics.dpr, 0, 0);
      ctx.clearRect(0, 0, metrics.width, metrics.height);

      if (this._reducedMotion || this._particles.length === 0) return;

      ctx.lineCap = 'round';
      for (const p of this._particles) {
        p.t = (p.t + p.speed * dt) % 1;
        const c = p.curve;
        const pt = cubicPoint(c.p0, c.p1, c.p2, c.p3, p.t);
        const tan = cubicTangent(c.p0, c.p1, c.p2, c.p3, p.t);
        const angle = Math.atan2(tan.dy, tan.dx);
        const localWidth = c.w0 + (c.w1 - c.w0) * p.t;
        const offsetY = p.lane * Math.max(0, localWidth - 4);
        const alpha = Math.sin(p.t * Math.PI) * 0.85;

        const halfLen = p.dashLen * 0.5;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const cx = pt.x;
        const cy = pt.y + offsetY;

        ctx.beginPath();
        ctx.moveTo(cx - cosA * halfLen, cy - sinA * halfLen);
        ctx.lineTo(cx + cosA * halfLen, cy + sinA * halfLen);
        ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.94).toFixed(3)})`;
        ctx.lineWidth = this._isDark ? 1.8 : 2.0;
        ctx.stroke();
      }
    };

    this._rafId = requestAnimationFrame(tick);
  }
}

/* ============================================================================
 * Visual Configuration Editor (Option 2: single device list + auto discovery)
 * ============================================================================ */

const EDITOR_CSS = `
:host {
  display: block;
  font-family: var(--ha-font-family-body, Roboto, system-ui, sans-serif);
  color: var(--primary-text-color);
  --ed-border: var(--divider-color, rgba(127, 127, 127, 0.25));
  --ed-surface: var(--secondary-background-color, rgba(127, 127, 127, 0.08));
  --ed-card: var(--card-background-color, #1c1c1c);
  --ed-primary: var(--primary-color, #03a9f4);
  --ed-muted: var(--secondary-text-color, #8e8e93);
}
*, *::before, *::after {
  box-sizing: border-box;
}
.editor-root {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 4px 0 8px;
}
.tabs {
  display: flex;
  gap: 6px;
  border-bottom: 1px solid var(--ed-border);
  padding-bottom: 8px;
}
.tab-btn {
  appearance: none;
  border: 1px solid var(--ed-border);
  background: transparent;
  color: var(--ed-muted);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  padding: 6px 14px;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.tab-btn:hover {
  color: var(--primary-text-color);
  border-color: var(--ed-primary);
}
.tab-btn.is-active {
  background: var(--ed-primary);
  border-color: var(--ed-primary);
  color: #ffffff;
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  padding: 7px 13px;
  border-radius: 10px;
  cursor: pointer;
  border: 1px solid var(--ed-border);
  background: var(--ed-surface);
  color: var(--primary-text-color);
  transition: border-color 0.15s ease, background-color 0.15s ease;
}
.btn:hover {
  border-color: var(--ed-primary);
}
.btn-primary {
  background: var(--ed-primary);
  border-color: var(--ed-primary);
  color: #ffffff;
}
.btn-primary:hover {
  filter: brightness(1.08);
}
.btn-sm {
  padding: 4px 9px;
  font-size: 0.78rem;
  border-radius: 8px;
}
.badge-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
  background: color-mix(in srgb, var(--ed-primary) 20%, transparent);
  color: var(--ed-primary);
}
.hint-box {
  font-size: 0.8rem;
  color: var(--ed-muted);
  background: var(--ed-surface);
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  padding: 9px 12px;
  line-height: 1.4;
}
.legacy-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.8rem;
  background: color-mix(in srgb, var(--ed-primary) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--ed-primary) 35%, transparent);
  border-radius: 10px;
  padding: 9px 12px;
}
.discover-panel {
  border: 1px solid var(--ed-border);
  background: var(--ed-surface);
  border-radius: 12px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.discover-head {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.discover-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 280px;
  overflow-y: auto;
  padding-right: 2px;
}
.discover-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 9px;
  background: var(--ed-card);
  border: 1px solid var(--ed-border);
}
.discover-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.discover-name {
  font-size: 0.84rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.discover-meta {
  font-size: 0.74rem;
  color: var(--ed-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.devices-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dev-item {
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-card);
  overflow: hidden;
}
.dev-item.is-open {
  border-color: var(--ed-primary);
}
.dev-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  cursor: pointer;
  user-select: none;
}
.dev-summary:hover {
  background: var(--ed-surface);
}
.dev-summary-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}
.dev-swatch {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
  border: 1px solid rgba(255, 255, 255, 0.25);
}
.dev-icon {
  --mdc-icon-size: 18px;
  color: var(--ed-muted);
  flex-shrink: 0;
}
.dev-titles {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.dev-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.dev-title {
  font-size: 0.86rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.area-pill {
  font-size: 0.7rem;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--ed-surface);
  border: 1px solid var(--ed-border);
  color: var(--ed-muted);
  white-space: nowrap;
}
.dev-entity {
  font-size: 0.73rem;
  color: var(--ed-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dev-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}
.icon-btn {
  appearance: none;
  border: 1px solid var(--ed-border);
  background: transparent;
  color: var(--primary-text-color);
  width: 28px;
  height: 28px;
  border-radius: 7px;
  font-size: 0.8rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.icon-btn:hover {
  border-color: var(--ed-primary);
  background: var(--ed-surface);
}
.icon-btn.is-danger:hover {
  border-color: #ef4444;
  color: #ef4444;
}
.dev-body {
  border-top: 1px solid var(--ed-border);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: var(--ed-surface);
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.field label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--ed-muted);
}
.input,
.select {
  width: 100%;
  font: inherit;
  font-size: 0.86rem;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--ed-border);
  background: var(--ed-card);
  color: var(--primary-text-color);
}
.input:focus,
.select:focus {
  outline: none;
  border-color: var(--ed-primary);
}
.color-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.color-picker {
  width: 40px;
  height: 36px;
  padding: 2px;
  border-radius: 8px;
  border: 1px solid var(--ed-border);
  background: var(--ed-card);
  cursor: pointer;
}
.area-preview {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 9px;
  border: 1px solid var(--ed-border);
  background: var(--ed-card);
  font-size: 0.76rem;
  color: var(--ed-muted);
}
.area-thumb {
  width: 54px;
  height: 34px;
  border-radius: 6px;
  object-fit: cover;
  flex-shrink: 0;
}
.check-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
  cursor: pointer;
  user-select: none;
}
.check-row input {
  width: 16px;
  height: 16px;
  accent-color: var(--ed-primary);
}
.section-card {
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: var(--ed-surface);
}
.section-title {
  font-size: 0.86rem;
  font-weight: 700;
  margin: 0;
}
ha-selector {
  display: block;
  width: 100%;
}
`;

class ShellyLikePowerFlowCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._hass = null;
    this._activeTab = 'devices';
    this._expandedIdx = null;
    this._discoverOpen = false;
    this._discoverFilter = '';
    this._lastEmittedJson = '';
    this._helpersLoaded = false;
    this._hasRenderedWithHass = false;
  }

  setConfig(config) {
    this._config = cloneConfig(config || {});
    const incomingJson = JSON.stringify(this._config);
    if (incomingJson === this._lastEmittedJson) {
      return;
    }
    this._ensureHelpers();
    this._render();
  }

  set hass(hass) {
    const hadHass = Boolean(this._hass);
    this._hass = hass;
    for (const sel of this.shadowRoot.querySelectorAll('ha-selector')) {
      sel.hass = hass;
    }
    if (!hadHass && !this._hasRenderedWithHass) {
      this._render();
    }
  }

  async _ensureHelpers() {
    if (this._helpersLoaded) return;
    try {
      if (typeof window.loadCardHelpers === 'function') {
        const helpers = await window.loadCardHelpers();
        if (!customElements.get('ha-selector') && helpers && typeof helpers.createCardElement === 'function') {
          const dummy = helpers.createCardElement({ type: 'entities', entities: [] });
          if (dummy && dummy.constructor && typeof dummy.constructor.getConfigElement === 'function') {
            await dummy.constructor.getConfigElement();
          }
        }
      }
    } catch {
      // Fallback gracefully if helpers cannot be preloaded
    }
    this._helpersLoaded = true;
    this._render();
  }

  _emitConfig(nextConfig) {
    const cleaned = cloneConfig(nextConfig);
    this._config = cleaned;
    this._lastEmittedJson = JSON.stringify(cleaned);
    this.dispatchEvent(
      new CustomEvent('config-changed', {
        detail: { config: cleaned },
        bubbles: true,
        composed: true,
      })
    );
  }

  _getConfiguredEntitySet() {
    const used = new Set();
    if (this._config.grid_entity) used.add(this._config.grid_entity);
    if (Array.isArray(this._config.solar_entities)) {
      for (const s of this._config.solar_entities) if (s) used.add(s);
    } else if (this._config.solar_entity) {
      used.add(this._config.solar_entity);
    }
    if (Array.isArray(this._config.devices)) {
      for (const d of this._config.devices) {
        if (!d) continue;
        if (d.entity) used.add(d.entity);
        if (Array.isArray(d.entities)) {
          for (const eid of d.entities) if (eid) used.add(eid);
        }
      }
    }
    return used;
  }

  _discoverPowerSensors() {
    if (!this._hass || !this._hass.states) return [];
    const used = this._getConfiguredEntitySet();
    const areas = this._hass.areas || {};
    const out = [];

    for (const [entityId, stateObj] of Object.entries(this._hass.states)) {
      if (!entityId.startsWith('sensor.') || used.has(entityId) || !stateObj) continue;
      const attrs = stateObj.attributes || {};
      const dc = attrs.device_class;
      const unit = attrs.unit_of_measurement;
      if (dc === 'apparent_power' || dc === 'reactive_power' || unit === 'VA' || unit === 'var') {
        continue;
      }
      const isPower = dc === 'power' || unit === 'W' || unit === 'kW';
      if (!isPower) continue;

      const areaId = resolveEntityAreaId(this._hass, entityId, '');
      const areaName = areaId && areas[areaId] ? formatAreaName(areas[areaId]) : '';
      const rawName = attrs.friendly_name || entityId;
      const cleanName = cleanPowerSensorName(rawName) || rawName;
      const val = parseFloat(stateObj.state);
      let stateText = 'indisp.';
      if (Number.isFinite(val)) {
        const w = unit === 'kW' ? val * 1000 : val;
        stateText = formatPower(w);
      }

      out.push({
        entityId,
        rawName,
        cleanName,
        areaId,
        areaName,
        icon: attrs.icon || 'mdi:flash',
        stateText,
      });
    }

    out.sort((a, b) => a.cleanName.localeCompare(b.cleanName, 'fr'));
    return out;
  }

  _buildDeviceFromSensor(entityId, idx) {
    const states = (this._hass && this._hass.states) || {};
    const stateObj = states[entityId];
    const attrs = (stateObj && stateObj.attributes) || {};
    const areaId = resolveEntityAreaId(this._hass, entityId, '');
    const cleanName = cleanPowerSensorName(attrs.friendly_name || '') || entityId;
    const baseId = slugifyId(cleanName || entityId.replace(/^sensor\./, ''));

    const existingIds = new Set((this._config.devices || []).map((d) => d && d.id).filter(Boolean));
    let id = baseId;
    let suffix = 2;
    while (existingIds.has(id)) {
      id = `${baseId}_${suffix}`;
      suffix += 1;
    }

    const entry = {
      id,
      name: cleanName,
      entity: entityId,
      icon: attrs.icon || 'mdi:flash',
      color: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
    };
    if (areaId) {
      entry.area = areaId;
    }
    return entry;
  }

  _createSelector(selectorDef, value, label, onChange) {
    const sel = document.createElement('ha-selector');
    sel.hass = this._hass;
    sel.selector = selectorDef;
    sel.value = value;
    if (label) sel.label = label;
    sel.addEventListener('value-changed', (ev) => {
      ev.stopPropagation();
      onChange(ev.detail ? ev.detail.value : undefined);
    });
    return sel;
  }

  _updateDevice(idx, patch, { rerender = true } = {}) {
    const devices = Array.isArray(this._config.devices) ? [...this._config.devices] : [];
    const current = { ...(devices[idx] || {}) };
    const updated = { ...current, ...patch };
    for (const k of ['subtitle', 'image', 'area', 'icon']) {
      if (updated[k] === '') {
        delete updated[k];
      }
    }
    devices[idx] = updated;
    this._emitConfig({ ...this._config, devices });
    if (rerender) {
      this._render();
    }
  }

  _moveDevice(idx, delta) {
    const devices = Array.isArray(this._config.devices) ? [...this._config.devices] : [];
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= devices.length) return;
    const [item] = devices.splice(idx, 1);
    devices.splice(nextIdx, 0, item);
    if (this._expandedIdx === idx) {
      this._expandedIdx = nextIdx;
    } else if (this._expandedIdx === nextIdx) {
      this._expandedIdx = idx;
    }
    this._emitConfig({ ...this._config, devices });
    this._render();
  }

  _deleteDevice(idx) {
    const devices = Array.isArray(this._config.devices) ? [...this._config.devices] : [];
    devices.splice(idx, 1);
    if (this._expandedIdx === idx) {
      this._expandedIdx = null;
    } else if (this._expandedIdx !== null && this._expandedIdx > idx) {
      this._expandedIdx -= 1;
    }
    this._emitConfig({ ...this._config, devices });
    this._render();
  }

  _addBlankDevice() {
    const devices = Array.isArray(this._config.devices) ? [...this._config.devices] : [];
    const idx = devices.length;
    devices.push({
      id: `appareil_${idx + 1}`,
      name: `Appareil ${idx + 1}`,
      entity: '',
      icon: 'mdi:flash',
      color: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
    });
    this._expandedIdx = idx;
    this._emitConfig({ ...this._config, devices });
    this._render();
  }

  _addDiscoveredSensors(entityIds) {
    const devices = Array.isArray(this._config.devices) ? [...this._config.devices] : [];
    for (const eid of entityIds) {
      const entry = this._buildDeviceFromSensor(eid, devices.length);
      devices.push(entry);
    }
    if (entityIds.length === 1) {
      this._expandedIdx = devices.length - 1;
    }
    this._emitConfig({ ...this._config, devices });
    this._render();
  }

  _renderDiscoverList(container, allSensors) {
    container.replaceChildren();
    const q = this._discoverFilter.trim().toLowerCase();
    const filtered = q
      ? allSensors.filter(
          (s) =>
            s.cleanName.toLowerCase().includes(q) ||
            s.entityId.toLowerCase().includes(q) ||
            s.areaName.toLowerCase().includes(q)
        )
      : allSensors;

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'hint-box';
      empty.textContent =
        allSensors.length === 0
          ? 'Tous les capteurs de puissance détectés sont déjà configurés.'
          : 'Aucun capteur ne correspond au filtre.';
      container.appendChild(empty);
      return;
    }

    for (const s of filtered) {
      const row = document.createElement('div');
      row.className = 'discover-row';

      const info = document.createElement('div');
      info.className = 'discover-info';

      const name = document.createElement('div');
      name.className = 'discover-name';
      name.textContent = s.cleanName;

      const meta = document.createElement('div');
      meta.className = 'discover-meta';
      const parts = [s.stateText];
      if (s.areaName) parts.push(s.areaName);
      parts.push(s.entityId);
      meta.textContent = parts.join(' · ');

      info.append(name, meta);

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'btn btn-primary btn-sm';
      addBtn.textContent = '+ Ajouter';
      addBtn.addEventListener('click', () => this._addDiscoveredSensors([s.entityId]));

      row.append(info, addBtn);
      container.appendChild(row);
    }
  }

  _renderDevicesTab(root) {
    const areas = (this._hass && this._hass.areas) || {};
    const states = (this._hass && this._hass.states) || {};
    const discovered = this._discoverPowerSensors();

    if (Array.isArray(this._config.rooms) && this._config.rooms.length > 0) {
      const banner = document.createElement('div');
      banner.className = 'legacy-banner';
      const txt = document.createElement('span');
      txt.textContent =
        'Cette carte contient encore une liste manuelle "rooms:". Vous pouvez passer en agrégation automatique par pièce.';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-sm';
      btn.textContent = 'Passer en agrégation auto des pièces';
      btn.addEventListener('click', () => {
        const next = cloneConfig(this._config);
        delete next.rooms;
        this._emitConfig(next);
        this._render();
      });
      banner.append(txt, btn);
      root.appendChild(banner);
    }

    const toolbar = document.createElement('div');
    toolbar.className = 'toolbar';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn btn-primary';
    addBtn.textContent = '+ Ajouter un appareil';
    addBtn.addEventListener('click', () => this._addBlankDevice());

    const detectBtn = document.createElement('button');
    detectBtn.type = 'button';
    detectBtn.className = 'btn';
    detectBtn.textContent = 'Détecter les capteurs (W)';
    const badge = document.createElement('span');
    badge.className = 'badge-count';
    badge.textContent = String(discovered.length);
    detectBtn.appendChild(badge);
    detectBtn.addEventListener('click', () => {
      this._discoverOpen = !this._discoverOpen;
      this._render();
    });

    toolbar.append(addBtn, detectBtn);
    root.appendChild(toolbar);

    if (this._discoverOpen) {
      const panel = document.createElement('div');
      panel.className = 'discover-panel';

      const head = document.createElement('div');
      head.className = 'discover-head';

      const searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.className = 'input';
      searchInput.style.flex = '1';
      searchInput.placeholder = 'Filtrer par nom, pièce ou entity_id...';
      searchInput.value = this._discoverFilter;

      const listContainer = document.createElement('div');
      listContainer.className = 'discover-list';

      const addAllBtn = document.createElement('button');
      addAllBtn.type = 'button';
      addAllBtn.className = 'btn btn-sm';

      const syncBulkButton = () => {
        const q = this._discoverFilter.trim().toLowerCase();
        const filtered = q
          ? discovered.filter(
              (s) =>
                s.cleanName.toLowerCase().includes(q) ||
                s.entityId.toLowerCase().includes(q) ||
                s.areaName.toLowerCase().includes(q)
            )
          : discovered;
        addAllBtn.hidden = !(filtered.length > 0 && filtered.length <= 25);
        addAllBtn.textContent = `Tout ajouter (${filtered.length})`;
        addAllBtn.onclick = () => this._addDiscoveredSensors(filtered.map((s) => s.entityId));
      };

      searchInput.addEventListener('input', () => {
        this._discoverFilter = searchInput.value;
        this._renderDiscoverList(listContainer, discovered);
        syncBulkButton();
      });

      syncBulkButton();
      this._renderDiscoverList(listContainer, discovered);
      head.append(searchInput, addAllBtn);
      panel.append(head, listContainer);
      root.appendChild(panel);
    }

    const devices = Array.isArray(this._config.devices) ? this._config.devices : [];
    const listEl = document.createElement('div');
    listEl.className = 'devices-list';

    if (devices.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'hint-box';
      empty.textContent =
        'Aucun appareil configuré. Cliquez sur « + Ajouter un appareil » ou utilisez « Détecter les capteurs (W) ».';
      listEl.appendChild(empty);
    }

    devices.forEach((dev, idx) => {
      const isOpen = this._expandedIdx === idx;
      const entityId = dev.entity || (Array.isArray(dev.entities) && dev.entities[0]) || '';
      const areaId = resolveEntityAreaId(this._hass, entityId, dev.area || '');
      const areaObj = areaId && areas[areaId] ? areas[areaId] : null;
      const areaName = formatAreaName(areaObj);
      const attrs = (entityId && states[entityId] && states[entityId].attributes) || {};
      const displayName =
        dev.name || cleanPowerSensorName(attrs.friendly_name) || entityId || `Appareil ${idx + 1}`;
      const displayIcon = dev.icon || attrs.icon || 'mdi:flash';
      const displayColor = dev.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];

      const itemEl = document.createElement('div');
      itemEl.className = isOpen ? 'dev-item is-open' : 'dev-item';

      const summary = document.createElement('div');
      summary.className = 'dev-summary';

      const left = document.createElement('div');
      left.className = 'dev-summary-left';

      const swatch = document.createElement('span');
      swatch.className = 'dev-swatch';
      swatch.style.background = displayColor;

      const iconEl = document.createElement('ha-icon');
      iconEl.className = 'dev-icon';
      iconEl.setAttribute('icon', displayIcon);

      const titles = document.createElement('div');
      titles.className = 'dev-titles';

      const nameRow = document.createElement('div');
      nameRow.className = 'dev-name-row';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'dev-title';
      titleSpan.textContent = displayName;
      nameRow.appendChild(titleSpan);

      if (areaName || dev.subtitle) {
        const areaBadge = document.createElement('span');
        areaBadge.className = 'area-pill';
        areaBadge.textContent = dev.subtitle || areaName;
        nameRow.appendChild(areaBadge);
      }

      const entitySpan = document.createElement('span');
      entitySpan.className = 'dev-entity';
      entitySpan.textContent = entityId || 'Aucun capteur sélectionné';

      titles.append(nameRow, entitySpan);
      left.append(swatch, iconEl, titles);

      const actions = document.createElement('div');
      actions.className = 'dev-actions';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'icon-btn';
      upBtn.title = 'Monter';
      upBtn.textContent = '↑';
      upBtn.disabled = idx === 0;
      upBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._moveDevice(idx, -1);
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'icon-btn';
      downBtn.title = 'Descendre';
      downBtn.textContent = '↓';
      downBtn.disabled = idx === devices.length - 1;
      downBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._moveDevice(idx, 1);
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'icon-btn';
      editBtn.title = isOpen ? 'Fermer' : 'Modifier';
      editBtn.textContent = isOpen ? '▾' : '✎';
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._expandedIdx = isOpen ? null : idx;
        this._render();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn is-danger';
      delBtn.title = 'Supprimer';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._deleteDevice(idx);
      });

      actions.append(upBtn, downBtn, editBtn, delBtn);
      summary.append(left, actions);
      summary.addEventListener('click', () => {
        this._expandedIdx = isOpen ? null : idx;
        this._render();
      });

      itemEl.appendChild(summary);

      if (isOpen) {
        const body = document.createElement('div');
        body.className = 'dev-body';

        // Entity selector
        const entityField = document.createElement('div');
        entityField.className = 'field';
        entityField.appendChild(
          this._createSelector(
            { entity: { domain: 'sensor', device_class: 'power' } },
            entityId,
            'Capteur de puissance (W / kW)',
            (newEnt) => {
              const patch = { entity: newEnt || '' };
              if (newEnt && states[newEnt]) {
                const stAttrs = states[newEnt].attributes || {};
                const autoName = cleanPowerSensorName(stAttrs.friendly_name || '');
                if (!dev.name || /^Appareil\s+\d+$/i.test(dev.name)) {
                  if (autoName) patch.name = autoName;
                  patch.id = slugifyId(autoName || newEnt.replace(/^sensor\./, ''));
                }
                if (!dev.area) {
                  const autoArea = resolveEntityAreaId(this._hass, newEnt, '');
                  if (autoArea) patch.area = autoArea;
                }
                if (!dev.icon && stAttrs.icon) {
                  patch.icon = stAttrs.icon;
                }
              }
              this._updateDevice(idx, patch, { rerender: true });
            }
          )
        );
        body.appendChild(entityField);

        const grid1 = document.createElement('div');
        grid1.className = 'form-grid';

        // Name input
        const nameField = document.createElement('div');
        nameField.className = 'field';
        const nameLbl = document.createElement('label');
        nameLbl.textContent = 'Nom affiché';
        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.className = 'input';
        nameInput.value = dev.name || '';
        nameInput.placeholder = cleanPowerSensorName(attrs.friendly_name) || 'Nom de l’appareil';
        nameInput.addEventListener('input', () => {
          titleSpan.textContent = nameInput.value || nameInput.placeholder;
          this._updateDevice(idx, { name: nameInput.value }, { rerender: false });
        });
        nameField.append(nameLbl, nameInput);

        // Area selector
        const areaField = document.createElement('div');
        areaField.className = 'field';
        areaField.appendChild(
          this._createSelector(
            { area: {} },
            dev.area || areaId || '',
            'Pièce (Home Assistant)',
            (newArea) => {
              this._updateDevice(idx, { area: newArea || '' }, { rerender: true });
            }
          )
        );

        grid1.append(nameField, areaField);
        body.appendChild(grid1);

        // Area photo preview
        const resolvedAreaId = dev.area || areaId || '';
        const resolvedAreaObj = resolvedAreaId && areas[resolvedAreaId] ? areas[resolvedAreaId] : null;
        if (resolvedAreaObj && resolvedAreaObj.picture && !dev.image) {
          const preview = document.createElement('div');
          preview.className = 'area-preview';
          const img = document.createElement('img');
          img.className = 'area-thumb';
          img.src = resolvedAreaObj.picture;
          img.alt = formatAreaName(resolvedAreaObj);
          const cap = document.createElement('span');
          cap.textContent = `Photo de la pièce HA (${formatAreaName(resolvedAreaObj)}) appliquée automatiquement`;
          preview.append(img, cap);
          body.appendChild(preview);
        }

        const grid2 = document.createElement('div');
        grid2.className = 'form-grid';

        // Icon selector
        const iconField = document.createElement('div');
        iconField.className = 'field';
        iconField.appendChild(
          this._createSelector({ icon: {} }, dev.icon || '', 'Icône', (newIcon) => {
            this._updateDevice(idx, { icon: newIcon || '' }, { rerender: true });
          })
        );

        // Color picker
        const colorField = document.createElement('div');
        colorField.className = 'field';
        const colorLbl = document.createElement('label');
        colorLbl.textContent = 'Couleur d’accent';
        const colorRow = document.createElement('div');
        colorRow.className = 'color-row';
        const colorPicker = document.createElement('input');
        colorPicker.type = 'color';
        colorPicker.className = 'color-picker';
        colorPicker.value = /^#[0-9a-f]{6}$/i.test(displayColor) ? displayColor : '#38bdf8';
        const colorText = document.createElement('input');
        colorText.type = 'text';
        colorText.className = 'input';
        colorText.value = displayColor;

        colorPicker.addEventListener('input', () => {
          colorText.value = colorPicker.value;
          swatch.style.background = colorPicker.value;
          this._updateDevice(idx, { color: colorPicker.value }, { rerender: false });
        });
        colorText.addEventListener('change', () => {
          const v = colorText.value.trim();
          if (v) {
            if (/^#[0-9a-f]{6}$/i.test(v)) colorPicker.value = v;
            swatch.style.background = v;
            this._updateDevice(idx, { color: v }, { rerender: false });
          }
        });
        colorRow.append(colorPicker, colorText);
        colorField.append(colorLbl, colorRow);

        grid2.append(iconField, colorField);
        body.appendChild(grid2);

        const grid3 = document.createElement('div');
        grid3.className = 'form-grid';

        // Optional subtitle
        const subField = document.createElement('div');
        subField.className = 'field';
        const subLbl = document.createElement('label');
        subLbl.textContent = 'Sous-titre personnalisé (optionnel)';
        const subInput = document.createElement('input');
        subInput.type = 'text';
        subInput.className = 'input';
        subInput.value = dev.subtitle || '';
        subInput.placeholder = areaName ? `Auto : ${areaName}` : 'Auto : nom de la pièce';
        subInput.addEventListener('input', () => {
          this._updateDevice(idx, { subtitle: subInput.value }, { rerender: false });
        });
        subField.append(subLbl, subInput);

        // Optional image URL
        const imgField = document.createElement('div');
        imgField.className = 'field';
        const imgLbl = document.createElement('label');
        imgLbl.textContent = 'Photo personnalisée (URL, optionnel)';
        const imgInput = document.createElement('input');
        imgInput.type = 'text';
        imgInput.className = 'input';
        imgInput.value = dev.image || '';
        imgInput.placeholder = 'Auto : photo de la pièce HA';
        imgInput.addEventListener('input', () => {
          this._updateDevice(idx, { image: imgInput.value }, { rerender: false });
        });
        imgField.append(imgLbl, imgInput);

        grid3.append(subField, imgField);
        body.appendChild(grid3);

        itemEl.appendChild(body);
      }

      listEl.appendChild(itemEl);
    });

    root.appendChild(listEl);

    const note = document.createElement('div');
    note.className = 'hint-box';
    note.textContent =
      'La vue Pièces est agrégée automatiquement à partir des pièces HA de vos appareils (photos incluses).';
    root.appendChild(note);
  }

  _renderSourcesTab(root) {
    const gridCard = document.createElement('div');
    gridCard.className = 'section-card';
    const gridTitle = document.createElement('h4');
    gridTitle.className = 'section-title';
    gridTitle.textContent = 'Source Réseau';

    gridCard.appendChild(gridTitle);
    gridCard.appendChild(
      this._createSelector(
        { entity: { domain: 'sensor', device_class: 'power' } },
        this._config.grid_entity || '',
        'Capteur puissance Réseau (import / export)',
        (val) => {
          if (val) {
            this._emitConfig({ ...this._config, grid_entity: val });
          }
        }
      )
    );

    const gridRow = document.createElement('div');
    gridRow.className = 'form-grid';

    const gNameField = document.createElement('div');
    gNameField.className = 'field';
    const gNameLbl = document.createElement('label');
    gNameLbl.textContent = 'Nom du bloc Réseau';
    const gNameIn = document.createElement('input');
    gNameIn.type = 'text';
    gNameIn.className = 'input';
    gNameIn.value = this._config.grid_name ?? 'Réseau';
    gNameIn.addEventListener('input', () => {
      this._emitConfig({ ...this._config, grid_name: gNameIn.value });
    });
    gNameField.append(gNameLbl, gNameIn);

    const gSubField = document.createElement('div');
    gSubField.className = 'field';
    const gSubLbl = document.createElement('label');
    gSubLbl.textContent = 'Sous-titre Réseau';
    const gSubIn = document.createElement('input');
    gSubIn.type = 'text';
    gSubIn.className = 'input';
    gSubIn.value = this._config.grid_subtitle ?? 'Compteur réseau';
    gSubIn.addEventListener('input', () => {
      this._emitConfig({ ...this._config, grid_subtitle: gSubIn.value });
    });
    gSubField.append(gSubLbl, gSubIn);

    gridRow.append(gNameField, gSubField);
    gridCard.appendChild(gridRow);
    root.appendChild(gridCard);

    // Solar card
    const solarCard = document.createElement('div');
    solarCard.className = 'section-card';
    const solarTitle = document.createElement('h4');
    solarTitle.className = 'section-title';
    solarTitle.textContent = 'Source Solaire (optionnel)';

    const currentSolar = Array.isArray(this._config.solar_entities)
      ? this._config.solar_entities
      : this._config.solar_entity
        ? [this._config.solar_entity]
        : [];

    solarCard.appendChild(solarTitle);
    solarCard.appendChild(
      this._createSelector(
        { entity: { domain: 'sensor', device_class: 'power', multiple: true } },
        currentSolar,
        'Capteurs de production solaire',
        (val) => {
          const next = cloneConfig(this._config);
          delete next.solar_entity;
          next.solar_entities = Array.isArray(val) ? val : val ? [val] : [];
          this._emitConfig(next);
        }
      )
    );

    const solarRow = document.createElement('div');
    solarRow.className = 'form-grid';

    const sNameField = document.createElement('div');
    sNameField.className = 'field';
    const sNameLbl = document.createElement('label');
    sNameLbl.textContent = 'Nom du bloc Solaire';
    const sNameIn = document.createElement('input');
    sNameIn.type = 'text';
    sNameIn.className = 'input';
    sNameIn.value = this._config.solar_name ?? 'Solaire';
    sNameIn.addEventListener('input', () => {
      this._emitConfig({ ...this._config, solar_name: sNameIn.value });
    });
    sNameField.append(sNameLbl, sNameIn);

    const sSubField = document.createElement('div');
    sSubField.className = 'field';
    const sSubLbl = document.createElement('label');
    sSubLbl.textContent = 'Sous-titre Solaire';
    const sSubIn = document.createElement('input');
    sSubIn.type = 'text';
    sSubIn.className = 'input';
    sSubIn.value = this._config.solar_subtitle ?? 'Prises PV';
    sSubIn.addEventListener('input', () => {
      this._emitConfig({ ...this._config, solar_subtitle: sSubIn.value });
    });
    sSubField.append(sSubLbl, sSubIn);

    solarRow.append(sNameField, sSubField);
    solarCard.appendChild(solarRow);

    const invLabel = document.createElement('label');
    invLabel.className = 'check-row';
    const invCheck = document.createElement('input');
    invCheck.type = 'checkbox';
    invCheck.checked = Boolean(this._config.invert_solar);
    invCheck.addEventListener('change', () => {
      this._emitConfig({ ...this._config, invert_solar: invCheck.checked });
    });
    const invTxt = document.createElement('span');
    invTxt.textContent = 'Inverser la puissance solaire (capteurs négatifs)';
    invLabel.append(invCheck, invTxt);
    solarCard.appendChild(invLabel);

    root.appendChild(solarCard);
  }

  _renderDisplayTab(root) {
    const viewCard = document.createElement('div');
    viewCard.className = 'section-card';
    const viewTitle = document.createElement('h4');
    viewTitle.className = 'section-title';
    viewTitle.textContent = 'Apparence et titres';
    viewCard.appendChild(viewTitle);

    const row1 = document.createElement('div');
    row1.className = 'form-grid';

    const defViewField = document.createElement('div');
    defViewField.className = 'field';
    const defViewLbl = document.createElement('label');
    defViewLbl.textContent = 'Vue par défaut';
    const defViewSel = document.createElement('select');
    defViewSel.className = 'select';
    for (const [val, lbl] of [
      ['rooms', 'Pièces'],
      ['devices', 'Appareils'],
    ]) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = lbl;
      defViewSel.appendChild(opt);
    }
    defViewSel.value = this._config.default_view === 'devices' ? 'devices' : 'rooms';
    defViewSel.addEventListener('change', () => {
      this._emitConfig({ ...this._config, default_view: defViewSel.value });
    });
    defViewField.append(defViewLbl, defViewSel);

    const themeField = document.createElement('div');
    themeField.className = 'field';
    const themeLbl = document.createElement('label');
    themeLbl.textContent = 'Thème';
    const themeSel = document.createElement('select');
    themeSel.className = 'select';
    for (const [val, lbl] of [
      ['auto', 'Automatique (HA)'],
      ['dark', 'Sombre'],
      ['light', 'Clair'],
    ]) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = lbl;
      themeSel.appendChild(opt);
    }
    themeSel.value = this._config.theme || 'auto';
    themeSel.addEventListener('change', () => {
      this._emitConfig({ ...this._config, theme: themeSel.value });
    });
    themeField.append(themeLbl, themeSel);

    row1.append(defViewField, themeField);
    viewCard.appendChild(row1);

    const row2 = document.createElement('div');
    row2.className = 'form-grid';

    const makeTextField = (key, label, placeholder) => {
      const f = document.createElement('div');
      f.className = 'field';
      const l = document.createElement('label');
      l.textContent = label;
      const i = document.createElement('input');
      i.type = 'text';
      i.className = 'input';
      i.value = this._config[key] ?? '';
      if (placeholder) i.placeholder = placeholder;
      i.addEventListener('input', () => {
        const next = { ...this._config, [key]: i.value };
        if (i.value === '') delete next[key];
        this._emitConfig(next);
      });
      f.append(l, i);
      return f;
    };

    row2.append(
      makeTextField('rooms_title', 'Titre vue Pièces', 'Puissance par pièce'),
      makeTextField('devices_title', 'Titre vue Appareils', 'Puissance par appareil'),
      makeTextField('rooms_label', 'Onglet Pièces', 'Pièces'),
      makeTextField('devices_label', 'Onglet Appareils', 'Appareils')
    );
    viewCard.appendChild(row2);

    const row3 = document.createElement('div');
    row3.className = 'form-grid';

    const colField = document.createElement('div');
    colField.className = 'field';
    const colLbl = document.createElement('label');
    colLbl.textContent = 'Nombre de tuiles repliées (collapsed_count)';
    const colIn = document.createElement('input');
    colIn.type = 'number';
    colIn.min = '1';
    colIn.max = '30';
    colIn.className = 'input';
    colIn.value = String(this._config.collapsed_count ?? 5);
    colIn.addEventListener('change', () => {
      const n = Math.max(1, Math.min(30, parseInt(colIn.value, 10) || 5));
      colIn.value = String(n);
      this._emitConfig({ ...this._config, collapsed_count: n });
    });
    colField.append(colLbl, colIn);
    row3.appendChild(colField);
    viewCard.appendChild(row3);

    const zeroLabel = document.createElement('label');
    zeroLabel.className = 'check-row';
    const zeroCheck = document.createElement('input');
    zeroCheck.type = 'checkbox';
    zeroCheck.checked = this._config.show_zero !== false;
    zeroCheck.addEventListener('change', () => {
      this._emitConfig({ ...this._config, show_zero: zeroCheck.checked });
    });
    const zeroTxt = document.createElement('span');
    zeroTxt.textContent = 'Afficher les éléments à 0 W par défaut';
    zeroLabel.append(zeroCheck, zeroTxt);
    viewCard.appendChild(zeroLabel);

    root.appendChild(viewCard);

    // Unknown card
    const unkCard = document.createElement('div');
    unkCard.className = 'section-card';
    const unkTitle = document.createElement('h4');
    unkTitle.className = 'section-title';
    unkTitle.textContent = 'Consommation non mesurée';
    unkCard.appendChild(unkTitle);

    const unkCheckLbl = document.createElement('label');
    unkCheckLbl.className = 'check-row';
    const unkCheck = document.createElement('input');
    unkCheck.type = 'checkbox';
    unkCheck.checked = this._config.show_unknown !== false;
    unkCheck.addEventListener('change', () => {
      this._emitConfig({ ...this._config, show_unknown: unkCheck.checked });
    });
    const unkTxt = document.createElement('span');
    unkTxt.textContent = 'Afficher la tuile « Inconnu » (écart compteur − appareils)';
    unkCheckLbl.append(unkCheck, unkTxt);
    unkCard.appendChild(unkCheckLbl);

    const unkRow = document.createElement('div');
    unkRow.className = 'form-grid';
    unkRow.appendChild(makeTextField('unknown_name', 'Libellé', 'Inconnu'));

    const unkColorField = document.createElement('div');
    unkColorField.className = 'field';
    const unkColorLbl = document.createElement('label');
    unkColorLbl.textContent = 'Couleur';
    const unkColorRow = document.createElement('div');
    unkColorRow.className = 'color-row';
    const unkColor = this._config.unknown_color || '#94a3b8';
    const unkPicker = document.createElement('input');
    unkPicker.type = 'color';
    unkPicker.className = 'color-picker';
    unkPicker.value = /^#[0-9a-f]{6}$/i.test(unkColor) ? unkColor : '#94a3b8';
    const unkText = document.createElement('input');
    unkText.type = 'text';
    unkText.className = 'input';
    unkText.value = unkColor;
    unkPicker.addEventListener('input', () => {
      unkText.value = unkPicker.value;
      this._emitConfig({ ...this._config, unknown_color: unkPicker.value });
    });
    unkText.addEventListener('change', () => {
      const v = unkText.value.trim();
      if (v) {
        if (/^#[0-9a-f]{6}$/i.test(v)) unkPicker.value = v;
        this._emitConfig({ ...this._config, unknown_color: v });
      }
    });
    unkColorRow.append(unkPicker, unkText);
    unkColorField.append(unkColorLbl, unkColorRow);
    unkRow.appendChild(unkColorField);

    unkCard.appendChild(unkRow);
    root.appendChild(unkCard);
  }

  _render() {
    if (!this.shadowRoot) return;
    if (this._hass) {
      this._hasRenderedWithHass = true;
    }

    this.shadowRoot.replaceChildren();
    const style = document.createElement('style');
    style.textContent = EDITOR_CSS;
    this.shadowRoot.appendChild(style);

    const root = document.createElement('div');
    root.className = 'editor-root';

    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    for (const [id, label] of [
      ['devices', 'Appareils'],
      ['sources', 'Sources'],
      ['display', 'Affichage'],
    ]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = this._activeTab === id ? 'tab-btn is-active' : 'tab-btn';
      btn.textContent = label;
      btn.addEventListener('click', () => {
        this._activeTab = id;
        this._render();
      });
      tabs.appendChild(btn);
    }
    root.appendChild(tabs);

    if (this._activeTab === 'devices') {
      this._renderDevicesTab(root);
    } else if (this._activeTab === 'sources') {
      this._renderSourcesTab(root);
    } else {
      this._renderDisplayTab(root);
    }

    this.shadowRoot.appendChild(root);
  }
}

if (!customElements.get('shelly-like-power-flow-card-editor')) {
  customElements.define('shelly-like-power-flow-card-editor', ShellyLikePowerFlowCardEditor);
}

if (!customElements.get('shelly-like-power-flow-card')) {
  customElements.define('shelly-like-power-flow-card', ShellyLikePowerFlowCard);
}

class LegacyShellyEnergyFlowCard extends ShellyLikePowerFlowCard {}
if (!customElements.get('shelly-energy-flow-card')) {
  customElements.define('shelly-energy-flow-card', LegacyShellyEnergyFlowCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'shelly-like-power-flow-card')) {
  window.customCards.push({
    type: 'shelly-like-power-flow-card',
    name: 'Shelly-like Power Flow Card',
    description: `Flux de puissance instantanée en temps réel par pièce et par appareil (style Shelly) avec éditeur visuel (v${CARD_VERSION})`,
  });
}
})();

// ============================================================================
// shelly-like-energy-flow-card v2.0.0 (src/shelly-like-energy-flow-card.js)
// ============================================================================
(() => {
  'use strict';
const CARD_VERSION = '2.0.0';
const TILE_HEIGHT = 54;
const TILE_GAP = 10;
const TILE_STRIDE = TILE_HEIGHT + TILE_GAP;

const DEFAULT_COLORS = [
  '#a855f7',
  '#06b6d4',
  '#f97316',
  '#eab308',
  '#10b981',
  '#ec4899',
  '#3b82f6',
  '#ef4444',
  '#84cc16',
  '#14b8a6',
  '#f59e0b',
  '#8b5cf6',
];

function cleanEnergySensorName(rawName) {
  if (!rawName) return '';
  return String(rawName)
    .replace(/\s*\((énergie|energie|energy|énergie consommée|energie consommee)\)\s*$/i, '')
    .replace(/\s+(énergie consommée|energie consommee|énergie|energie|energy)\s*$/i, '')
    .trim();
}

function slugifyId(text) {
  return (
    String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'item'
  );
}

function resolveEntityAreaId(hass, entityId, explicitArea) {
  if (explicitArea) return explicitArea;
  if (!hass || !entityId) return '';
  const ent = hass.entities && hass.entities[entityId];
  if (ent && ent.area_id) return ent.area_id;
  if (ent && ent.device_id && hass.devices && hass.devices[ent.device_id]) {
    const dev = hass.devices[ent.device_id];
    if (dev && dev.area_id) return dev.area_id;
  }
  return '';
}

function formatAreaName(areaObj) {
  if (!areaObj) return '';
  if (areaObj.area_id === 'all_house' && areaObj.name === 'All House') {
    return 'Toute la maison';
  }
  return areaObj.name || areaObj.area_id || '';
}

function cloneConfig(cfg) {
  try {
    return typeof structuredClone === 'function'
      ? structuredClone(cfg || {})
      : JSON.parse(JSON.stringify(cfg || {}));
  } catch {
    return JSON.parse(JSON.stringify(cfg || {}));
  }
}

function computeInlineRange(granularity, offset) {
  const now = new Date();
  const off = Number(offset) || 0;
  const startOfDay = (d) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

  if (granularity === 'week') {
    const base = startOfDay(now);
    const day = base.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    base.setDate(base.getDate() + diffToMon + off * 7);
    const end = new Date(base);
    end.setDate(base.getDate() + 6);
    return { start: startOfDay(base), end: endOfDay(end) };
  }

  if (granularity === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth() + off, 1, 0, 0, 0, 0);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);
    return { start, end };
  }

  if (granularity === 'year') {
    const year = now.getFullYear() + off;
    return {
      start: new Date(year, 0, 1, 0, 0, 0, 0),
      end: new Date(year, 11, 31, 23, 59, 59, 999),
    };
  }

  const d = startOfDay(now);
  d.setDate(d.getDate() + off);
  return { start: startOfDay(d), end: endOfDay(d) };
}

const CARD_CSS = `
:host {
  display: block;
  color-scheme: light dark;
  font-family: var(--ha-font-family-body, Roboto, system-ui, -apple-system, sans-serif);
  --card-bg: linear-gradient(155deg, #1d2838 0%, #151d2a 55%, #11161f 100%);
  --card-border: rgba(148, 197, 255, 0.16);
  --card-shadow: 0 14px 36px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  --glow-grid: rgba(59, 158, 255, 0.14);
  --glow-solar: rgba(255, 167, 38, 0.09);
  --text-primary: #eef4ff;
  --title-color: #f3f7ff;
  --pill-bg: rgba(255, 255, 255, 0.06);
  --pill-border: rgba(255, 255, 255, 0.11);
  --pill-text: #dce8ff;
  --period-bg: rgba(56, 189, 248, 0.11);
  --period-border: rgba(56, 189, 248, 0.28);
  --period-text: #bae6fd;
  --export-bg: rgba(16, 185, 129, 0.14);
  --export-border: rgba(52, 211, 153, 0.35);
  --export-text: #6ee7b7;
  --idle-src-bg: linear-gradient(160deg, rgba(56, 68, 86, 0.48), rgba(34, 42, 56, 0.66));
  --idle-src-border: rgba(148, 163, 184, 0.26);
  --idle-src-text: rgba(226, 232, 240, 0.85);
  --idle-src-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.07);
  --neutral-tile-bg: linear-gradient(145deg, rgba(41, 49, 64, 0.88), rgba(26, 32, 43, 0.94));
  --neutral-tile-border: rgba(148, 163, 184, 0.42);
  --neutral-tile-shadow: 0 6px 16px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.07);
  --neutral-tile-name: rgba(241, 245, 249, 0.94);
  --neutral-tile-num: #ffffff;
  --neutral-tile-unit: rgba(226, 232, 240, 0.82);
  --neutral-tile-shadow-text: 0 1px 3px rgba(0, 0, 0, 0.8);
  --chevron-color: rgba(203, 213, 225, 0.85);
  --room-tile-bg: #162030;
  --room-tile-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
  --less-bg: rgba(255, 255, 255, 0.05);
  --less-bg-hover: rgba(255, 255, 255, 0.12);
  --less-border: rgba(148, 163, 184, 0.24);
  --less-text: rgba(203, 213, 225, 0.88);
  --less-text-hover: #ffffff;
  --seg-bg: rgba(255, 255, 255, 0.06);
  --seg-border: rgba(255, 255, 255, 0.12);
  --seg-text: rgba(203, 213, 225, 0.82);
  --seg-active-bg: rgba(56, 189, 248, 0.22);
  --seg-active-border: rgba(56, 189, 248, 0.55);
  --seg-active-text: #f0f9ff;
  --focus-ring: light-dark(#0284c7, #7dd3fc);
  color: var(--text-primary);
  -webkit-font-smoothing: antialiased;
}
:host([data-theme="dark"]) {
  color-scheme: dark;
}
:host([data-theme="light"]) {
  color-scheme: light;
  --card-bg: linear-gradient(155deg, #ffffff 0%, #f5f8fc 58%, #edf2f9 100%);
  --card-border: rgba(15, 23, 42, 0.10);
  --card-shadow: 0 8px 26px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  --glow-grid: rgba(59, 158, 255, 0.08);
  --glow-solar: rgba(255, 167, 38, 0.07);
  --text-primary: #0f172a;
  --title-color: #0f172a;
  --pill-bg: rgba(15, 23, 42, 0.05);
  --pill-border: rgba(15, 23, 42, 0.12);
  --pill-text: #1e293b;
  --period-bg: rgba(2, 132, 199, 0.08);
  --period-border: rgba(2, 132, 199, 0.24);
  --period-text: #0369a1;
  --export-bg: rgba(16, 185, 129, 0.12);
  --export-border: rgba(5, 150, 105, 0.28);
  --export-text: #047857;
  --idle-src-bg: linear-gradient(160deg, #f1f5f9, #e2e8f0);
  --idle-src-border: rgba(100, 116, 139, 0.30);
  --idle-src-text: #475569;
  --idle-src-shadow: 0 2px 8px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.8);
  --neutral-tile-bg: linear-gradient(145deg, #f8fafc, #e9eff7);
  --neutral-tile-border: rgba(100, 116, 139, 0.32);
  --neutral-tile-shadow: 0 4px 12px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.85);
  --neutral-tile-name: #334155;
  --neutral-tile-num: #0f172a;
  --neutral-tile-unit: #475569;
  --neutral-tile-shadow-text: none;
  --chevron-color: #475569;
  --room-tile-bg: #1e293b;
  --room-tile-shadow: 0 4px 14px rgba(15, 23, 42, 0.14);
  --less-bg: rgba(15, 23, 42, 0.05);
  --less-bg-hover: rgba(15, 23, 42, 0.10);
  --less-border: rgba(15, 23, 42, 0.16);
  --less-text: #334155;
  --less-text-hover: #0f172a;
  --seg-bg: rgba(15, 23, 42, 0.05);
  --seg-border: rgba(15, 23, 42, 0.12);
  --seg-text: #475569;
  --seg-active-bg: #ffffff;
  --seg-active-border: rgba(2, 132, 199, 0.35);
  --seg-active-text: #0369a1;
  color: var(--text-primary);
}
:host([hidden]),
[hidden],
.view-switch[hidden],
.inline-period-bar[hidden],
.period-today-btn[hidden],
.show-more-tile[hidden],
.room-tile[hidden],
.pill[hidden],
.pill-period[hidden],
.tile-pct[hidden],
.source-sub[hidden],
.show-less-wrap[hidden] {
  display: none !important;
}
*, *::before, *::after {
  box-sizing: border-box;
}

.card {
  position: relative;
  border-radius: 20px;
  padding: 18px 18px 16px;
  color: var(--text-primary);
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  box-shadow: var(--card-shadow);
  backdrop-filter: blur(14px);
  transition: background 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease, color 0.25s ease;
}

.card::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background:
    radial-gradient(circle at 12% 10%, var(--glow-grid), transparent 42%),
    radial-gradient(circle at 86% 14%, var(--glow-solar), transparent 44%);
}

.header {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.live-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #38bdf8;
  box-shadow: 0 0 10px rgba(56, 189, 248, 0.85);
  flex-shrink: 0;
}

.title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: var(--title-color);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.header-pills {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  background: var(--pill-bg);
  border: 1px solid var(--pill-border);
  color: var(--pill-text);
}

.pill-period {
  background: var(--period-bg);
  border-color: var(--period-border);
  color: var(--period-text);
  font-weight: 600;
  transition: opacity 0.2s ease;
}

.pill-period.is-loading,
.inline-period-label.is-loading {
  opacity: 0.55;
}

.pill-export {
  background: var(--export-bg);
  border-color: var(--export-border);
  color: var(--export-text);
}

.view-switch,
.period-gran-group {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 999px;
  background: var(--seg-bg);
  border: 1px solid var(--seg-border);
  gap: 2px;
}

.view-btn,
.gran-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--seg-text);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 999px;
  cursor: pointer;
  line-height: 1.25;
  transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}

.view-btn:hover:not(.is-active),
.gran-btn:hover:not(.is-active) {
  color: var(--pill-text);
}

.view-btn.is-active,
.gran-btn.is-active {
  background: var(--seg-active-bg);
  border-color: var(--seg-active-border);
  color: var(--seg-active-text);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
}

.view-btn:focus-visible,
.gran-btn:focus-visible,
.period-nav-btn:focus-visible,
.period-today-btn:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.inline-period-bar {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 14px;
  padding: 6px 10px;
  border-radius: 14px;
  background: var(--pill-bg);
  border: 1px solid var(--pill-border);
}

.period-nav-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.period-nav-btn,
.period-today-btn {
  appearance: none;
  border: 1px solid var(--seg-border);
  background: var(--seg-bg);
  color: var(--pill-text);
  font: inherit;
  font-size: 0.78rem;
  font-weight: 600;
  border-radius: 999px;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease, opacity 0.2s ease;
}

.period-nav-btn {
  width: 26px;
  height: 26px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95rem;
  line-height: 1;
}

.period-today-btn {
  padding: 3px 9px;
  font-size: 0.72rem;
  background: var(--period-bg);
  border-color: var(--period-border);
  color: var(--period-text);
}

.period-nav-btn:hover:not(:disabled),
.period-today-btn:hover {
  border-color: var(--focus-ring);
}

.period-nav-btn:disabled {
  opacity: 0.35;
  cursor: default;
}

.inline-period-label {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--period-text);
  min-width: 96px;
  text-align: center;
  font-variant-numeric: tabular-nums;
  transition: opacity 0.2s ease;
}

.zero-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 500;
  cursor: pointer;
  user-select: none;
  background: var(--pill-bg);
  border: 1px solid var(--pill-border);
  color: var(--pill-text);
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.zero-toggle:hover {
  border-color: var(--focus-ring);
}

.zero-checkbox {
  margin: 0;
  width: 13px;
  height: 13px;
  accent-color: #38bdf8;
  cursor: pointer;
}

.zero-checkbox:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.flow-stage {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: clamp(110px, 20%, 220px) 1fr clamp(170px, 34%, 340px);
  align-items: stretch;
}

.sources-col {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  transition: height 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}

.source-block {
  position: relative;
  appearance: none;
  font: inherit;
  color: #ffffff;
  text-align: left;
  width: 100%;
  min-height: 92px;
  padding: 12px 12px 11px;
  border-radius: 16px;
  border: 1.5px solid rgba(255, 255, 255, 0.22);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  transition:
    flex 0.55s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.35s ease,
    filter 0.35s ease,
    transform 0.2s ease,
    box-shadow 0.35s ease;
}

.source-block:hover {
  transform: translateY(-1px);
}

.source-block:focus-visible,
.room-tile:focus-visible,
.show-more-tile:focus-visible,
.show-less-btn:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.source-grid {
  background: linear-gradient(180deg, #217ef5 0%, #1757c2 55%, #113e96 100%);
  border-color: #4ca6ff;
  box-shadow:
    0 8px 26px rgba(33, 126, 245, 0.32),
    inset 0 1px 0 rgba(255, 255, 255, 0.26);
}

.source-solar {
  background: linear-gradient(180deg, #ffa726 0%, #f57c00 60%, #d85a00 100%);
  border-color: #ffb74d;
  box-shadow:
    0 8px 24px rgba(245, 124, 0, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.26);
}

.source-block.is-zero {
  background: var(--idle-src-bg);
  border-color: var(--idle-src-border);
  box-shadow: var(--idle-src-shadow);
  color: var(--idle-src-text);
}

.source-head {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.source-name {
  font-size: 0.8rem;
  font-weight: 500;
  opacity: 0.92;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.source-val-row {
  display: flex;
  align-items: baseline;
  gap: 3px;
  font-variant-numeric: tabular-nums;
}

.source-num {
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.source-unit {
  font-size: 0.72rem;
  font-weight: 600;
  opacity: 0.78;
}

.source-foot {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 6px;
  margin-top: 8px;
}

.source-foot-left {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 1px;
}

.source-subtitle {
  font-size: 0.72rem;
  font-weight: 500;
  opacity: 0.72;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.source-sub {
  font-size: 0.68rem;
  color: #a7f3d0;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.source-solar .source-sub {
  color: #fef3c7;
}

.source-icon {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  opacity: 0.95;
}

.sankey-col {
  position: relative;
  min-width: 44px;
  overflow: visible;
  pointer-events: none;
}

.sankey-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
  pointer-events: none;
}

.sankey-path {
  transition: opacity 0.2s ease;
}

.sankey-svg.has-hover .sankey-path {
  opacity: 0.20;
}

.sankey-svg.has-hover .sankey-path.is-highlighted {
  opacity: 1;
}

.rooms-col {
  position: relative;
  min-width: 0;
}

.rooms-track {
  position: relative;
  width: 100%;
  transition: height 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}

.room-tile,
.show-more-tile {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: ${TILE_HEIGHT}px;
  border-radius: 14px;
  padding: 6px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: #f8fbff;
  font: inherit;
  text-align: left;
  overflow: hidden;
  border: 1.5px solid color-mix(in srgb, var(--accent, #38bdf8) 82%, rgba(255, 255, 255, 0.15));
  background-color: var(--room-tile-bg);
  box-shadow:
    var(--room-tile-shadow),
    0 0 12px color-mix(in srgb, var(--accent, #38bdf8) 26%, transparent),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
  transition:
    transform 0.55s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.35s ease,
    border-color 0.3s ease,
    box-shadow 0.3s ease;
  will-change: transform;
}

button.room-tile,
button.show-more-tile {
  appearance: none;
  cursor: pointer;
}

button.room-tile:hover,
button.show-more-tile:hover {
  border-color: color-mix(in srgb, var(--accent, #38bdf8) 95%, #ffffff 15%);
  box-shadow:
    var(--room-tile-shadow),
    0 0 16px color-mix(in srgb, var(--accent, #38bdf8) 38%, transparent);
}

.room-tile.is-unknown {
  background: var(--neutral-tile-bg);
  border-color: var(--neutral-tile-border);
  box-shadow: var(--neutral-tile-shadow);
}

.room-tile.is-unknown .tile-name,
.show-more-tile .tile-name {
  color: var(--neutral-tile-name);
  text-shadow: var(--neutral-tile-shadow-text);
}

.room-tile.is-unknown .tile-num,
.show-more-tile .tile-num {
  color: var(--neutral-tile-num);
  text-shadow: var(--neutral-tile-shadow-text);
}

.room-tile.is-unknown .tile-unit,
.show-more-tile .tile-unit {
  color: var(--neutral-tile-unit);
  text-shadow: var(--neutral-tile-shadow-text);
}

.room-tile.is-idle:not(.is-unknown):not(.is-hidden) {
  opacity: 0.78;
}

.room-tile.is-hidden {
  opacity: 0 !important;
  visibility: hidden;
  pointer-events: none;
}

.tile-bg {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  transform: scale(1.04);
  z-index: 0;
}

.tile-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(10, 14, 22, 0.84) 0%,
    rgba(10, 14, 22, 0.52) 55%,
    rgba(10, 14, 22, 0.24) 100%
  );
  z-index: 1;
}

.tile-content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  gap: 2px;
  flex: 1;
}

.tile-name {
  font-size: 0.78rem;
  font-weight: 500;
  color: rgba(241, 245, 249, 0.94);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tile-val-row {
  display: flex;
  align-items: baseline;
  gap: 3px;
  font-variant-numeric: tabular-nums;
}

.tile-num {
  font-size: 1rem;
  font-weight: 700;
  color: #ffffff;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);
  line-height: 1.1;
}

.tile-unit {
  font-size: 0.7rem;
  font-weight: 600;
  color: rgba(226, 232, 240, 0.82);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
}

.tile-sub {
  font-size: 0.68rem;
  font-weight: 500;
  color: rgba(203, 213, 225, 0.78);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-left: 3px;
}

.tile-pct {
  font-size: 0.68rem;
  font-weight: 600;
  color: rgba(186, 230, 253, 0.88);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
  white-space: nowrap;
  margin-left: 4px;
}

.room-tile.is-unknown .tile-pct,
.show-more-tile .tile-pct {
  color: var(--neutral-tile-unit);
  text-shadow: var(--neutral-tile-shadow-text);
}

.tile-icon-badge {
  position: relative;
  z-index: 2;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: rgba(10, 14, 22, 0.56);
  border: 1px solid color-mix(in srgb, var(--accent, #38bdf8) 55%, rgba(255, 255, 255, 0.2));
  color: #f8fbff;
  --mdc-icon-size: 17px;
  backdrop-filter: blur(4px);
}

.tile-icon-badge ha-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
}

.show-more-tile {
  --accent: #64748b;
  background: var(--neutral-tile-bg);
  border-color: var(--neutral-tile-border);
  box-shadow: var(--neutral-tile-shadow);
}

.show-more-chevron {
  position: relative;
  z-index: 2;
  width: 16px;
  height: 16px;
  color: var(--chevron-color);
  align-self: flex-start;
  margin-top: 2px;
  flex-shrink: 0;
}

.show-less-wrap {
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.show-less-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: inherit;
  font-size: 0.78rem;
  font-weight: 500;
  color: var(--less-text);
  background: var(--less-bg);
  border: 1px solid var(--less-border);
  border-radius: 999px;
  padding: 5px 12px;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.show-less-btn:hover {
  background: var(--less-bg-hover);
  color: var(--less-text-hover);
}

@media (max-width: 520px) {
  .card {
    padding: 14px 12px;
  }
  .flow-stage {
    grid-template-columns: clamp(92px, 28%, 135px) 1fr clamp(132px, 38%, 185px);
  }
  .source-block {
    padding: 10px 9px;
    min-height: 82px;
  }
  .source-num {
    font-size: 1rem;
  }
  .tile-name {
    font-size: 0.74rem;
  }
  .tile-num {
    font-size: 0.92rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sources-col,
  .source-block,
  .rooms-track,
  .room-tile,
  .show-more-tile {
    transition: none;
  }
}
`;

let sharedSheet = null;
if (typeof CSSStyleSheet !== 'undefined' && 'replaceSync' in CSSStyleSheet.prototype) {
  sharedSheet = new CSSStyleSheet();
  sharedSheet.replaceSync(CARD_CSS);
}

const CARD_TEMPLATE = document.createElement('template');
CARD_TEMPLATE.innerHTML = `
  <div class="card">
    <div class="header">
      <div class="title-wrap">
        <span class="live-dot" aria-hidden="true"></span>
        <h3 class="title"></h3>
      </div>
      <div class="header-pills">
        <span class="pill pill-period"></span>
        <div class="view-switch" role="group" aria-label="Mode d'affichage" hidden>
          <button type="button" class="view-btn" data-view="rooms" aria-pressed="true">Pièces</button>
          <button type="button" class="view-btn" data-view="devices" aria-pressed="false">Appareils</button>
        </div>
        <label class="zero-toggle" title="Afficher les éléments à 0 kWh">
          <input type="checkbox" class="zero-checkbox" checked />
          <span>Afficher 0 kWh</span>
        </label>
        <span class="pill pill-export" hidden></span>
        <span class="pill pill-total">0 kWh</span>
      </div>
    </div>

    <div class="inline-period-bar" hidden>
      <div class="period-gran-group" role="group" aria-label="Granularité de la période">
        <button type="button" class="gran-btn is-active" data-granularity="day" aria-pressed="true">Jour</button>
        <button type="button" class="gran-btn" data-granularity="week" aria-pressed="false">Semaine</button>
        <button type="button" class="gran-btn" data-granularity="month" aria-pressed="false">Mois</button>
        <button type="button" class="gran-btn" data-granularity="year" aria-pressed="false">Année</button>
      </div>
      <div class="period-nav-group">
        <button type="button" class="period-nav-btn" data-nav="prev" aria-label="Période précédente" title="Période précédente">‹</button>
        <span class="inline-period-label"></span>
        <button type="button" class="period-nav-btn" data-nav="next" aria-label="Période suivante" title="Période suivante">›</button>
        <button type="button" class="period-today-btn" hidden>Actuel</button>
      </div>
    </div>

    <div class="flow-stage">
      <div class="sources-col">
        <button type="button" class="source-block source-grid">
          <div class="source-head">
            <span class="source-name">Réseau</span>
            <div class="source-val-row">
              <span class="source-num">0</span>
              <span class="source-unit">kWh</span>
            </div>
          </div>
          <div class="source-foot">
            <div class="source-foot-left">
              <span class="source-subtitle"></span>
              <span class="source-sub" hidden></span>
            </div>
            <svg class="source-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 2v20M7 6h10l-3 4H10L7 6Zm-2 7h14l-4 5H9l-4-5Z"/>
            </svg>
          </div>
        </button>

        <button type="button" class="source-block source-solar is-zero">
          <div class="source-head">
            <span class="source-name">Solaire</span>
            <div class="source-val-row">
              <span class="source-num">0</span>
              <span class="source-unit">kWh</span>
            </div>
          </div>
          <div class="source-foot">
            <div class="source-foot-left">
              <span class="source-subtitle"></span>
              <span class="source-sub" hidden></span>
            </div>
            <svg class="source-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="11" rx="1.5"/>
              <path d="M3 10.5h18M9 5v11M15 5v11M12 16v4M8 20h8"/>
            </svg>
          </div>
        </button>
      </div>

      <div class="sankey-col" aria-hidden="true">
        <svg class="sankey-svg"></svg>
      </div>

      <div class="rooms-col">
        <div class="rooms-track"></div>
      </div>
    </div>

    <div class="show-less-wrap" hidden>
      <button type="button" class="show-less-btn">
        <span>Afficher moins</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m18 15-6-6-6 6"/>
        </svg>
      </button>
    </div>
  </div>
`;

function formatEnergyParts(wh) {
  const abs = Math.abs(wh);
  if (abs < 0.5) {
    return { num: '0', unit: 'kWh' };
  }
  if (abs < 10) {
    return { num: String(Math.round(wh)), unit: 'Wh' };
  }
  if (abs < 100000) {
    return { num: (wh / 1000).toFixed(2), unit: 'kWh' };
  }
  if (abs < 1000000) {
    return { num: (wh / 1000).toFixed(1), unit: 'kWh' };
  }
  return { num: String(Math.round(wh / 1000)), unit: 'kWh' };
}

function formatEnergy(wh) {
  const { num, unit } = formatEnergyParts(wh);
  return `${num} ${unit}`;
}

function chooseStatsPeriod(start, end) {
  const diffDays = Math.floor((end.getTime() - start.getTime()) / 86400000);
  if (diffDays > 35 && start.getDate() === 1) return 'month';
  if (diffDays > 2) return 'day';
  return 'hour';
}

function formatPeriodLabel(start, end) {
  if (!(start instanceof Date)) return '';
  const e = end instanceof Date ? end : start;
  const sameYear = start.getFullYear() === e.getFullYear();
  const sameMonth = sameYear && start.getMonth() === e.getMonth();
  const sameDay = sameMonth && start.getDate() === e.getDate();

  if (sameDay) {
    return start.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  if (
    sameYear &&
    start.getMonth() === 0 &&
    start.getDate() === 1 &&
    e.getMonth() === 11 &&
    e.getDate() === 31
  ) {
    return String(start.getFullYear());
  }

  const lastDayOfMonth = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  if (sameMonth && start.getDate() === 1 && e.getDate() === lastDayOfMonth) {
    const raw = start.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }

  const startStr = start.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  const endStr = e.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `${startStr} – ${endStr}`;
}

function extractStatEnergyWh(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return 0;
  let changeSum = 0;
  let hasChange = false;
  for (const row of rows) {
    if (row && row.change !== null && row.change !== undefined) {
      const n = Number(row.change);
      if (Number.isFinite(n)) {
        changeSum += n;
        hasChange = true;
      }
    }
  }
  if (hasChange) {
    return Math.max(0, changeSum);
  }

  let firstSum = null;
  let lastSum = null;
  for (const row of rows) {
    if (row && row.sum !== null && row.sum !== undefined) {
      const n = Number(row.sum);
      if (Number.isFinite(n)) {
        if (firstSum === null) firstSum = n;
        lastSum = n;
      }
    }
  }
  if (firstSum === null || lastSum === null) return 0;
  return Math.max(0, lastSum - firstSum);
}

class ShellyLikeEnergyFlowCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    if (sharedSheet && 'adoptedStyleSheets' in this.shadowRoot) {
      this.shadowRoot.adoptedStyleSheets = [sharedSheet];
    } else {
      const styleEl = document.createElement('style');
      styleEl.textContent = CARD_CSS;
      this.shadowRoot.appendChild(styleEl);
    }
    this.shadowRoot.appendChild(CARD_TEMPLATE.content.cloneNode(true));

    this._config = {};
    this._hass = null;
    this._expanded = false;
    this._tileNodes = new Map();
    this._showMoreNode = null;
    this._rafId = null;
    this._animUntil = 0;
    this._settledNeedsDraw = false;
    this._hoveredTarget = null;
    this._hoveredSource = null;
    this._resizeObserver = null;
    this._lastRenderSignature = '';
    this._resolvedMetaSig = '';
    this._showZero = true;
    this._rawRooms = [];
    this._rawDevices = [];
    this._roomItems = [];
    this._deviceItems = [];
    this._hasBothViews = false;
    this._viewMode = 'rooms';
    this._isDark = true;

    this._energyColl = null;
    this._unsubEnergy = null;
    this._collPollTimer = null;
    this._collPollCount = 0;
    this._refreshTimer = null;
    this._rangeStart = null;
    this._rangeEnd = null;
    this._statsWh = {};
    this._lastFetchedRangeKey = '';
    this._fetchSeq = 0;

    this._inlineGranularity = 'day';
    this._inlineOffset = 0;
    this._lastPeriodConfigKey = '';

    this._mediaDark =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    this._onMediaChange = () => this._syncTheme();
    this._reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this._els = {
      title: this.shadowRoot.querySelector('.title'),
      periodPill: this.shadowRoot.querySelector('.pill-period'),
      viewSwitch: this.shadowRoot.querySelector('.view-switch'),
      roomsViewBtn: this.shadowRoot.querySelector('.view-btn[data-view="rooms"]'),
      devicesViewBtn: this.shadowRoot.querySelector('.view-btn[data-view="devices"]'),
      zeroCheckbox: this.shadowRoot.querySelector('.zero-checkbox'),
      exportPill: this.shadowRoot.querySelector('.pill-export'),
      totalPill: this.shadowRoot.querySelector('.pill-total'),
      inlinePeriodBar: this.shadowRoot.querySelector('.inline-period-bar'),
      granBtns: Array.from(this.shadowRoot.querySelectorAll('.gran-btn')),
      prevPeriodBtn: this.shadowRoot.querySelector('.period-nav-btn[data-nav="prev"]'),
      nextPeriodBtn: this.shadowRoot.querySelector('.period-nav-btn[data-nav="next"]'),
      inlinePeriodLabel: this.shadowRoot.querySelector('.inline-period-label'),
      todayPeriodBtn: this.shadowRoot.querySelector('.period-today-btn'),
      sourcesCol: this.shadowRoot.querySelector('.sources-col'),
      gridBtn: this.shadowRoot.querySelector('.source-grid'),
      gridName: this.shadowRoot.querySelector('.source-grid .source-name'),
      gridNum: this.shadowRoot.querySelector('.source-grid .source-num'),
      gridUnit: this.shadowRoot.querySelector('.source-grid .source-unit'),
      gridSubtitle: this.shadowRoot.querySelector('.source-grid .source-subtitle'),
      gridSub: this.shadowRoot.querySelector('.source-grid .source-sub'),
      solarBtn: this.shadowRoot.querySelector('.source-solar'),
      solarName: this.shadowRoot.querySelector('.source-solar .source-name'),
      solarNum: this.shadowRoot.querySelector('.source-solar .source-num'),
      solarUnit: this.shadowRoot.querySelector('.source-solar .source-unit'),
      solarSubtitle: this.shadowRoot.querySelector('.source-solar .source-subtitle'),
      solarSub: this.shadowRoot.querySelector('.source-solar .source-sub'),
      sankeyCol: this.shadowRoot.querySelector('.sankey-col'),
      svg: this.shadowRoot.querySelector('.sankey-svg'),
      roomsTrack: this.shadowRoot.querySelector('.rooms-track'),
      showLessWrap: this.shadowRoot.querySelector('.show-less-wrap'),
      showLessBtn: this.shadowRoot.querySelector('.show-less-btn'),
    };

    this._els.gridBtn.addEventListener('click', () => {
      if (this._config.grid_entity) {
        this._openMoreInfo(this._config.grid_entity);
      }
    });
    this._els.gridBtn.addEventListener('pointerenter', () => this._setHoverSource('grid'));
    this._els.gridBtn.addEventListener('pointerleave', () => this._setHoverSource(null));

    this._els.solarBtn.addEventListener('click', () => {
      const solarIds = this._getSolarEntities();
      if (solarIds.length > 0) {
        this._openMoreInfo(solarIds[0]);
      }
    });
    this._els.solarBtn.addEventListener('pointerenter', () => this._setHoverSource('solar'));
    this._els.solarBtn.addEventListener('pointerleave', () => this._setHoverSource(null));

    this._els.showLessBtn.addEventListener('click', () => {
      this._expanded = false;
      this._triggerAnim();
      this._updateView(true);
    });
    this._els.zeroCheckbox.addEventListener('change', () => {
      this._showZero = this._els.zeroCheckbox.checked;
      try {
        localStorage.setItem(this._storageKey(), this._showZero ? '1' : '0');
      } catch {
        // Ignore storage errors in restricted contexts
      }
      this._triggerAnim();
      this._updateView(true);
    });
    this._els.roomsViewBtn.addEventListener('click', () => {
      this._setViewMode('rooms');
    });
    this._els.devicesViewBtn.addEventListener('click', () => {
      this._setViewMode('devices');
    });

    for (const btn of this._els.granBtns) {
      btn.addEventListener('click', () => {
        const g = btn.dataset.granularity;
        if (!g || g === this._inlineGranularity) return;
        this._inlineGranularity = g;
        this._inlineOffset = 0;
        this._applyInlinePeriod();
      });
    }
    this._els.prevPeriodBtn.addEventListener('click', () => {
      this._inlineOffset -= 1;
      this._applyInlinePeriod();
    });
    this._els.nextPeriodBtn.addEventListener('click', () => {
      if (this._inlineOffset >= 0) return;
      this._inlineOffset += 1;
      this._applyInlinePeriod();
    });
    this._els.todayPeriodBtn.addEventListener('click', () => {
      this._inlineOffset = 0;
      this._applyInlinePeriod();
    });
  }

  static getConfigElement() {
    return document.createElement('shelly-like-energy-flow-card-editor');
  }

  static getStubConfig() {
    return {
      rooms_title: 'Énergie par pièce',
      devices_title: 'Énergie par appareil',
      grid_entity: 'sensor.grid_energy',
      grid_return_entity: '',
      solar_entities: [],
      period_selector_mode: 'page',
      default_period: 'day',
      collapsed_count: 5,
      devices: [],
    };
  }

  getCardSize() {
    return this._expanded ? 11 : 7;
  }

  getGridOptions() {
    return {
      columns: 'full',
      min_columns: 6,
      rows: 'auto',
    };
  }

  setConfig(config) {
    if (!config || !config.grid_entity) {
      throw new Error('shelly-like-energy-flow-card: grid_entity is required.');
    }
    const rawRooms = Array.isArray(config.rooms)
      ? config.rooms
      : !Array.isArray(config.devices) && Array.isArray(config.items)
        ? config.items
        : [];
    const rawDevices = Array.isArray(config.devices) ? config.devices : [];

    this._rawRooms = rawRooms;
    this._rawDevices = rawDevices;

    this._config = {
      theme: 'auto',
      collection_key: '',
      period_selector_mode: 'page',
      default_period: 'day',
      grid_return_entity: '',
      grid_name: 'Réseau',
      grid_subtitle: 'Compteur réseau',
      solar_name: 'Solaire',
      solar_subtitle: 'Prises PV',
      collapsed_count: 5,
      show_unknown: true,
      unknown_name: 'Inconnu',
      unknown_color: '#64748b',
      default_view: 'rooms',
      rooms_label: 'Pièces',
      devices_label: 'Appareils',
      ...config,
      title: config.title || '',
      rooms_title: config.rooms_title || '',
      devices_title: config.devices_title || '',
    };

    this._resolvedMetaSig = '';
    this._resolveCollections();

    let viewMode = this._roomItems.length > 0 ? 'rooms' : 'devices';
    if (this._hasBothViews) {
      viewMode = config.default_view === 'devices' ? 'devices' : 'rooms';
      try {
        const savedView = localStorage.getItem(this._viewStorageKey());
        if (savedView === 'rooms' || savedView === 'devices') {
          viewMode = savedView;
        }
      } catch {
        // Ignore storage errors
      }
    }
    this._viewMode = viewMode;

    this._els.gridName.textContent = this._config.grid_name;
    this._els.gridSubtitle.textContent = this._config.grid_subtitle || '';
    this._els.solarName.textContent = this._config.solar_name;
    this._els.solarSubtitle.textContent = this._config.solar_subtitle || '';

    let showZero = config.show_zero !== false;
    try {
      const saved = localStorage.getItem(this._storageKey());
      if (saved === '0' || saved === '1') {
        showZero = saved === '1';
      }
    } catch {
      // Ignore storage errors
    }
    this._showZero = showZero;
    this._els.zeroCheckbox.checked = showZero;

    this._syncViewSwitchUI();
    this._rebuildTilePool();
    this._lastRenderSignature = '';
    this._lastFetchedRangeKey = '';
    this._syncTheme();
    this._triggerAnim();

    const mode = this._config.period_selector_mode === 'inline' ? 'inline' : 'page';
    const defP = ['day', 'week', 'month', 'year'].includes(this._config.default_period)
      ? this._config.default_period
      : 'day';
    const periodCfgKey = `${mode}|${defP}|${this._config.collection_key || ''}`;
    const resetInline = periodCfgKey !== this._lastPeriodConfigKey;
    this._lastPeriodConfigKey = periodCfgKey;

    this._applyPeriodSelectorMode(resetInline);
    this._updateView(true);
  }

  set hass(hass) {
    const firstHass = !this._hass;
    this._hass = hass;
    const metaChanged = this._resolveCollections();
    if (metaChanged) {
      this._syncViewSwitchUI();
      this._rebuildTilePool();
      this._lastRenderSignature = '';
      this._lastFetchedRangeKey = '';
    }
    this._syncTheme();
    if (this._config.period_selector_mode !== 'inline') {
      this._attachEnergyCollection();
    } else if (firstHass || metaChanged) {
      this._fetchStatistics(metaChanged);
    }
    if (firstHass || metaChanged) {
      this._updateView(true);
    }
  }

  connectedCallback() {
    if (!this._resizeObserver && typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => {
        this._redrawSankey();
      });
      this._resizeObserver.observe(this._els.sankeyCol);
      this._resizeObserver.observe(this._els.roomsTrack);
    }
    if (this._mediaDark && this._mediaDark.addEventListener) {
      this._mediaDark.addEventListener('change', this._onMediaChange);
    }
    if (!this._refreshTimer) {
      this._refreshTimer = setInterval(() => {
        if (
          !document.hidden &&
          this._rangeEnd &&
          this._rangeEnd.getTime() >= Date.now() - 3600000
        ) {
          this._fetchStatistics(true);
        }
      }, 300000);
    }
    this._syncTheme();
    this._applyPeriodSelectorMode(false);
    this._updateView(true);
    this._redrawSankey();
    this._triggerAnim();
  }

  disconnectedCallback() {
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this._mediaDark && this._mediaDark.removeEventListener) {
      this._mediaDark.removeEventListener('change', this._onMediaChange);
    }
    this._detachEnergyCollection();
    if (this._refreshTimer) {
      clearInterval(this._refreshTimer);
      this._refreshTimer = null;
    }
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _resolveCollections() {
    const areas = (this._hass && this._hass.areas) || {};
    const states = (this._hass && this._hass.states) || {};

    const resolvedDevices = this._rawDevices.map((d, idx) => {
      const entityList = Array.isArray(d.entities)
        ? d.entities.filter(Boolean)
        : d.entity
          ? [d.entity]
          : [];
      const entityId = d.entity || entityList[0] || '';
      const areaId = resolveEntityAreaId(this._hass, entityId, d.area || '');
      const areaObj = areaId && areas[areaId] ? areas[areaId] : null;
      const areaName = formatAreaName(areaObj);
      const stateObj = entityId && states[entityId] ? states[entityId] : null;
      const attrs = (stateObj && stateObj.attributes) || {};

      return {
        ...d,
        id:
          d.id ||
          (entityId ? slugifyId(entityId.replace(/^sensor\./, '')) : `device_${idx}`),
        name:
          d.name ||
          cleanEnergySensorName(attrs.friendly_name) ||
          entityId ||
          `Appareil ${idx + 1}`,
        subtitle: d.subtitle || areaName || '',
        icon: d.icon || attrs.icon || 'mdi:flash',
        color: d.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
        image: d.image || (areaObj && areaObj.picture) || '',
        area: areaId,
        entity: d.entity || '',
        entities: entityList,
        subtract_entities: Array.isArray(d.subtract_entities)
          ? d.subtract_entities.filter(Boolean)
          : undefined,
      };
    });

    let resolvedRooms = [];
    if (this._rawRooms.length > 0) {
      resolvedRooms = this._rawRooms.map((r, idx) => {
        const areaId = r.area || '';
        const areaObj = areaId && areas[areaId] ? areas[areaId] : null;
        return {
          ...r,
          id: r.id || `room_${idx}`,
          name: r.name || formatAreaName(areaObj) || `Pièce ${idx + 1}`,
          color: r.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
          image: r.image || (areaObj && areaObj.picture) || '',
        };
      });
    } else if (resolvedDevices.length > 0) {
      const groups = new Map();
      resolvedDevices.forEach((dev) => {
        const groupKey =
          dev.area ||
          (dev.subtitle ? `sub:${dev.subtitle.toLowerCase()}` : '__other__');
        if (!groups.has(groupKey)) {
          groups.set(groupKey, []);
        }
        groups.get(groupKey).push(dev);
      });

      let groupIdx = 0;
      for (const [groupKey, list] of groups.entries()) {
        const firstDev = list[0];
        const areaId = firstDev.area || '';
        const areaObj = areaId && areas[areaId] ? areas[areaId] : null;
        const entitySet = new Set();
        const subSet = new Set();

        for (const dev of list) {
          for (const eid of dev.entities) {
            if (eid) entitySet.add(eid);
          }
          if (Array.isArray(dev.subtract_entities)) {
            for (const seid of dev.subtract_entities) {
              if (seid) subSet.add(seid);
            }
          }
        }

        const roomEntry = {
          id: groupKey,
          name: formatAreaName(areaObj) || firstDev.subtitle || 'Autres',
          image: (areaObj && areaObj.picture) || firstDev.image || '',
          color: firstDev.color || DEFAULT_COLORS[groupIdx % DEFAULT_COLORS.length],
          entities: Array.from(entitySet),
        };
        if (subSet.size > 0) {
          roomEntry.subtract_entities = Array.from(subSet);
        }
        resolvedRooms.push(roomEntry);
        groupIdx += 1;
      }
    }

    this._deviceItems = resolvedDevices;
    this._roomItems = resolvedRooms;
    this._hasBothViews = resolvedRooms.length > 0 && resolvedDevices.length > 0;

    if (!this._hasBothViews) {
      this._viewMode = resolvedRooms.length > 0 ? 'rooms' : 'devices';
    }

    const sig = [
      resolvedRooms
        .map(
          (r) =>
            `${r.id}|${r.name}|${r.image || ''}|${r.color}|${(r.entities || (r.entity ? [r.entity] : [])).join(',')}`
        )
        .join(';'),
      resolvedDevices
        .map(
          (d) =>
            `${d.id}|${d.name}|${d.image || ''}|${d.color}|${d.subtitle || ''}|${d.icon || ''}|${d.entities.join(',')}`
        )
        .join(';'),
      String(this._config.show_unknown !== false),
      String(this._config.unknown_name || ''),
      String(this._config.unknown_color || ''),
    ].join('||');

    if (sig === this._resolvedMetaSig) {
      return false;
    }
    this._resolvedMetaSig = sig;
    return true;
  }

  _storageBaseKey() {
    const label =
      (this._config && (this._config.title || this._config.rooms_title || this._config.devices_title)) ||
      'card';
    return `${label}:${this._roomItems.length}:${this._deviceItems.length}`;
  }

  _storageKey() {
    return `shelly_energy_flow_period_show_zero:${this._storageBaseKey()}`;
  }

  _viewStorageKey() {
    return `shelly_energy_flow_period_view_mode:${this._storageBaseKey()}`;
  }

  _activeItems() {
    return this._viewMode === 'devices' ? this._deviceItems : this._roomItems;
  }

  _syncViewSwitchUI() {
    if (!this._els.viewSwitch) return;
    this._els.viewSwitch.hidden = !this._hasBothViews;
    this._els.roomsViewBtn.textContent = this._config.rooms_label || 'Pièces';
    this._els.devicesViewBtn.textContent = this._config.devices_label || 'Appareils';

    const isDevices = this._viewMode === 'devices';
    this._els.roomsViewBtn.classList.toggle('is-active', !isDevices);
    this._els.roomsViewBtn.setAttribute('aria-pressed', String(!isDevices));
    this._els.devicesViewBtn.classList.toggle('is-active', isDevices);
    this._els.devicesViewBtn.setAttribute('aria-pressed', String(isDevices));

    const activeTitle = isDevices
      ? this._config.devices_title || this._config.title || 'Énergie par appareil'
      : this._config.rooms_title || this._config.title || 'Énergie par pièce';
    this._els.title.textContent = activeTitle;
  }

  _setViewMode(mode) {
    if (!this._hasBothViews) return;
    if (mode !== 'rooms' && mode !== 'devices') return;
    if (mode === this._viewMode) return;
    this._viewMode = mode;
    try {
      localStorage.setItem(this._viewStorageKey(), mode);
    } catch {
      // Ignore storage errors
    }
    this._syncViewSwitchUI();
    this._hoveredTarget = null;
    this._hoveredSource = null;
    this._rebuildTilePool();
    this._lastRenderSignature = '';
    this._triggerAnim();
    this._updateView(true);
  }

  _syncTheme() {
    const pref = this._config && this._config.theme ? String(this._config.theme).toLowerCase() : 'auto';
    let mode;
    if (pref === 'dark' || pref === 'light') {
      mode = pref;
    } else if (this._hass && this._hass.themes && typeof this._hass.themes.darkMode === 'boolean') {
      mode = this._hass.themes.darkMode ? 'dark' : 'light';
    } else {
      mode = this._mediaDark && !this._mediaDark.matches ? 'light' : 'dark';
    }

    const nextDark = mode === 'dark';
    const changed = this.dataset.theme !== mode || this._isDark !== nextDark;
    this.dataset.theme = mode;
    this._isDark = nextDark;
    if (changed && this._latestFlowData) {
      this._redrawSankey();
    }
  }

  _triggerAnim() {
    this._animUntil = performance.now() + 650;
    this._settledNeedsDraw = true;
    this._ensureAnimLoop();
  }

  _ensureAnimLoop() {
    if (this._rafId !== null) return;
    const tick = (now) => {
      if (document.hidden) {
        this._rafId = null;
        return;
      }
      if (now < this._animUntil) {
        this._redrawSankey();
        this._rafId = requestAnimationFrame(tick);
      } else if (this._settledNeedsDraw) {
        this._settledNeedsDraw = false;
        this._redrawSankey();
        this._rafId = null;
      } else {
        this._rafId = null;
      }
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _setHoverTarget(id) {
    if (this._hoveredTarget === id) return;
    this._hoveredTarget = id;
    this._applyHoverState();
  }

  _setHoverSource(id) {
    if (this._hoveredSource === id) return;
    this._hoveredSource = id;
    this._applyHoverState();
  }

  _applyHoverState() {
    const svg = this._els.svg;
    if (!svg) return;
    const hasHover = Boolean(this._hoveredTarget || this._hoveredSource);
    svg.classList.toggle('has-hover', hasHover);
    const paths = svg.querySelectorAll('.sankey-path');
    for (const path of paths) {
      const match =
        (this._hoveredTarget && path.dataset.targetId === this._hoveredTarget) ||
        (this._hoveredSource && path.dataset.sourceId === this._hoveredSource);
      path.classList.toggle('is-highlighted', Boolean(match));
    }
  }

  _detachEnergyCollection() {
    if (this._unsubEnergy) {
      this._unsubEnergy();
      this._unsubEnergy = null;
    }
    this._energyColl = null;
    if (this._collPollTimer) {
      clearInterval(this._collPollTimer);
      this._collPollTimer = null;
    }
  }

  _syncInlinePeriodUI() {
    for (const btn of this._els.granBtns) {
      const active = btn.dataset.granularity === this._inlineGranularity;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    this._els.nextPeriodBtn.disabled = this._inlineOffset >= 0;
    this._els.todayPeriodBtn.hidden = this._inlineOffset === 0;
    if (this._rangeStart && this._rangeEnd) {
      this._els.inlinePeriodLabel.textContent = formatPeriodLabel(this._rangeStart, this._rangeEnd);
    }
  }

  _applyInlinePeriod() {
    const { start, end } = computeInlineRange(this._inlineGranularity, this._inlineOffset);
    this._setDateRange(start, end);
    this._syncInlinePeriodUI();
  }

  _applyPeriodSelectorMode(resetInline = false) {
    const isInline = this._config.period_selector_mode === 'inline';
    if (this._els.inlinePeriodBar) {
      this._els.inlinePeriodBar.hidden = !isInline;
    }

    if (isInline) {
      this._detachEnergyCollection();
      if (this._els.periodPill) {
        this._els.periodPill.hidden = true;
      }
      if (resetInline || !this._rangeStart || !this._rangeEnd) {
        const defP = this._config.default_period;
        this._inlineGranularity = ['day', 'week', 'month', 'year'].includes(defP) ? defP : 'day';
        this._inlineOffset = 0;
      }
      this._applyInlinePeriod();
    } else {
      if (this._hass) {
        this._attachEnergyCollection();
      }
      if (this._els.periodPill) {
        this._els.periodPill.hidden = !(this._rangeStart && this._rangeEnd);
      }
    }
  }

  _getCollectionKeys() {
    const keys = [];
    if (this._config && this._config.collection_key) {
      keys.push(`_${this._config.collection_key}`);
    }
    if (this._hass && this._hass.panelUrl) {
      keys.push(`_energy_${this._hass.panelUrl}`);
    }
    if (!keys.includes('_energy')) {
      keys.push('_energy');
    }
    return keys;
  }

  _findEnergyCollection() {
    const conn = this._hass && this._hass.connection;
    if (!conn || typeof conn !== 'object') return null;
    for (const k of this._getCollectionKeys()) {
      const candidate = conn[k];
      if (candidate && typeof candidate === 'object') {
        return candidate;
      }
    }
    return null;
  }

  _getDefaultPeriod() {
    let periodName = 'today';
    try {
      for (const k of this._getCollectionKeys()) {
        const raw = localStorage.getItem(`energy-default-period-${k}`);
        const normalized = raw ? raw.replace(/^this_/, '') : '';
        if (
          normalized === 'today' ||
          normalized === 'yesterday' ||
          normalized === 'week' ||
          normalized === 'month' ||
          normalized === 'year'
        ) {
          periodName = normalized;
          break;
        }
      }
    } catch {
      // Ignore storage errors
    }

    const now = new Date();
    if (periodName === 'today' && now.getHours() === 0) {
      periodName = 'yesterday';
    }

    const endOfDay = (d) =>
      new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
    const startOfDay = (d) =>
      new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);

    if (periodName === 'yesterday') {
      const y = new Date(now);
      y.setDate(now.getDate() - 1);
      return { start: startOfDay(y), end: endOfDay(y) };
    }
    if (periodName === 'week') {
      const w = startOfDay(now);
      const day = w.getDay();
      const diff = day === 0 ? -6 : 1 - day;
      w.setDate(w.getDate() + diff);
      return { start: w, end: endOfDay(now) };
    }
    if (periodName === 'month') {
      return {
        start: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
        end: endOfDay(now),
      };
    }
    if (periodName === 'year') {
      return {
        start: new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0),
        end: endOfDay(now),
      };
    }
    return { start: startOfDay(now), end: endOfDay(now) };
  }

  _attachEnergyCollection() {
    if (this._config.period_selector_mode === 'inline') return;
    if (!this._hass || !this._hass.connection) return;
    const coll = this._findEnergyCollection();

    if (coll && coll !== this._energyColl) {
      this._detachEnergyCollection();
      this._energyColl = coll;
      if (typeof coll.subscribe === 'function') {
        this._unsubEnergy = coll.subscribe((energyData) => {
          this._onEnergyCollectionUpdate(energyData, coll);
        });
      }
      if (coll.start instanceof Date) {
        this._onEnergyCollectionUpdate(coll.state, coll);
      }
      return;
    }

    if (coll && coll === this._energyColl) {
      if (coll.start instanceof Date) {
        const end =
          coll.end instanceof Date
            ? coll.end
            : new Date(
                coll.start.getFullYear(),
                coll.start.getMonth(),
                coll.start.getDate(),
                23,
                59,
                59,
                999
              );
        if (
          !this._rangeStart ||
          !this._rangeEnd ||
          this._rangeStart.getTime() !== coll.start.getTime() ||
          this._rangeEnd.getTime() !== end.getTime()
        ) {
          this._setDateRange(coll.start, end);
        }
      }
      return;
    }

    if (!this._rangeStart || !this._rangeEnd) {
      const def = this._getDefaultPeriod();
      this._setDateRange(def.start, def.end);
    }
    if (!this._collPollTimer) {
      this._collPollCount = 0;
      this._collPollTimer = setInterval(() => {
        if (this._config.period_selector_mode === 'inline') {
          clearInterval(this._collPollTimer);
          this._collPollTimer = null;
          return;
        }
        this._collPollCount += 1;
        const found = this._findEnergyCollection();
        if (found) {
          clearInterval(this._collPollTimer);
          this._collPollTimer = null;
          this._attachEnergyCollection();
        } else if (this._collPollCount >= 40) {
          clearInterval(this._collPollTimer);
          this._collPollTimer = null;
        }
      }, 250);
    }
  }

  _onEnergyCollectionUpdate(energyData, coll) {
    if (this._config.period_selector_mode === 'inline') return;
    const start =
      energyData && energyData.start instanceof Date
        ? energyData.start
        : coll && coll.start instanceof Date
          ? coll.start
          : null;
    if (!start) return;
    const end =
      energyData && energyData.end instanceof Date
        ? energyData.end
        : coll && coll.end instanceof Date
          ? coll.end
          : new Date(start.getFullYear(), start.getMonth(), start.getDate(), 23, 59, 59, 999);
    this._setDateRange(start, end);
  }

  _setDateRange(start, end) {
    if (!(start instanceof Date) || !(end instanceof Date)) return;
    const unchanged =
      this._rangeStart &&
      this._rangeEnd &&
      this._rangeStart.getTime() === start.getTime() &&
      this._rangeEnd.getTime() === end.getTime();
    this._rangeStart = new Date(start.getTime());
    this._rangeEnd = new Date(end.getTime());

    const label = formatPeriodLabel(this._rangeStart, this._rangeEnd);
    if (this._els.periodPill) {
      this._els.periodPill.textContent = label;
    }
    if (this._els.inlinePeriodLabel) {
      this._els.inlinePeriodLabel.textContent = label;
    }
    if (!unchanged) {
      this._fetchStatistics(false);
    }
  }

  _getSolarEntities() {
    if (Array.isArray(this._config.solar_entities)) {
      return this._config.solar_entities.filter(Boolean);
    }
    if (this._config.solar_entity) {
      return [this._config.solar_entity];
    }
    return [];
  }

  _collectAllStatIds() {
    const ids = new Set();
    if (this._config.grid_entity) ids.add(this._config.grid_entity);
    if (this._config.grid_return_entity) ids.add(this._config.grid_return_entity);
    for (const sid of this._getSolarEntities()) {
      ids.add(sid);
    }
    const scanList = [...this._roomItems, ...this._deviceItems];
    for (const item of scanList) {
      if (!item) continue;
      if (item.entity) ids.add(item.entity);
      if (Array.isArray(item.entities)) {
        for (const eid of item.entities) {
          if (eid) ids.add(eid);
        }
      }
      if (Array.isArray(item.subtract_entities)) {
        for (const eid of item.subtract_entities) {
          if (eid) ids.add(eid);
        }
      }
    }
    return Array.from(ids);
  }

  _setLoadingState(loading) {
    if (this._els.periodPill) {
      this._els.periodPill.classList.toggle('is-loading', loading);
    }
    if (this._els.inlinePeriodLabel) {
      this._els.inlinePeriodLabel.classList.toggle('is-loading', loading);
    }
  }

  async _fetchStatistics(force = false) {
    if (!this._hass || !this._rangeStart || !this._rangeEnd) return;
    const statIds = this._collectAllStatIds();
    if (statIds.length === 0) return;

    const start = this._rangeStart;
    const end = this._rangeEnd;
    const rangeKey = `${start.getTime()}|${end.getTime()}|${statIds.join(',')}`;
    if (!force && rangeKey === this._lastFetchedRangeKey) return;

    const seq = ++this._fetchSeq;
    this._setLoadingState(true);

    try {
      const res = await this._hass.callWS({
        type: 'recorder/statistics_during_period',
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        statistic_ids: statIds,
        period: chooseStatsPeriod(start, end),
        types: ['change', 'sum'],
        units: { energy: 'Wh' },
      });
      if (seq !== this._fetchSeq) return;

      const nextStats = {};
      for (const id of statIds) {
        nextStats[id] = extractStatEnergyWh(res && res[id]);
      }
      this._statsWh = nextStats;
      this._lastFetchedRangeKey = rangeKey;
      this._setLoadingState(false);
      this._triggerAnim();
      this._updateView(true);
    } catch (err) {
      if (seq !== this._fetchSeq) return;
      console.warn('shelly-like-energy-flow-card: failed to load statistics', err);
      this._setLoadingState(false);
    }
  }

  _readWh(entityId) {
    if (!entityId) return 0;
    const val = Number(this._statsWh[entityId]);
    return Number.isFinite(val) ? Math.max(0, val) : 0;
  }

  _openMoreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(
      new CustomEvent('hass-more-info', {
        bubbles: true,
        composed: true,
        detail: { entityId },
      })
    );
  }

  _rebuildTilePool() {
    this._els.roomsTrack.replaceChildren();
    this._tileNodes.clear();
    this._showMoreNode = null;

    const specs = this._activeItems().map((room, idx) => ({
      id: room.id || `room_${idx}`,
      name: room.name || `Pièce ${idx + 1}`,
      subtitle: room.subtitle || '',
      icon: room.icon || '',
      color: room.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
      image: room.image || '',
      isUnknown: false,
    }));

    if (this._config.show_unknown !== false) {
      specs.push({
        id: '__unknown__',
        name: this._config.unknown_name || 'Inconnu',
        subtitle: '',
        icon: '',
        color: this._config.unknown_color || '#64748b',
        image: '',
        isUnknown: true,
      });
    }

    for (const spec of specs) {
      const node = document.createElement(spec.isUnknown ? 'div' : 'button');
      if (!spec.isUnknown) {
        node.type = 'button';
      }
      node.className = spec.isUnknown ? 'room-tile is-unknown' : 'room-tile';
      node.style.setProperty('--accent', spec.color);

      if (spec.image) {
        const bg = document.createElement('span');
        bg.className = 'tile-bg';
        bg.style.backgroundImage = `url("${spec.image}")`;
        node.appendChild(bg);
      }

      if (!spec.isUnknown) {
        const scrim = document.createElement('span');
        scrim.className = 'tile-scrim';
        node.appendChild(scrim);
      }

      const content = document.createElement('span');
      content.className = 'tile-content';

      const nameEl = document.createElement('span');
      nameEl.className = 'tile-name';
      nameEl.textContent = spec.name;

      const valRow = document.createElement('span');
      valRow.className = 'tile-val-row';
      const numEl = document.createElement('span');
      numEl.className = 'tile-num';
      numEl.textContent = '0';
      const unitEl = document.createElement('span');
      unitEl.className = 'tile-unit';
      unitEl.textContent = 'kWh';
      const pctEl = document.createElement('span');
      pctEl.className = 'tile-pct';
      pctEl.hidden = true;
      valRow.append(numEl, unitEl, pctEl);

      if (spec.subtitle) {
        const subEl = document.createElement('span');
        subEl.className = 'tile-sub';
        subEl.textContent = `· ${spec.subtitle}`;
        valRow.appendChild(subEl);
      }

      content.append(nameEl, valRow);
      node.appendChild(content);

      if (spec.icon) {
        const badge = document.createElement('span');
        badge.className = 'tile-icon-badge';
        badge.setAttribute('aria-hidden', 'true');
        const haIcon = document.createElement('ha-icon');
        haIcon.setAttribute('icon', spec.icon);
        badge.appendChild(haIcon);
        node.appendChild(badge);
      }

      if (!spec.isUnknown) {
        node.addEventListener('click', () => {
          const target = node.dataset.entityId;
          if (target) this._openMoreInfo(target);
        });
      }
      node.addEventListener('pointerenter', () => this._setHoverTarget(spec.id));
      node.addEventListener('pointerleave', () => this._setHoverTarget(null));

      this._tileNodes.set(spec.id, { node, nameEl, numEl, unitEl, pctEl, spec });
      this._els.roomsTrack.appendChild(node);
    }

    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'show-more-tile';
    moreBtn.hidden = true;

    const content = document.createElement('span');
    content.className = 'tile-content';
    const nameEl = document.createElement('span');
    nameEl.className = 'tile-name';
    const valRow = document.createElement('span');
    valRow.className = 'tile-val-row';
    const numEl = document.createElement('span');
    numEl.className = 'tile-num';
    const unitEl = document.createElement('span');
    unitEl.className = 'tile-unit';
    const pctEl = document.createElement('span');
    pctEl.className = 'tile-pct';
    pctEl.hidden = true;
    valRow.append(numEl, unitEl, pctEl);
    content.append(nameEl, valRow);

    const svgNS = 'http://www.w3.org/2000/svg';
    const chev = document.createElementNS(svgNS, 'svg');
    chev.setAttribute('class', 'show-more-chevron');
    chev.setAttribute('viewBox', '0 0 24 24');
    chev.setAttribute('fill', 'none');
    chev.setAttribute('stroke', 'currentColor');
    chev.setAttribute('stroke-width', '2.2');
    chev.setAttribute('stroke-linecap', 'round');
    chev.setAttribute('stroke-linejoin', 'round');
    chev.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', 'm6 9 6 6 6-6');
    chev.appendChild(path);

    moreBtn.append(content, chev);

    moreBtn.addEventListener('click', () => {
      this._expanded = true;
      this._triggerAnim();
      this._updateView(true);
    });
    moreBtn.addEventListener('pointerenter', () => this._setHoverTarget('__more__'));
    moreBtn.addEventListener('pointerleave', () => this._setHoverTarget(null));

    this._showMoreNode = { node: moreBtn, nameEl, numEl, unitEl, pctEl };
    this._els.roomsTrack.appendChild(moreBtn);
  }

  _computeData() {
    const gridImport = Math.max(0, this._readWh(this._config.grid_entity));
    const gridExport = this._config.grid_return_entity
      ? Math.max(0, this._readWh(this._config.grid_return_entity))
      : 0;

    const solarIds = this._getSolarEntities();
    let solarTotal = 0;
    for (const id of solarIds) {
      solarTotal += this._readWh(id);
    }

    const solarUsed = Math.max(0, solarTotal - gridExport);
    const totalHome = Math.max(0, gridImport + solarTotal - gridExport);

    let sumItems = 0;
    const roomEntries = this._activeItems().map((room, idx) => {
      const entityList = Array.isArray(room.entities)
        ? room.entities
        : room.entity
          ? [room.entity]
          : [];
      let energy = 0;
      let primaryEntity = entityList[0] || '';
      let maxEntityEnergy = -1;

      for (const eid of entityList) {
        const wh = this._readWh(eid);
        energy += wh;
        if (wh > maxEntityEnergy) {
          maxEntityEnergy = wh;
          primaryEntity = eid;
        }
      }

      if (Array.isArray(room.subtract_entities)) {
        for (const eid of room.subtract_entities) {
          energy -= this._readWh(eid);
        }
      }

      energy = Math.max(0, energy);
      sumItems += energy;

      return {
        id: room.id || `room_${idx}`,
        name: room.name || `Pièce ${idx + 1}`,
        color: room.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
        energy,
        primaryEntity,
        order: idx,
        isUnknown: false,
      };
    });

    if (this._config.show_unknown !== false) {
      const unknownEnergy = Math.max(0, totalHome - sumItems);
      roomEntries.push({
        id: '__unknown__',
        name: this._config.unknown_name || 'Inconnu',
        color: this._config.unknown_color || '#64748b',
        energy: unknownEnergy,
        primaryEntity: '',
        order: roomEntries.length + 100,
        isUnknown: true,
      });
    }

    roomEntries.sort((a, b) => {
      const diff = b.energy - a.energy;
      if (Math.abs(diff) > 0.05) return diff;
      return a.order - b.order;
    });

    return {
      gridImport,
      gridExport,
      solarTotal,
      solarUsed,
      totalHome,
      roomEntries,
    };
  }

  _updateView(forceAnimation) {
    if (!this._config.grid_entity) return;

    const data = this._computeData();
    const displayedEntries = this._showZero
      ? data.roomEntries
      : data.roomEntries.filter((entry) => entry.energy > 0.5);
    const displayedIds = new Set(displayedEntries.map((entry) => entry.id));

    const collapsedCount = Math.max(1, Number(this._config.collapsed_count) || 5);
    const canCollapse = displayedEntries.length > collapsedCount;
    const isCollapsed = canCollapse && !this._expanded;

    const isInline = this._config.period_selector_mode === 'inline';
    if (!isInline && this._rangeStart && this._rangeEnd) {
      this._els.periodPill.hidden = false;
      this._els.periodPill.textContent = formatPeriodLabel(this._rangeStart, this._rangeEnd);
    } else {
      this._els.periodPill.hidden = true;
    }

    if (isInline) {
      this._syncInlinePeriodUI();
    }

    this._els.totalPill.textContent = formatEnergy(data.totalHome);
    if (data.gridExport > 0.5) {
      this._els.exportPill.hidden = false;
      this._els.exportPill.textContent = `↗ ${formatEnergy(data.gridExport)} injectés`;
    } else {
      this._els.exportPill.hidden = true;
    }

    // Left source blocks
    const gridParts = formatEnergyParts(data.gridImport);
    this._els.gridNum.textContent = gridParts.num;
    this._els.gridUnit.textContent = gridParts.unit;
    const gridZero = data.gridImport <= 0.5;
    this._els.gridBtn.classList.toggle('is-zero', gridZero);
    if (data.gridExport > 0.5) {
      this._els.gridSub.hidden = false;
      this._els.gridSub.textContent = `Injection ${formatEnergy(data.gridExport)}`;
    } else {
      this._els.gridSub.hidden = true;
    }

    const solarParts = formatEnergyParts(data.solarTotal);
    this._els.solarNum.textContent = solarParts.num;
    this._els.solarUnit.textContent = solarParts.unit;
    const solarZero = data.solarTotal <= 0.5;
    this._els.solarBtn.classList.toggle('is-zero', solarZero);
    if (data.gridExport > 0.5 && data.solarTotal > 0.5) {
      this._els.solarSub.hidden = false;
      this._els.solarSub.textContent = `Autoconso ${formatEnergy(data.solarUsed)}`;
    } else {
      this._els.solarSub.hidden = true;
    }

    const solarFlowWeight =
      data.solarUsed > 0.5 ? data.solarUsed : data.solarTotal > 0.5 ? data.solarTotal : 0;
    const solarFlowZero = solarFlowWeight <= 0.5;

    if (gridZero && solarFlowZero) {
      this._els.gridBtn.style.flex = '1 1 0';
      this._els.solarBtn.style.flex = '1 1 0';
    } else if (solarFlowZero) {
      this._els.gridBtn.style.flex = '1 1 auto';
      this._els.solarBtn.style.flex = '0 0 92px';
    } else if (gridZero) {
      this._els.gridBtn.style.flex = '0 0 92px';
      this._els.solarBtn.style.flex = '1 1 auto';
    } else {
      const flowSum = data.gridImport + solarFlowWeight;
      const gridPct = Math.min(76, Math.max(24, (data.gridImport / Math.max(flowSum, 1)) * 100));
      this._els.gridBtn.style.flex = `${gridPct.toFixed(2)} 1 0`;
      this._els.solarBtn.style.flex = `${(100 - gridPct).toFixed(2)} 1 0`;
    }

    // Right column tiles
    const visibleCount = isCollapsed ? collapsedCount + 1 : displayedEntries.length;
    const trackHeight = Math.max(200, visibleCount > 0 ? visibleCount * TILE_STRIDE - TILE_GAP : 200);
    this._els.roomsTrack.style.height = `${trackHeight}px`;
    this._els.sourcesCol.style.height = `${trackHeight}px`;

    const orderSignature =
      displayedEntries.map((r) => r.id).join('|') +
      `|${isCollapsed}|${this._showZero}|${this._viewMode}`;
    if (forceAnimation || orderSignature !== this._lastRenderSignature) {
      this._triggerAnim();
      this._lastRenderSignature = orderSignature;
    }

    const parkY = Math.max(0, visibleCount - 1) * TILE_STRIDE;
    for (const [id, ref] of this._tileNodes.entries()) {
      if (!displayedIds.has(id)) {
        ref.node.classList.add('is-hidden');
        ref.node.tabIndex = -1;
        ref.node.setAttribute('aria-hidden', 'true');
        ref.node.style.transform = `translateY(${parkY}px)`;
      }
    }

    let hiddenSum = 0;
    let hiddenCount = 0;
    const visibleFlowTargets = [];

    displayedEntries.forEach((entry, idx) => {
      const ref = this._tileNodes.get(entry.id);
      if (!ref) return;

      const parts = formatEnergyParts(entry.energy);
      ref.numEl.textContent = parts.num;
      ref.unitEl.textContent = parts.unit;
      if (data.totalHome > 0.5 && entry.energy > 0.5) {
        const pct = (entry.energy / data.totalHome) * 100;
        ref.pctEl.textContent = pct < 1 ? '· <1 %' : `· ${Math.round(pct)} %`;
        ref.pctEl.hidden = false;
      } else {
        ref.pctEl.hidden = true;
      }
      ref.node.dataset.entityId = entry.primaryEntity || '';
      ref.node.classList.toggle('is-idle', entry.energy <= 0.5);

      if (isCollapsed && idx >= collapsedCount) {
        hiddenSum += entry.energy;
        hiddenCount += 1;
        ref.node.classList.add('is-hidden');
        ref.node.tabIndex = -1;
        ref.node.setAttribute('aria-hidden', 'true');
        ref.node.style.transform = `translateY(${collapsedCount * TILE_STRIDE}px)`;
      } else {
        ref.node.classList.remove('is-hidden');
        if (!entry.isUnknown) {
          ref.node.removeAttribute('tabindex');
        }
        ref.node.removeAttribute('aria-hidden');
        ref.node.style.transform = `translateY(${idx * TILE_STRIDE}px)`;
        visibleFlowTargets.push({
          id: entry.id,
          color: entry.color,
          power: entry.energy,
          slotIndex: idx,
          node: ref.node,
        });
      }
    });

    if (this._showMoreNode) {
      if (isCollapsed && hiddenCount > 0) {
        this._showMoreNode.node.hidden = false;
        this._showMoreNode.node.style.transform = `translateY(${collapsedCount * TILE_STRIDE}px)`;
        this._showMoreNode.nameEl.textContent = `Afficher ${hiddenCount} de plus`;
        const moreParts = formatEnergyParts(hiddenSum);
        this._showMoreNode.numEl.textContent = moreParts.num;
        this._showMoreNode.unitEl.textContent = moreParts.unit;
        if (data.totalHome > 0.5 && hiddenSum > 0.5) {
          const pct = (hiddenSum / data.totalHome) * 100;
          this._showMoreNode.pctEl.textContent = pct < 1 ? '· <1 %' : `· ${Math.round(pct)} %`;
          this._showMoreNode.pctEl.hidden = false;
        } else {
          this._showMoreNode.pctEl.hidden = true;
        }
        visibleFlowTargets.push({
          id: '__more__',
          color: '#64748b',
          power: hiddenSum,
          slotIndex: collapsedCount,
          node: this._showMoreNode.node,
        });
      } else {
        this._showMoreNode.node.hidden = true;
      }
    }

    this._els.showLessWrap.hidden = !(canCollapse && this._expanded);

    this._latestFlowData = {
      gridImport: data.gridImport,
      solarPower: data.solarUsed,
      totalSource: data.totalHome,
      targets: visibleFlowTargets,
    };

    this._redrawSankey();
  }

  _redrawSankey() {
    const svg = this._els.svg;
    const col = this._els.sankeyCol;
    if (!svg || !col || !this._latestFlowData) return;

    const colRect = col.getBoundingClientRect();
    if (colRect.width < 4 || colRect.height < 10) return;

    svg.setAttribute('viewBox', `0 0 ${colRect.width} ${colRect.height}`);

    const { gridImport, solarPower, totalSource, targets } = this._latestFlowData;
    const activeTargets = targets.filter((t) => t.power > 0.3);

    if (totalSource <= 0.5 || activeTargets.length === 0) {
      svg.replaceChildren();
      return;
    }

    const activeSources = [];
    if (gridImport > 0.5) {
      const r = this._els.gridBtn.getBoundingClientRect();
      activeSources.push({
        id: 'grid',
        color: '#2684ff',
        power: gridImport,
        top: r.top - colRect.top + 14,
        bottom: r.bottom - colRect.top - 14,
      });
    }
    if (solarPower > 0.5) {
      const r = this._els.solarBtn.getBoundingClientRect();
      activeSources.push({
        id: 'solar',
        color: '#ffa726',
        power: solarPower,
        top: r.top - colRect.top + 14,
        bottom: r.bottom - colRect.top - 14,
      });
    }

    const svgNS = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(svgNS, 'defs');
    const frag = document.createDocumentFragment();

    const totalTargetPower = activeTargets.reduce((acc, t) => acc + t.power, 0) || totalSource;
    const width = colRect.width;
    const maxFlowRatio = Math.max(...activeTargets.map((t) => t.power / totalTargetPower), 0.01);
    const maxTileEdge = TILE_HEIGHT * 0.70;

    const targetMetrics = activeTargets.map((t) => {
      const r = t.node.getBoundingClientRect();
      const center =
        r.height > 0
          ? r.top - colRect.top + r.height / 2
          : t.slotIndex * TILE_STRIDE + TILE_HEIGHT / 2;
      const share = t.power / totalTargetPower;
      const relScale = share / Math.max(maxFlowRatio, 0.25);
      const totalW1 = Math.max(
        2.5,
        Math.min(
          maxTileEdge,
          (t.power / Math.max(totalSource, 50)) * TILE_HEIGHT * 1.15 * Math.min(1.3, 0.7 + relScale * 0.5)
        )
      );
      return { ...t, centerY: center, share, totalW1 };
    });

    const activeSourceTotal = activeSources.reduce((acc, s) => acc + s.power, 0) || 1;

    activeSources.forEach((src, srcIdx) => {
      const srcSpan = Math.max(24, src.bottom - src.top);

      const rawSrcWidths = targetMetrics.map((tgt) => Math.max(2.2, tgt.share * srcSpan));
      const sumRaw = rawSrcWidths.reduce((a, b) => a + b, 0) || srcSpan;
      const scale = sumRaw > srcSpan ? srcSpan / sumRaw : 1;

      let cursorY = src.top + Math.max(0, (srcSpan - sumRaw * scale) / 2);

      targetMetrics.forEach((tgt, idx) => {
        const flowWh = src.power * tgt.share;
        if (flowWh <= 0.3) return;

        const w0 = rawSrcWidths[idx] * scale;
        const y0Top = cursorY;
        const y0Bot = cursorY + w0;
        const y0Mid = (y0Top + y0Bot) / 2;
        cursorY = y0Bot;

        let w1;
        let y1Top;
        let y1Bot;
        if (activeSources.length === 1) {
          w1 = tgt.totalW1;
          y1Top = tgt.centerY - w1 / 2;
          y1Bot = tgt.centerY + w1 / 2;
        } else {
          const gap = tgt.totalW1 > 8 ? 2 : 1;
          const avail = Math.max(3, tgt.totalW1 - gap);
          const frac0 = activeSources[0].power / activeSourceTotal;
          let wGrid = Math.max(1.5, avail * frac0);
          let wSolar = Math.max(1.5, avail - wGrid);
          const maxTotal = TILE_HEIGHT * 0.74;
          if (wGrid + wSolar + gap > maxTotal) {
            const k = (maxTotal - gap) / (wGrid + wSolar);
            wGrid *= k;
            wSolar *= k;
          }
          const pairTop = tgt.centerY - (wGrid + gap + wSolar) / 2;
          if (srcIdx === 0) {
            w1 = wGrid;
            y1Top = pairTop;
            y1Bot = pairTop + wGrid;
          } else {
            w1 = wSolar;
            y1Top = pairTop + wGrid + gap;
            y1Bot = y1Top + wSolar;
          }
        }
        const y1Mid = (y1Top + y1Bot) / 2;

        const c1x = width * 0.46;
        const c2x = width * 0.54;

        const gradId = `sg-${src.id}-${idx}`;
        const grad = document.createElementNS(svgNS, 'linearGradient');
        grad.setAttribute('id', gradId);
        grad.setAttribute('gradientUnits', 'userSpaceOnUse');
        grad.setAttribute('x1', '0');
        grad.setAttribute('y1', String(y0Mid));
        grad.setAttribute('x2', String(width));
        grad.setAttribute('y2', String(y1Mid));

        const stop1 = document.createElementNS(svgNS, 'stop');
        stop1.setAttribute('offset', '0%');
        stop1.setAttribute('stop-color', src.color);
        stop1.setAttribute('stop-opacity', this._isDark ? '0.72' : '0.58');

        const stop2 = document.createElementNS(svgNS, 'stop');
        stop2.setAttribute('offset', '100%');
        stop2.setAttribute('stop-color', tgt.color);
        stop2.setAttribute('stop-opacity', this._isDark ? '0.76' : '0.66');

        grad.append(stop1, stop2);
        defs.appendChild(grad);

        const d = [
          `M 0 ${y0Top.toFixed(1)}`,
          `C ${c1x.toFixed(1)} ${y0Top.toFixed(1)}, ${c2x.toFixed(1)} ${y1Top.toFixed(1)}, ${width.toFixed(1)} ${y1Top.toFixed(1)}`,
          `L ${width.toFixed(1)} ${y1Bot.toFixed(1)}`,
          `C ${c2x.toFixed(1)} ${y1Bot.toFixed(1)}, ${c1x.toFixed(1)} ${y0Bot.toFixed(1)}, 0 ${y0Bot.toFixed(1)}`,
          'Z',
        ].join(' ');

        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('class', 'sankey-path');
        path.dataset.targetId = tgt.id;
        path.dataset.sourceId = src.id;
        path.setAttribute('d', d);
        path.setAttribute('fill', `url(#${gradId})`);
        frag.appendChild(path);
      });
    });

    svg.replaceChildren(defs, frag);
    this._applyHoverState();
  }
}

/* ============================================================================
 * Visual Configuration Editor (Option 2 + Period Selector Mode)
 * ============================================================================ */

const EDITOR_CSS = `
:host {
  display: block;
  font-family: var(--ha-font-family-body, Roboto, system-ui, sans-serif);
  color: var(--primary-text-color);
  --ed-border: var(--divider-color, rgba(127, 127, 127, 0.25));
  --ed-surface: var(--secondary-background-color, rgba(127, 127, 127, 0.08));
  --ed-card: var(--card-background-color, #1c1c1c);
  --ed-primary: var(--primary-color, #03a9f4);
  --ed-muted: var(--secondary-text-color, #8e8e93);
}
*, *::before, *::after {
  box-sizing: border-box;
}
.editor-root {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 4px 0 8px;
}
.tabs {
  display: flex;
  gap: 6px;
  border-bottom: 1px solid var(--ed-border);
  padding-bottom: 8px;
}
.tab-btn {
  appearance: none;
  border: 1px solid var(--ed-border);
  background: transparent;
  color: var(--ed-muted);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  padding: 6px 14px;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.tab-btn:hover {
  color: var(--primary-text-color);
  border-color: var(--ed-primary);
}
.tab-btn.is-active {
  background: var(--ed-primary);
  border-color: var(--ed-primary);
  color: #ffffff;
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  padding: 7px 13px;
  border-radius: 10px;
  cursor: pointer;
  border: 1px solid var(--ed-border);
  background: var(--ed-surface);
  color: var(--primary-text-color);
  transition: border-color 0.15s ease, background-color 0.15s ease;
}
.btn:hover {
  border-color: var(--ed-primary);
}
.btn-primary {
  background: var(--ed-primary);
  border-color: var(--ed-primary);
  color: #ffffff;
}
.btn-primary:hover {
  filter: brightness(1.08);
}
.btn-sm {
  padding: 4px 9px;
  font-size: 0.78rem;
  border-radius: 8px;
}
.badge-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
  background: color-mix(in srgb, var(--ed-primary) 20%, transparent);
  color: var(--ed-primary);
}
.hint-box {
  font-size: 0.8rem;
  color: var(--ed-muted);
  background: var(--ed-surface);
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  padding: 9px 12px;
  line-height: 1.4;
}
.legacy-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.8rem;
  background: color-mix(in srgb, var(--ed-primary) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--ed-primary) 35%, transparent);
  border-radius: 10px;
  padding: 9px 12px;
}
.discover-panel {
  border: 1px solid var(--ed-border);
  background: var(--ed-surface);
  border-radius: 12px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.discover-head {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.discover-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 280px;
  overflow-y: auto;
  padding-right: 2px;
}
.discover-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 9px;
  background: var(--ed-card);
  border: 1px solid var(--ed-border);
}
.discover-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.discover-name {
  font-size: 0.84rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.discover-meta {
  font-size: 0.74rem;
  color: var(--ed-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.devices-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dev-item {
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-card);
  overflow: hidden;
}
.dev-item.is-open {
  border-color: var(--ed-primary);
}
.dev-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  cursor: pointer;
  user-select: none;
}
.dev-summary:hover {
  background: var(--ed-surface);
}
.dev-summary-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}
.dev-swatch {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
  border: 1px solid rgba(255, 255, 255, 0.25);
}
.dev-icon {
  --mdc-icon-size: 18px;
  color: var(--ed-muted);
  flex-shrink: 0;
}
.dev-titles {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.dev-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.dev-title {
  font-size: 0.86rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.area-pill {
  font-size: 0.7rem;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--ed-surface);
  border: 1px solid var(--ed-border);
  color: var(--ed-muted);
  white-space: nowrap;
}
.dev-entity {
  font-size: 0.73rem;
  color: var(--ed-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dev-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}
.icon-btn {
  appearance: none;
  border: 1px solid var(--ed-border);
  background: transparent;
  color: var(--primary-text-color);
  width: 28px;
  height: 28px;
  border-radius: 7px;
  font-size: 0.8rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.icon-btn:hover {
  border-color: var(--ed-primary);
  background: var(--ed-surface);
}
.icon-btn.is-danger:hover {
  border-color: #ef4444;
  color: #ef4444;
}
.dev-body {
  border-top: 1px solid var(--ed-border);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: var(--ed-surface);
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.field label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--ed-muted);
}
.input,
.select {
  width: 100%;
  font: inherit;
  font-size: 0.86rem;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--ed-border);
  background: var(--ed-card);
  color: var(--primary-text-color);
}
.input:focus,
.select:focus {
  outline: none;
  border-color: var(--ed-primary);
}
.color-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.color-picker {
  width: 40px;
  height: 36px;
  padding: 2px;
  border-radius: 8px;
  border: 1px solid var(--ed-border);
  background: var(--ed-card);
  cursor: pointer;
}
.area-preview {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 9px;
  border: 1px solid var(--ed-border);
  background: var(--ed-card);
  font-size: 0.76rem;
  color: var(--ed-muted);
}
.area-thumb {
  width: 54px;
  height: 34px;
  border-radius: 6px;
  object-fit: cover;
  flex-shrink: 0;
}
.check-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
  cursor: pointer;
  user-select: none;
}
.check-row input {
  width: 16px;
  height: 16px;
  accent-color: var(--ed-primary);
}
.section-card {
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: var(--ed-surface);
}
.section-title {
  font-size: 0.86rem;
  font-weight: 700;
  margin: 0;
}
ha-selector {
  display: block;
  width: 100%;
}
`;

class ShellyLikeEnergyFlowCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._hass = null;
    this._activeTab = 'devices';
    this._expandedIdx = null;
    this._discoverOpen = false;
    this._discoverFilter = '';
    this._lastEmittedJson = '';
    this._helpersLoaded = false;
    this._hasRenderedWithHass = false;
  }

  setConfig(config) {
    this._config = cloneConfig(config || {});
    const incomingJson = JSON.stringify(this._config);
    if (incomingJson === this._lastEmittedJson) {
      return;
    }
    this._ensureHelpers();
    this._render();
  }

  set hass(hass) {
    const hadHass = Boolean(this._hass);
    this._hass = hass;
    for (const sel of this.shadowRoot.querySelectorAll('ha-selector')) {
      sel.hass = hass;
    }
    if (!hadHass && !this._hasRenderedWithHass) {
      this._render();
    }
  }

  async _ensureHelpers() {
    if (this._helpersLoaded) return;
    try {
      if (typeof window.loadCardHelpers === 'function') {
        const helpers = await window.loadCardHelpers();
        if (!customElements.get('ha-selector') && helpers && typeof helpers.createCardElement === 'function') {
          const dummy = helpers.createCardElement({ type: 'entities', entities: [] });
          if (dummy && dummy.constructor && typeof dummy.constructor.getConfigElement === 'function') {
            await dummy.constructor.getConfigElement();
          }
        }
      }
    } catch {
      // Fallback gracefully if helpers cannot be preloaded
    }
    this._helpersLoaded = true;
    this._render();
  }

  _emitConfig(nextConfig) {
    const cleaned = cloneConfig(nextConfig);
    this._config = cleaned;
    this._lastEmittedJson = JSON.stringify(cleaned);
    this.dispatchEvent(
      new CustomEvent('config-changed', {
        detail: { config: cleaned },
        bubbles: true,
        composed: true,
      })
    );
  }

  _getConfiguredEntitySet() {
    const used = new Set();
    if (this._config.grid_entity) used.add(this._config.grid_entity);
    if (this._config.grid_return_entity) used.add(this._config.grid_return_entity);
    if (Array.isArray(this._config.solar_entities)) {
      for (const s of this._config.solar_entities) if (s) used.add(s);
    } else if (this._config.solar_entity) {
      used.add(this._config.solar_entity);
    }
    if (Array.isArray(this._config.devices)) {
      for (const d of this._config.devices) {
        if (!d) continue;
        if (d.entity) used.add(d.entity);
        if (Array.isArray(d.entities)) {
          for (const eid of d.entities) if (eid) used.add(eid);
        }
      }
    }
    return used;
  }

  _discoverEnergySensors() {
    if (!this._hass || !this._hass.states) return [];
    const used = this._getConfiguredEntitySet();
    const areas = this._hass.areas || {};
    const out = [];

    for (const [entityId, stateObj] of Object.entries(this._hass.states)) {
      if (!entityId.startsWith('sensor.') || used.has(entityId) || !stateObj) continue;
      const attrs = stateObj.attributes || {};
      const dc = attrs.device_class;
      const unit = attrs.unit_of_measurement;
      const isEnergy = dc === 'energy' || unit === 'Wh' || unit === 'kWh' || unit === 'MWh';
      if (!isEnergy) continue;

      const areaId = resolveEntityAreaId(this._hass, entityId, '');
      const areaName = areaId && areas[areaId] ? formatAreaName(areas[areaId]) : '';
      const rawName = attrs.friendly_name || entityId;
      const cleanName = cleanEnergySensorName(rawName) || rawName;
      const val = parseFloat(stateObj.state);
      let stateText = 'indisp.';
      if (Number.isFinite(val)) {
        const displayUnit = unit || 'kWh';
        stateText = `${Number.isInteger(val) ? val : val.toFixed(2)} ${displayUnit}`;
      }

      out.push({
        entityId,
        rawName,
        cleanName,
        areaId,
        areaName,
        icon: attrs.icon || 'mdi:flash',
        stateText,
      });
    }

    out.sort((a, b) => a.cleanName.localeCompare(b.cleanName, 'fr'));
    return out;
  }

  _buildDeviceFromSensor(entityId, idx) {
    const states = (this._hass && this._hass.states) || {};
    const stateObj = states[entityId];
    const attrs = (stateObj && stateObj.attributes) || {};
    const areaId = resolveEntityAreaId(this._hass, entityId, '');
    const cleanName = cleanEnergySensorName(attrs.friendly_name || '') || entityId;
    const baseId = slugifyId(cleanName || entityId.replace(/^sensor\./, ''));

    const existingIds = new Set((this._config.devices || []).map((d) => d && d.id).filter(Boolean));
    let id = baseId;
    let suffix = 2;
    while (existingIds.has(id)) {
      id = `${baseId}_${suffix}`;
      suffix += 1;
    }

    const entry = {
      id,
      name: cleanName,
      entity: entityId,
      icon: attrs.icon || 'mdi:flash',
      color: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
    };
    if (areaId) {
      entry.area = areaId;
    }
    return entry;
  }

  _createSelector(selectorDef, value, label, onChange) {
    const sel = document.createElement('ha-selector');
    sel.hass = this._hass;
    sel.selector = selectorDef;
    sel.value = value;
    if (label) sel.label = label;
    sel.addEventListener('value-changed', (ev) => {
      ev.stopPropagation();
      onChange(ev.detail ? ev.detail.value : undefined);
    });
    return sel;
  }

  _updateDevice(idx, patch, { rerender = true } = {}) {
    const devices = Array.isArray(this._config.devices) ? [...this._config.devices] : [];
    const current = { ...(devices[idx] || {}) };
    const updated = { ...current, ...patch };
    for (const k of ['subtitle', 'image', 'area', 'icon']) {
      if (updated[k] === '') {
        delete updated[k];
      }
    }
    devices[idx] = updated;
    this._emitConfig({ ...this._config, devices });
    if (rerender) {
      this._render();
    }
  }

  _moveDevice(idx, delta) {
    const devices = Array.isArray(this._config.devices) ? [...this._config.devices] : [];
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= devices.length) return;
    const [item] = devices.splice(idx, 1);
    devices.splice(nextIdx, 0, item);
    if (this._expandedIdx === idx) {
      this._expandedIdx = nextIdx;
    } else if (this._expandedIdx === nextIdx) {
      this._expandedIdx = idx;
    }
    this._emitConfig({ ...this._config, devices });
    this._render();
  }

  _deleteDevice(idx) {
    const devices = Array.isArray(this._config.devices) ? [...this._config.devices] : [];
    devices.splice(idx, 1);
    if (this._expandedIdx === idx) {
      this._expandedIdx = null;
    } else if (this._expandedIdx !== null && this._expandedIdx > idx) {
      this._expandedIdx -= 1;
    }
    this._emitConfig({ ...this._config, devices });
    this._render();
  }

  _addBlankDevice() {
    const devices = Array.isArray(this._config.devices) ? [...this._config.devices] : [];
    const idx = devices.length;
    devices.push({
      id: `appareil_${idx + 1}`,
      name: `Appareil ${idx + 1}`,
      entity: '',
      icon: 'mdi:flash',
      color: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
    });
    this._expandedIdx = idx;
    this._emitConfig({ ...this._config, devices });
    this._render();
  }

  _addDiscoveredSensors(entityIds) {
    const devices = Array.isArray(this._config.devices) ? [...this._config.devices] : [];
    for (const eid of entityIds) {
      const entry = this._buildDeviceFromSensor(eid, devices.length);
      devices.push(entry);
    }
    if (entityIds.length === 1) {
      this._expandedIdx = devices.length - 1;
    }
    this._emitConfig({ ...this._config, devices });
    this._render();
  }

  _renderDiscoverList(container, allSensors) {
    container.replaceChildren();
    const q = this._discoverFilter.trim().toLowerCase();
    const filtered = q
      ? allSensors.filter(
          (s) =>
            s.cleanName.toLowerCase().includes(q) ||
            s.entityId.toLowerCase().includes(q) ||
            s.areaName.toLowerCase().includes(q)
        )
      : allSensors;

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'hint-box';
      empty.textContent =
        allSensors.length === 0
          ? 'Tous les capteurs d’énergie détectés sont déjà configurés.'
          : 'Aucun capteur ne correspond au filtre.';
      container.appendChild(empty);
      return;
    }

    for (const s of filtered) {
      const row = document.createElement('div');
      row.className = 'discover-row';

      const info = document.createElement('div');
      info.className = 'discover-info';

      const name = document.createElement('div');
      name.className = 'discover-name';
      name.textContent = s.cleanName;

      const meta = document.createElement('div');
      meta.className = 'discover-meta';
      const parts = [s.stateText];
      if (s.areaName) parts.push(s.areaName);
      parts.push(s.entityId);
      meta.textContent = parts.join(' · ');

      info.append(name, meta);

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'btn btn-primary btn-sm';
      addBtn.textContent = '+ Ajouter';
      addBtn.addEventListener('click', () => this._addDiscoveredSensors([s.entityId]));

      row.append(info, addBtn);
      container.appendChild(row);
    }
  }

  _renderDevicesTab(root) {
    const areas = (this._hass && this._hass.areas) || {};
    const states = (this._hass && this._hass.states) || {};
    const discovered = this._discoverEnergySensors();

    if (Array.isArray(this._config.rooms) && this._config.rooms.length > 0) {
      const banner = document.createElement('div');
      banner.className = 'legacy-banner';
      const txt = document.createElement('span');
      txt.textContent =
        'Cette carte contient encore une liste manuelle "rooms:". Vous pouvez passer en agrégation automatique par pièce.';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-sm';
      btn.textContent = 'Passer en agrégation auto des pièces';
      btn.addEventListener('click', () => {
        const next = cloneConfig(this._config);
        delete next.rooms;
        this._emitConfig(next);
        this._render();
      });
      banner.append(txt, btn);
      root.appendChild(banner);
    }

    const toolbar = document.createElement('div');
    toolbar.className = 'toolbar';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn btn-primary';
    addBtn.textContent = '+ Ajouter un appareil';
    addBtn.addEventListener('click', () => this._addBlankDevice());

    const detectBtn = document.createElement('button');
    detectBtn.type = 'button';
    detectBtn.className = 'btn';
    detectBtn.textContent = 'Détecter les capteurs (kWh)';
    const badge = document.createElement('span');
    badge.className = 'badge-count';
    badge.textContent = String(discovered.length);
    detectBtn.appendChild(badge);
    detectBtn.addEventListener('click', () => {
      this._discoverOpen = !this._discoverOpen;
      this._render();
    });

    toolbar.append(addBtn, detectBtn);
    root.appendChild(toolbar);

    if (this._discoverOpen) {
      const panel = document.createElement('div');
      panel.className = 'discover-panel';

      const head = document.createElement('div');
      head.className = 'discover-head';

      const searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.className = 'input';
      searchInput.style.flex = '1';
      searchInput.placeholder = 'Filtrer par nom, pièce ou entity_id...';
      searchInput.value = this._discoverFilter;

      const listContainer = document.createElement('div');
      listContainer.className = 'discover-list';

      const addAllBtn = document.createElement('button');
      addAllBtn.type = 'button';
      addAllBtn.className = 'btn btn-sm';

      const syncBulkButton = () => {
        const q = this._discoverFilter.trim().toLowerCase();
        const filtered = q
          ? discovered.filter(
              (s) =>
                s.cleanName.toLowerCase().includes(q) ||
                s.entityId.toLowerCase().includes(q) ||
                s.areaName.toLowerCase().includes(q)
            )
          : discovered;
        addAllBtn.hidden = !(filtered.length > 0 && filtered.length <= 25);
        addAllBtn.textContent = `Tout ajouter (${filtered.length})`;
        addAllBtn.onclick = () => this._addDiscoveredSensors(filtered.map((s) => s.entityId));
      };

      searchInput.addEventListener('input', () => {
        this._discoverFilter = searchInput.value;
        this._renderDiscoverList(listContainer, discovered);
        syncBulkButton();
      });

      syncBulkButton();
      this._renderDiscoverList(listContainer, discovered);
      head.append(searchInput, addAllBtn);
      panel.append(head, listContainer);
      root.appendChild(panel);
    }

    const devices = Array.isArray(this._config.devices) ? this._config.devices : [];
    const listEl = document.createElement('div');
    listEl.className = 'devices-list';

    if (devices.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'hint-box';
      empty.textContent =
        'Aucun appareil configuré. Cliquez sur « + Ajouter un appareil » ou utilisez « Détecter les capteurs (kWh) ».';
      listEl.appendChild(empty);
    }

    devices.forEach((dev, idx) => {
      const isOpen = this._expandedIdx === idx;
      const entityId = dev.entity || (Array.isArray(dev.entities) && dev.entities[0]) || '';
      const areaId = resolveEntityAreaId(this._hass, entityId, dev.area || '');
      const areaObj = areaId && areas[areaId] ? areas[areaId] : null;
      const areaName = formatAreaName(areaObj);
      const attrs = (entityId && states[entityId] && states[entityId].attributes) || {};
      const displayName =
        dev.name || cleanEnergySensorName(attrs.friendly_name) || entityId || `Appareil ${idx + 1}`;
      const displayIcon = dev.icon || attrs.icon || 'mdi:flash';
      const displayColor = dev.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];

      const itemEl = document.createElement('div');
      itemEl.className = isOpen ? 'dev-item is-open' : 'dev-item';

      const summary = document.createElement('div');
      summary.className = 'dev-summary';

      const left = document.createElement('div');
      left.className = 'dev-summary-left';

      const swatch = document.createElement('span');
      swatch.className = 'dev-swatch';
      swatch.style.background = displayColor;

      const iconEl = document.createElement('ha-icon');
      iconEl.className = 'dev-icon';
      iconEl.setAttribute('icon', displayIcon);

      const titles = document.createElement('div');
      titles.className = 'dev-titles';

      const nameRow = document.createElement('div');
      nameRow.className = 'dev-name-row';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'dev-title';
      titleSpan.textContent = displayName;
      nameRow.appendChild(titleSpan);

      if (areaName || dev.subtitle) {
        const areaBadge = document.createElement('span');
        areaBadge.className = 'area-pill';
        areaBadge.textContent = dev.subtitle || areaName;
        nameRow.appendChild(areaBadge);
      }

      const entitySpan = document.createElement('span');
      entitySpan.className = 'dev-entity';
      entitySpan.textContent = entityId || 'Aucun capteur sélectionné';

      titles.append(nameRow, entitySpan);
      left.append(swatch, iconEl, titles);

      const actions = document.createElement('div');
      actions.className = 'dev-actions';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'icon-btn';
      upBtn.title = 'Monter';
      upBtn.textContent = '↑';
      upBtn.disabled = idx === 0;
      upBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._moveDevice(idx, -1);
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'icon-btn';
      downBtn.title = 'Descendre';
      downBtn.textContent = '↓';
      downBtn.disabled = idx === devices.length - 1;
      downBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._moveDevice(idx, 1);
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'icon-btn';
      editBtn.title = isOpen ? 'Fermer' : 'Modifier';
      editBtn.textContent = isOpen ? '▾' : '✎';
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._expandedIdx = isOpen ? null : idx;
        this._render();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn is-danger';
      delBtn.title = 'Supprimer';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._deleteDevice(idx);
      });

      actions.append(upBtn, downBtn, editBtn, delBtn);
      summary.append(left, actions);
      summary.addEventListener('click', () => {
        this._expandedIdx = isOpen ? null : idx;
        this._render();
      });

      itemEl.appendChild(summary);

      if (isOpen) {
        const body = document.createElement('div');
        body.className = 'dev-body';

        const entityField = document.createElement('div');
        entityField.className = 'field';
        entityField.appendChild(
          this._createSelector(
            { entity: { domain: 'sensor', device_class: 'energy' } },
            entityId,
            'Capteur d’énergie (kWh / Wh)',
            (newEnt) => {
              const patch = { entity: newEnt || '' };
              if (newEnt && states[newEnt]) {
                const stAttrs = states[newEnt].attributes || {};
                const autoName = cleanEnergySensorName(stAttrs.friendly_name || '');
                if (!dev.name || /^Appareil\s+\d+$/i.test(dev.name)) {
                  if (autoName) patch.name = autoName;
                  patch.id = slugifyId(autoName || newEnt.replace(/^sensor\./, ''));
                }
                if (!dev.area) {
                  const autoArea = resolveEntityAreaId(this._hass, newEnt, '');
                  if (autoArea) patch.area = autoArea;
                }
                if (!dev.icon && stAttrs.icon) {
                  patch.icon = stAttrs.icon;
                }
              }
              this._updateDevice(idx, patch, { rerender: true });
            }
          )
        );
        body.appendChild(entityField);

        const grid1 = document.createElement('div');
        grid1.className = 'form-grid';

        const nameField = document.createElement('div');
        nameField.className = 'field';
        const nameLbl = document.createElement('label');
        nameLbl.textContent = 'Nom affiché';
        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.className = 'input';
        nameInput.value = dev.name || '';
        nameInput.placeholder = cleanEnergySensorName(attrs.friendly_name) || 'Nom de l’appareil';
        nameInput.addEventListener('input', () => {
          titleSpan.textContent = nameInput.value || nameInput.placeholder;
          this._updateDevice(idx, { name: nameInput.value }, { rerender: false });
        });
        nameField.append(nameLbl, nameInput);

        const areaField = document.createElement('div');
        areaField.className = 'field';
        areaField.appendChild(
          this._createSelector(
            { area: {} },
            dev.area || areaId || '',
            'Pièce (Home Assistant)',
            (newArea) => {
              this._updateDevice(idx, { area: newArea || '' }, { rerender: true });
            }
          )
        );

        grid1.append(nameField, areaField);
        body.appendChild(grid1);

        const resolvedAreaId = dev.area || areaId || '';
        const resolvedAreaObj = resolvedAreaId && areas[resolvedAreaId] ? areas[resolvedAreaId] : null;
        if (resolvedAreaObj && resolvedAreaObj.picture && !dev.image) {
          const preview = document.createElement('div');
          preview.className = 'area-preview';
          const img = document.createElement('img');
          img.className = 'area-thumb';
          img.src = resolvedAreaObj.picture;
          img.alt = formatAreaName(resolvedAreaObj);
          const cap = document.createElement('span');
          cap.textContent = `Photo de la pièce HA (${formatAreaName(resolvedAreaObj)}) appliquée automatiquement`;
          preview.append(img, cap);
          body.appendChild(preview);
        }

        const grid2 = document.createElement('div');
        grid2.className = 'form-grid';

        const iconField = document.createElement('div');
        iconField.className = 'field';
        iconField.appendChild(
          this._createSelector({ icon: {} }, dev.icon || '', 'Icône', (newIcon) => {
            this._updateDevice(idx, { icon: newIcon || '' }, { rerender: true });
          })
        );

        const colorField = document.createElement('div');
        colorField.className = 'field';
        const colorLbl = document.createElement('label');
        colorLbl.textContent = 'Couleur d’accent';
        const colorRow = document.createElement('div');
        colorRow.className = 'color-row';
        const colorPicker = document.createElement('input');
        colorPicker.type = 'color';
        colorPicker.className = 'color-picker';
        colorPicker.value = /^#[0-9a-f]{6}$/i.test(displayColor) ? displayColor : '#38bdf8';
        const colorText = document.createElement('input');
        colorText.type = 'text';
        colorText.className = 'input';
        colorText.value = displayColor;

        colorPicker.addEventListener('input', () => {
          colorText.value = colorPicker.value;
          swatch.style.background = colorPicker.value;
          this._updateDevice(idx, { color: colorPicker.value }, { rerender: false });
        });
        colorText.addEventListener('change', () => {
          const v = colorText.value.trim();
          if (v) {
            if (/^#[0-9a-f]{6}$/i.test(v)) colorPicker.value = v;
            swatch.style.background = v;
            this._updateDevice(idx, { color: v }, { rerender: false });
          }
        });
        colorRow.append(colorPicker, colorText);
        colorField.append(colorLbl, colorRow);

        grid2.append(iconField, colorField);
        body.appendChild(grid2);

        const grid3 = document.createElement('div');
        grid3.className = 'form-grid';

        const subField = document.createElement('div');
        subField.className = 'field';
        const subLbl = document.createElement('label');
        subLbl.textContent = 'Sous-titre personnalisé (optionnel)';
        const subInput = document.createElement('input');
        subInput.type = 'text';
        subInput.className = 'input';
        subInput.value = dev.subtitle || '';
        subInput.placeholder = areaName ? `Auto : ${areaName}` : 'Auto : nom de la pièce';
        subInput.addEventListener('input', () => {
          this._updateDevice(idx, { subtitle: subInput.value }, { rerender: false });
        });
        subField.append(subLbl, subInput);

        const imgField = document.createElement('div');
        imgField.className = 'field';
        const imgLbl = document.createElement('label');
        imgLbl.textContent = 'Photo personnalisée (URL, optionnel)';
        const imgInput = document.createElement('input');
        imgInput.type = 'text';
        imgInput.className = 'input';
        imgInput.value = dev.image || '';
        imgInput.placeholder = 'Auto : photo de la pièce HA';
        imgInput.addEventListener('input', () => {
          this._updateDevice(idx, { image: imgInput.value }, { rerender: false });
        });
        imgField.append(imgLbl, imgInput);

        grid3.append(subField, imgField);
        body.appendChild(grid3);

        itemEl.appendChild(body);
      }

      listEl.appendChild(itemEl);
    });

    root.appendChild(listEl);

    const note = document.createElement('div');
    note.className = 'hint-box';
    note.textContent =
      'La vue Pièces est agrégée automatiquement à partir des pièces HA de vos appareils (photos incluses).';
    root.appendChild(note);
  }

  _renderSourcesTab(root) {
    const gridCard = document.createElement('div');
    gridCard.className = 'section-card';
    const gridTitle = document.createElement('h4');
    gridTitle.className = 'section-title';
    gridTitle.textContent = 'Source Réseau';

    gridCard.appendChild(gridTitle);
    gridCard.appendChild(
      this._createSelector(
        { entity: { domain: 'sensor', device_class: 'energy' } },
        this._config.grid_entity || '',
        'Capteur d’énergie Réseau importée',
        (val) => {
          if (val) {
            this._emitConfig({ ...this._config, grid_entity: val });
          }
        }
      )
    );
    gridCard.appendChild(
      this._createSelector(
        { entity: { domain: 'sensor', device_class: 'energy' } },
        this._config.grid_return_entity || '',
        'Capteur d’injection réseau (optionnel)',
        (val) => {
          const next = { ...this._config };
          if (val) {
            next.grid_return_entity = val;
          } else {
            delete next.grid_return_entity;
          }
          this._emitConfig(next);
        }
      )
    );

    const gridRow = document.createElement('div');
    gridRow.className = 'form-grid';

    const gNameField = document.createElement('div');
    gNameField.className = 'field';
    const gNameLbl = document.createElement('label');
    gNameLbl.textContent = 'Nom du bloc Réseau';
    const gNameIn = document.createElement('input');
    gNameIn.type = 'text';
    gNameIn.className = 'input';
    gNameIn.value = this._config.grid_name ?? 'Réseau';
    gNameIn.addEventListener('input', () => {
      this._emitConfig({ ...this._config, grid_name: gNameIn.value });
    });
    gNameField.append(gNameLbl, gNameIn);

    const gSubField = document.createElement('div');
    gSubField.className = 'field';
    const gSubLbl = document.createElement('label');
    gSubLbl.textContent = 'Sous-titre Réseau';
    const gSubIn = document.createElement('input');
    gSubIn.type = 'text';
    gSubIn.className = 'input';
    gSubIn.value = this._config.grid_subtitle ?? 'Compteur réseau';
    gSubIn.addEventListener('input', () => {
      this._emitConfig({ ...this._config, grid_subtitle: gSubIn.value });
    });
    gSubField.append(gSubLbl, gSubIn);

    gridRow.append(gNameField, gSubField);
    gridCard.appendChild(gridRow);
    root.appendChild(gridCard);

    const solarCard = document.createElement('div');
    solarCard.className = 'section-card';
    const solarTitle = document.createElement('h4');
    solarTitle.className = 'section-title';
    solarTitle.textContent = 'Source Solaire (optionnel)';

    const currentSolar = Array.isArray(this._config.solar_entities)
      ? this._config.solar_entities
      : this._config.solar_entity
        ? [this._config.solar_entity]
        : [];

    solarCard.appendChild(solarTitle);
    solarCard.appendChild(
      this._createSelector(
        { entity: { domain: 'sensor', device_class: 'energy', multiple: true } },
        currentSolar,
        'Capteurs de production solaire',
        (val) => {
          const next = cloneConfig(this._config);
          delete next.solar_entity;
          next.solar_entities = Array.isArray(val) ? val : val ? [val] : [];
          this._emitConfig(next);
        }
      )
    );

    const solarRow = document.createElement('div');
    solarRow.className = 'form-grid';

    const sNameField = document.createElement('div');
    sNameField.className = 'field';
    const sNameLbl = document.createElement('label');
    sNameLbl.textContent = 'Nom du bloc Solaire';
    const sNameIn = document.createElement('input');
    sNameIn.type = 'text';
    sNameIn.className = 'input';
    sNameIn.value = this._config.solar_name ?? 'Solaire';
    sNameIn.addEventListener('input', () => {
      this._emitConfig({ ...this._config, solar_name: sNameIn.value });
    });
    sNameField.append(sNameLbl, sNameIn);

    const sSubField = document.createElement('div');
    sSubField.className = 'field';
    const sSubLbl = document.createElement('label');
    sSubLbl.textContent = 'Sous-titre Solaire';
    const sSubIn = document.createElement('input');
    sSubIn.type = 'text';
    sSubIn.className = 'input';
    sSubIn.value = this._config.solar_subtitle ?? 'Prises PV';
    sSubIn.addEventListener('input', () => {
      this._emitConfig({ ...this._config, solar_subtitle: sSubIn.value });
    });
    sSubField.append(sSubLbl, sSubIn);

    solarRow.append(sNameField, sSubField);
    solarCard.appendChild(solarRow);
    root.appendChild(solarCard);
  }

  _renderDisplayTab(root) {
    const makeTextField = (key, label, placeholder) => {
      const f = document.createElement('div');
      f.className = 'field';
      const l = document.createElement('label');
      l.textContent = label;
      const i = document.createElement('input');
      i.type = 'text';
      i.className = 'input';
      i.value = this._config[key] ?? '';
      if (placeholder) i.placeholder = placeholder;
      i.addEventListener('input', () => {
        const next = { ...this._config, [key]: i.value };
        if (i.value === '') delete next[key];
        this._emitConfig(next);
      });
      f.append(l, i);
      return f;
    };

    const periodCard = document.createElement('div');
    periodCard.className = 'section-card';
    const periodTitle = document.createElement('h4');
    periodTitle.className = 'section-title';
    periodTitle.textContent = 'Sélecteur de période';
    periodCard.appendChild(periodTitle);

    const periodGrid = document.createElement('div');
    periodGrid.className = 'form-grid';

    const modeField = document.createElement('div');
    modeField.className = 'field';
    const modeLbl = document.createElement('label');
    modeLbl.textContent = 'Mode du sélecteur';
    const modeSel = document.createElement('select');
    modeSel.className = 'select';
    for (const [val, lbl] of [
      ['page', 'Synchronisé avec le sélecteur de la page (energy-date-selection)'],
      ['inline', 'Sélecteur intégré à la carte (autonome)'],
    ]) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = lbl;
      modeSel.appendChild(opt);
    }
    const curMode = this._config.period_selector_mode === 'inline' ? 'inline' : 'page';
    modeSel.value = curMode;
    modeSel.addEventListener('change', () => {
      this._emitConfig({ ...this._config, period_selector_mode: modeSel.value });
      this._render();
    });
    modeField.append(modeLbl, modeSel);
    periodGrid.appendChild(modeField);

    if (curMode === 'inline') {
      const defPField = document.createElement('div');
      defPField.className = 'field';
      const defPLbl = document.createElement('label');
      defPLbl.textContent = 'Période par défaut';
      const defPSel = document.createElement('select');
      defPSel.className = 'select';
      for (const [val, lbl] of [
        ['day', 'Jour'],
        ['week', 'Semaine'],
        ['month', 'Mois'],
        ['year', 'Année'],
      ]) {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = lbl;
        defPSel.appendChild(opt);
      }
      defPSel.value = ['day', 'week', 'month', 'year'].includes(this._config.default_period)
        ? this._config.default_period
        : 'day';
      defPSel.addEventListener('change', () => {
        this._emitConfig({ ...this._config, default_period: defPSel.value });
      });
      defPField.append(defPLbl, defPSel);
      periodGrid.appendChild(defPField);
    } else {
      periodGrid.appendChild(
        makeTextField('collection_key', 'Clé de collection (optionnel)', 'Auto (sélecteur de la page)')
      );
    }

    periodCard.appendChild(periodGrid);
    root.appendChild(periodCard);

    const viewCard = document.createElement('div');
    viewCard.className = 'section-card';
    const viewTitle = document.createElement('h4');
    viewTitle.className = 'section-title';
    viewTitle.textContent = 'Apparence et titres';
    viewCard.appendChild(viewTitle);

    const row1 = document.createElement('div');
    row1.className = 'form-grid';

    const defViewField = document.createElement('div');
    defViewField.className = 'field';
    const defViewLbl = document.createElement('label');
    defViewLbl.textContent = 'Vue par défaut';
    const defViewSel = document.createElement('select');
    defViewSel.className = 'select';
    for (const [val, lbl] of [
      ['rooms', 'Pièces'],
      ['devices', 'Appareils'],
    ]) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = lbl;
      defViewSel.appendChild(opt);
    }
    defViewSel.value = this._config.default_view === 'devices' ? 'devices' : 'rooms';
    defViewSel.addEventListener('change', () => {
      this._emitConfig({ ...this._config, default_view: defViewSel.value });
    });
    defViewField.append(defViewLbl, defViewSel);

    const themeField = document.createElement('div');
    themeField.className = 'field';
    const themeLbl = document.createElement('label');
    themeLbl.textContent = 'Thème';
    const themeSel = document.createElement('select');
    themeSel.className = 'select';
    for (const [val, lbl] of [
      ['auto', 'Automatique (HA)'],
      ['dark', 'Sombre'],
      ['light', 'Clair'],
    ]) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = lbl;
      themeSel.appendChild(opt);
    }
    themeSel.value = this._config.theme || 'auto';
    themeSel.addEventListener('change', () => {
      this._emitConfig({ ...this._config, theme: themeSel.value });
    });
    themeField.append(themeLbl, themeSel);

    row1.append(defViewField, themeField);
    viewCard.appendChild(row1);

    const row2 = document.createElement('div');
    row2.className = 'form-grid';
    row2.append(
      makeTextField('rooms_title', 'Titre vue Pièces', 'Énergie par pièce'),
      makeTextField('devices_title', 'Titre vue Appareils', 'Énergie par appareil'),
      makeTextField('rooms_label', 'Onglet Pièces', 'Pièces'),
      makeTextField('devices_label', 'Onglet Appareils', 'Appareils')
    );
    viewCard.appendChild(row2);

    const row3 = document.createElement('div');
    row3.className = 'form-grid';

    const colField = document.createElement('div');
    colField.className = 'field';
    const colLbl = document.createElement('label');
    colLbl.textContent = 'Nombre de tuiles repliées (collapsed_count)';
    const colIn = document.createElement('input');
    colIn.type = 'number';
    colIn.min = '1';
    colIn.max = '30';
    colIn.className = 'input';
    colIn.value = String(this._config.collapsed_count ?? 5);
    colIn.addEventListener('change', () => {
      const n = Math.max(1, Math.min(30, parseInt(colIn.value, 10) || 5));
      colIn.value = String(n);
      this._emitConfig({ ...this._config, collapsed_count: n });
    });
    colField.append(colLbl, colIn);
    row3.appendChild(colField);
    viewCard.appendChild(row3);

    const zeroLabel = document.createElement('label');
    zeroLabel.className = 'check-row';
    const zeroCheck = document.createElement('input');
    zeroCheck.type = 'checkbox';
    zeroCheck.checked = this._config.show_zero !== false;
    zeroCheck.addEventListener('change', () => {
      this._emitConfig({ ...this._config, show_zero: zeroCheck.checked });
    });
    const zeroTxt = document.createElement('span');
    zeroTxt.textContent = 'Afficher les éléments à 0 kWh par défaut';
    zeroLabel.append(zeroCheck, zeroTxt);
    viewCard.appendChild(zeroLabel);

    root.appendChild(viewCard);

    const unkCard = document.createElement('div');
    unkCard.className = 'section-card';
    const unkTitle = document.createElement('h4');
    unkTitle.className = 'section-title';
    unkTitle.textContent = 'Consommation non mesurée';
    unkCard.appendChild(unkTitle);

    const unkCheckLbl = document.createElement('label');
    unkCheckLbl.className = 'check-row';
    const unkCheck = document.createElement('input');
    unkCheck.type = 'checkbox';
    unkCheck.checked = this._config.show_unknown !== false;
    unkCheck.addEventListener('change', () => {
      this._emitConfig({ ...this._config, show_unknown: unkCheck.checked });
    });
    const unkTxt = document.createElement('span');
    unkTxt.textContent = 'Afficher la tuile « Inconnu » (écart compteur − appareils)';
    unkCheckLbl.append(unkCheck, unkTxt);
    unkCard.appendChild(unkCheckLbl);

    const unkRow = document.createElement('div');
    unkRow.className = 'form-grid';
    unkRow.appendChild(makeTextField('unknown_name', 'Libellé', 'Inconnu'));

    const unkColorField = document.createElement('div');
    unkColorField.className = 'field';
    const unkColorLbl = document.createElement('label');
    unkColorLbl.textContent = 'Couleur';
    const unkColorRow = document.createElement('div');
    unkColorRow.className = 'color-row';
    const unkColor = this._config.unknown_color || '#94a3b8';
    const unkPicker = document.createElement('input');
    unkPicker.type = 'color';
    unkPicker.className = 'color-picker';
    unkPicker.value = /^#[0-9a-f]{6}$/i.test(unkColor) ? unkColor : '#94a3b8';
    const unkText = document.createElement('input');
    unkText.type = 'text';
    unkText.className = 'input';
    unkText.value = unkColor;
    unkPicker.addEventListener('input', () => {
      unkText.value = unkPicker.value;
      this._emitConfig({ ...this._config, unknown_color: unkPicker.value });
    });
    unkText.addEventListener('change', () => {
      const v = unkText.value.trim();
      if (v) {
        if (/^#[0-9a-f]{6}$/i.test(v)) unkPicker.value = v;
        this._emitConfig({ ...this._config, unknown_color: v });
      }
    });
    unkColorRow.append(unkPicker, unkText);
    unkColorField.append(unkColorLbl, unkColorRow);
    unkRow.appendChild(unkColorField);

    unkCard.appendChild(unkRow);
    root.appendChild(unkCard);
  }

  _render() {
    if (!this.shadowRoot) return;
    if (this._hass) {
      this._hasRenderedWithHass = true;
    }

    this.shadowRoot.replaceChildren();
    const style = document.createElement('style');
    style.textContent = EDITOR_CSS;
    this.shadowRoot.appendChild(style);

    const root = document.createElement('div');
    root.className = 'editor-root';

    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    for (const [id, label] of [
      ['devices', 'Appareils'],
      ['sources', 'Sources'],
      ['display', 'Affichage'],
    ]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = this._activeTab === id ? 'tab-btn is-active' : 'tab-btn';
      btn.textContent = label;
      btn.addEventListener('click', () => {
        this._activeTab = id;
        this._render();
      });
      tabs.appendChild(btn);
    }
    root.appendChild(tabs);

    if (this._activeTab === 'devices') {
      this._renderDevicesTab(root);
    } else if (this._activeTab === 'sources') {
      this._renderSourcesTab(root);
    } else {
      this._renderDisplayTab(root);
    }

    this.shadowRoot.appendChild(root);
  }
}

if (!customElements.get('shelly-like-energy-flow-card-editor')) {
  customElements.define('shelly-like-energy-flow-card-editor', ShellyLikeEnergyFlowCardEditor);
}

if (!customElements.get('shelly-like-energy-flow-card')) {
  customElements.define('shelly-like-energy-flow-card', ShellyLikeEnergyFlowCard);
}

class LegacyShellyEnergyPeriodCard extends ShellyLikeEnergyFlowCard {}
if (!customElements.get('shelly-energy-period-card')) {
  customElements.define('shelly-energy-period-card', LegacyShellyEnergyPeriodCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'shelly-like-energy-flow-card')) {
  window.customCards.push({
    type: 'shelly-like-energy-flow-card',
    name: 'Shelly-like Energy Flow Card',
    description: `Flux d’énergie par période (pièces et appareils, style Shelly) avec éditeur visuel et sélecteur de période intégré ou synchronisé (v${CARD_VERSION})`,
  });
}
})();
