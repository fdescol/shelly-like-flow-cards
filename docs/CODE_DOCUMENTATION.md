# Documentation technique du code — Shelly-like Flow Cards

Ce document s'adresse aux développeurs souhaitant comprendre l'architecture interne, modifier les cartes, construire le bundle ou contribuer au projet.

---

## 1. Structure du dépôt & Pipeline de build

```text
shelly-like-flow-cards/
├── .github/workflows/
│   └── release.yml                     # CI : build + vérif + upload release asset
├── dist/
│   └── shelly-like-flow-cards.js       # Bundle combiné unique (Marketplace / HACS)
├── docs/
│   ├── CODE_DOCUMENTATION.md           # Ce document
│   └── FONCTIONNEMENT.md               # Spécification fonctionnelle et calculs
├── scripts/
│   └── build.mjs                       # Assembleur ESM zéro dépendance + contrôle syntaxe
├── src/
│   ├── shelly-like-power-flow-card.js  # Source autonome carte Puissance (v3.0.1)
│   └── shelly-like-energy-flow-card.js # Source autonome carte Énergie (v2.0.0)
├── hacs.json                           # Manifeste HACS / Home Assistant Marketplace
├── package.json                        # Scripts npm (build, check)
├── LICENSE                             # Licence MIT
└── README.md                           # Guide d'utilisation
```

### Fonctionnement de `scripts/build.mjs`
Les deux fichiers dans `src/` sont volontairement **autonomes et sans bundler externe** (Rollup/Webpack/Lit ne sont pas requis) afin de pouvoir être déployés tels quels ou inspectés directement.

Comme ils partagent certains identifiants globaux (`CARD_VERSION`, `TILE_HEIGHT`, `TILE_GAP`, `TILE_STRIDE`, `DEFAULT_COLORS`, `CARD_CSS`, `EDITOR_CSS`, `sharedSheet`, `CARD_TEMPLATE`, `slugifyId`, `resolveEntityAreaId`, `formatAreaName`, `cloneConfig`), `scripts/build.mjs` :
1. Lit les deux fichiers `src/*.js` et valide chacun individuellement via `new vm.Script(raw, { filename })`.
2. Extrait `CARD_VERSION` de chaque module.
3. Enveloppe chaque carte dans une **IIFE isolée** `(() => { 'use strict'; ... })();` pour garantir l'absence totale de collision de portée lors de l'exécution combinée.
4. Valide la syntaxe du bundle complet généré.
5. En mode `--check`, compare octet par octet (après normalisation `\r\n` → `\n`) le résultat calculé avec `dist/shelly-like-flow-cards.js`.

---

## 2. Architecture globale

```mermaid
flowchart LR
  HA["Home Assistant Frontend (hass)"] -->|"states / areas / entities / devices"| PowerCard["ShellyLikePowerFlowCard"]
  HA -->|"states / areas / entities / devices"| EnergyCard["ShellyLikeEnergyFlowCard"]
  HA -->|"hass.connection._energy_* (collection)"| EnergyCard
  HA -->|"WS recorder/statistics_during_period"| EnergyCard

  PowerCard -->|"Shadow DOM + adoptedStyleSheets"| PowerUI["SVG Sankey + Canvas Particles + Tile Pool"]
  EnergyCard -->|"Shadow DOM + adoptedStyleSheets"| EnergyUI["SVG Sankey (Hover) + Tile Pool + Period Bar"]

  HA -->|"loadCardHelpers() + ha-selector"| Editors["Power / Energy CardEditor"]
  Editors -->|"CustomEvent config-changed"| HA
```

### Éléments personnalisés enregistrés (`customElements.define`)

| Tag HTML | Classe | Rôle |
| --- | --- | --- |
| `shelly-like-power-flow-card` | `ShellyLikePowerFlowCard` | Carte Puissance temps réel |
| `shelly-like-power-flow-card-editor` | `ShellyLikePowerFlowCardEditor` | Éditeur visuel de la carte Puissance |
| `shelly-energy-flow-card` | `LegacyShellyEnergyFlowCard` | Alias rétrocompatible héritant de `ShellyLikePowerFlowCard` |
| `shelly-like-energy-flow-card` | `ShellyLikeEnergyFlowCard` | Carte Énergie par période |
| `shelly-like-energy-flow-card-editor` | `ShellyLikeEnergyFlowCardEditor` | Éditeur visuel de la carte Énergie |
| `shelly-energy-period-card` | `LegacyShellyEnergyPeriodCard` | Alias rétrocompatible héritant de `ShellyLikeEnergyFlowCard` |

Les deux cartes principales sont également poussées dans `window.customCards` (avec garde anti-doublon) pour apparaître dans le sélecteur visuel *"Ajouter une carte"* de Home Assistant.

---

## 3. Cycle de vie des Web Components

Les classes `ShellyLikePowerFlowCard` et `ShellyLikeEnergyFlowCard` étendent directement `HTMLElement` (Web Components natifs) :

1. **`constructor()`** :
   - Crée le Shadow Root (`mode: 'open'`) et injecte la feuille de style partagée via `shadowRoot.adoptedStyleSheets = [sharedSheet]` (avec fallback `<style>` si `adoptedStyleSheets` n'est pas supporté).
   - Clone `CARD_TEMPLATE.content.cloneNode(true)` une seule fois et met en cache les références DOM dans `this._els`.
   - Initialise les écouteurs d'événements :
     - `gridBtn` / `solarBtn` → `this._openMoreInfo(...)` (et `mouseenter`/`mouseleave` sur Énergie pour la surbrillance).
     - `zeroCheckbox` → persistance `localStorage` + `_updateView(true)`.
     - `roomsViewBtn` / `devicesViewBtn` → `_setViewMode('rooms' | 'devices')`.
     - Sur Énergie uniquement : boutons de granularité (`granBtns`), `prevPeriodBtn`, `nextPeriodBtn`, `todayPeriodBtn`.
2. **`setConfig(config)`** :
   - Valide `config.grid_entity` (lève une `Error` explicite sinon).
   - Normalise les options par défaut, stocke `this._rawRooms` et `this._rawDevices`.
   - Appelle `_resolveCollections()` pour préparer `_deviceItems` et `_roomItems`.
   - Restaure `this._viewMode` et `this._showZero` depuis `localStorage` (si présent).
   - Appelle `_rebuildTilePool()`, `_syncTheme()`, `_triggerAnim()`, `_updateView(true)` (et `_applyPeriodSelectorMode()` sur Énergie).
3. **`set hass(hass)`** :
   - Met à jour `this._hass`.
   - Appelle `_resolveCollections()` : ne reconstruit le pool DOM de tuiles (`_rebuildTilePool()`) que si la signature calculée `_resolvedMetaSig` a changé.
   - Met à jour le thème (`_syncTheme()`).
   - Sur Puissance : rafraîchit immédiatement les valeurs (`_updateView(false)`).
   - Sur Énergie : rattache la collection d'énergie si en mode `page`, ou lance `_fetchStatistics()` au premier passage / changement de métadonnées en mode `inline`.
4. **`connectedCallback()` / `disconnectedCallback()`** :
   - Monte/démonte `ResizeObserver` sur `.sankey-col` (recalcul canvas/SVG au redimensionnement).
   - Monte/démonte les écouteurs `matchMedia('(prefers-color-scheme: dark)')`, `matchMedia('(prefers-reduced-motion: reduce)')` et `document.visibilitychange`.
   - Libère les `requestAnimationFrame` (`cancelAnimationFrame`), timers de polling (`_collPollTimer`) et désabonnements collection (`_unsubEnergy`).
5. **`getCardSize()` & `getGridOptions()`** :
   - `getCardSize()` retourne `11` en mode étendu, `7` en mode réduit (pour le layout Masonry historique).
   - `getGridOptions()` retourne `{ columns: 'full', min_columns: 6, rows: 'auto' }` pour permettre le dimensionnement automatique dans les vues **Sections** de Home Assistant.
6. **`static getConfigElement()` & `static getStubConfig()`** :
   - Retournent l'élément éditeur associé et la configuration minimale générée lors de l'ajout depuis l'interface Lovelace.

---

## 4. Fonctions utilitaires & Méthodes internes clés

### Helpers partagés (portée module)

| Fonction | Carte(s) | Rôle |
| --- | --- | --- |
| `cleanPowerSensorName(rawName)` / `cleanEnergySensorName(rawName)` | Puissance / Énergie | Supprime les suffixes redondants (`(puissance)`, `(power)`, `(énergie)`, `(energy)`…). |
| `slugifyId(text)` | Les deux | Normalise les accents (`NFD`) et produit un identifiant YAML propre `[a-z0-9_]+`. |
| `resolveEntityAreaId(hass, entityId, explicitArea)` | Les deux | Résout `area_id` via `explicitArea` → `hass.entities` → `hass.devices`. |
| `formatAreaName(areaObj)` | Les deux | Retourne le nom de l'aire HA (et traduit `all_house` / `All House`). |
| `cloneConfig(cfg)` | Les deux | Clone profond sécurisé via `structuredClone` avec fallback JSON. |
| `formatPowerParts(watts)` / `formatPower(watts)` | Puissance | Formate en `W` (< 1000 W) ou `kW` (≥ 1000 W). |
| `formatEnergyParts(wh)` / `formatEnergy(wh)` | Énergie | Formate en `Wh` (< 10 Wh) ou `kWh` (2 décimales < 100 kWh, 1 décimale < 1000 kWh, entier au-delà). |
| `cubicPoint(p0, p1, p2, p3, t)` & `cubicTangent(...)` | Puissance | Évaluation de position et de vecteur tangent sur courbe de Bézier cubique pour orienter les particules canvas. |
| `computeInlineRange(granularity, offset)` | Énergie | Calcule `{ start: Date, end: Date }` pour `day`, `week` (lundi → dimanche), `month`, `year`. |
| `chooseStatsPeriod(start, end)` | Énergie | Sélectionne `'month'`, `'day'` ou `'hour'` selon la durée de la plage. |
| `formatPeriodLabel(start, end)` | Énergie | Formate la plage de dates en `fr-FR` pour la pilule et la barre inline. |
| `extractStatEnergyWh(rows)` | Énergie | Somme les `change` horaires/journaliers du Recorder, avec repli sur `lastSum - firstSum`. |

### Méthodes internes principales

- **`_resolveCollections()`** : résout `devices` puis construit `resolvedRooms` (soit depuis `_rawRooms`, soit par regroupement automatique sur `area` / `subtitle`). Calcule `_resolvedMetaSig` pour éviter de détruire/recréer inutilement le DOM à chaque événement HA.
- **`_rebuildTilePool()`** : pré-crée une tuile DOM (`.room-tile`) par élément actif + une tuile optionnelle `__unknown__` et le bouton `.show-more-tile`, tous positionnés en `position: absolute; top: 0` et animés via `transform: translateY(...)` afin d'obtenir des transitions de tri fluides à 60 fps.
- **`_computeData()`** : agrège les valeurs sources et cibles et trie les entrées par valeur décroissante.
- **`_updateView(forceAnimation)`** :
  - Met à jour les tuiles Sources, l'état des badges (`Injection`), le total en en-tête et les tuiles Cibles.
  - Gère le masquage des valeurs nulles (`.is-hidden`) : les tuiles masquées reçoivent `opacity: 0 !important; visibility: hidden; pointer-events: none` et sont parquées dans la hauteur du conteneur afin de ne jamais gonfler le `.rooms-track`. Le sélecteur `.room-tile.is-idle:not(.is-unknown):not(.is-hidden)` garantit l'absence de conflit de spécificité CSS.
  - Calcule `trackHeight = Math.max(210, visibleSlots * TILE_STRIDE - TILE_GAP)` et déclenche `_redrawSankey()`.

---

## 5. Géométrie Sankey (`_redrawSankey()`)

La méthode `_redrawSankey()` mesure en direct les boîtes englobantes (`getBoundingClientRect()`) de `gridBtn`, `solarBtn` et de chaque tuile visible par rapport à `.sankey-col` :

1. **Constantes de mise en page** :
   - `TILE_HEIGHT = 54`, `TILE_GAP = 10`, `TILE_STRIDE = 64`.
   - Bord droit côté source : bornes verticales `top + 14` à `bottom - 14`, hauteur utile `srcSpan = max(24, bottom - top)`.
2. **Largeur côté source** :
   - Chaque ruban occupe `max(2.2, tgt.share * srcSpan)`, mis à l'échelle par `scale = sumRaw > srcSpan ? srcSpan / sumRaw : 1` pour tenir exactement dans la tuile source.
3. **Largeur côté cible et anti-débordement multi-sources** :
   - Chaque tuile a une largeur cible globale `totalW1` bornée entre `2.5 px` et `maxTileEdge = TILE_HEIGHT * 0.70` (`37.8 px`).
   - En présence d'une seule source : `w1 = tgt.totalW1`, centré sur `tgt.centerY`.
   - En présence de **2 sources (`Réseau` + `Solaire`)** : l'épaisseur disponible `avail = max(3, tgt.totalW1 - gap)` (`gap = 2` si `totalW1 > 8`, sinon `1`) est répartie proportionnellement selon `activeSources[0].power / activeSourceTotal`, avec un plancher de `1.5 px` par ruban et un plafond strict `maxTotal = TILE_HEIGHT * 0.74` (`39.96 px`). Si `wGrid + wSolar + gap > maxTotal`, un facteur `k` réduit proportionnellement les deux bandes pour éviter qu'un ruban ne déborde au-dessus ou en dessous de la tuile.
4. **Courbes et dégradés SVG** :
   - Points de contrôle horizontaux : `c1x = width * 0.46`, `c2x = width * 0.54`.
   - Chaque ruban est un `<path class="sankey-path">` fermé délimité par deux courbes de Bézier cubiques (bord haut et bord bas), rempli par un `<linearGradient gradientUnits="userSpaceOnUse">` allant de `src.color` vers `tgt.color`.

---

## 6. Moteur d'animation

- **Puissance (`_startLoop` + `_reconcileParticles`)** :
  - Chaque ruban actif génère entre `2` et `7` particules selon le ratio de puissance, réparties sur des voies transversales (`lane ∈ [-0.28, +0.28]`).
  - `_syncCanvasResolution()` ajuste le `<canvas>` au `devicePixelRatio` (borné à `2`).
  - À chaque frame, la boucle met à jour `p.t = (p.t + p.speed * dt) % 1` (`dt` borné à `0.05 s`), calcule la tangente `Math.atan2(tan.dy, tan.dx)` et trace un tiret blanc arrondi dont l'opacité suit `sin(t * π) * 0.85`.
  - Pendant les transitions CSS de tuiles (`now < _animUntil`, durée `650 ms`), `_redrawSankey()` est rappelé à chaque frame pour maintenir l'alignement rubans ↔ tuiles en mouvement.
- **Énergie (`_ensureAnimLoop`)** :
  - Aucune boucle permanente : `_ensureAnimLoop()` tourne uniquement pendant les `650 ms` de `_animUntil` puis exécute un dernier rendu stabilisé (`_settledNeedsDraw`) avant de remettre `this._rafId = null`.

---

## 7. Intégration Home Assistant Energy & WebSocket Recorder (`shelly-like-energy-flow-card`)

### Requête WebSocket (`_fetchStatistics`)
```js
const res = await this._hass.callWS({
  type: 'recorder/statistics_during_period',
  start_time: start.toISOString(),
  end_time: end.toISOString(),
  statistic_ids: statIds,
  period: chooseStatsPeriod(start, end), // 'hour' | 'day' | 'month'
  types: ['change', 'sum'],
  units: { energy: 'Wh' },
});
```
- **Déduplication & cache** : `_lastFetchedRangeKey` évite de relancer la même requête si la plage et la liste d'entités n'ont pas changé.
- **Protection anti-race-condition** : un compteur monotone `_fetchSeq` garantit qu'une réponse réseau tardive d'une période précédente est ignorée si l'utilisateur a déjà changé de date entre-temps.

---

## 8. Thèmes, Shadow DOM et Variables CSS

Les styles utilisent `CSSStyleSheet` partagé et des variables CSS définies sur `:host([data-theme='light'])` et `:host([data-theme='dark'])` (par défaut : `dark` jusqu'à résolution de `_syncTheme()`).

Variables CSS principales (carte) :
- `--card-bg`, `--card-border`, `--card-shadow`, `--text-primary`, `--title-color`, `--accent`, `--focus-ring`
- `--glow-grid`, `--glow-solar`, `--idle-src-bg`, `--idle-src-border`, `--idle-src-text`, `--idle-src-shadow`
- `--export-bg`, `--export-border`, `--export-text`
- `--room-tile-bg`, `--room-tile-shadow`
- `--neutral-tile-bg`, `--neutral-tile-border`, `--neutral-tile-name`, `--neutral-tile-num`, `--neutral-tile-unit`, `--neutral-tile-shadow`, `--neutral-tile-shadow-text`
- `--pill-bg`, `--pill-border`, `--pill-text`, `--period-bg`, `--period-border`, `--period-text` (Énergie)
- `--seg-bg`, `--seg-border`, `--seg-text`, `--seg-active-bg`, `--seg-active-border`, `--seg-active-text`
- `--less-bg`, `--less-bg-hover`, `--less-border`, `--less-text`, `--less-text-hover`, `--chevron-color`

Variables CSS de l'éditeur :
- `--ed-surface`, `--ed-card`, `--ed-border`, `--ed-muted`, `--ed-primary` (mappées sur les variables natives Home Assistant `--card-background-color`, `--secondary-background-color`, `--divider-color`, `--secondary-text-color`, `--primary-color`).

---

## 9. Éditeur visuel natif (`*CardEditor`)

Les deux classes éditeur (`ShellyLikePowerFlowCardEditor` et `ShellyLikeEnergyFlowCardEditor`) fonctionnent en JavaScript vanilla sans framework :

1. **Chargement paresseux de `<ha-selector>`** (`_ensureHelpers`) : appelle `window.loadCardHelpers()` et précharge les éléments de formulaire Lovelace si `<ha-selector>` n'est pas encore défini.
2. **Préservation du focus lors de la saisie** :
   - Lorsqu'un champ texte/nombre/couleur est modifié au clavier, `_updateDevice(idx, patch, { rerender: false })` et les champs Sources/Affichage émettent `config-changed` sans reconstruire le DOM de l'éditeur.
   - `setConfig(config)` compare `JSON.stringify(incoming)` à `this._lastEmittedJson` afin d'ignorer l'écho immédiat renvoyé par Home Assistant et ne jamais faire perdre le focus ou la position du curseur.
3. **Architecture en 3 onglets (`_activeTab`)** :
   - `_renderDevicesTab(root)` : panneau dépliable de découverte (`_renderDiscoverList`) + cartes d'édition par appareil (`ha-selector` pour `entity` et `area`).
   - `_renderSourcesTab(root)` : sélecteurs `grid_entity`, `grid_return_entity` (Énergie), liste `solar_entities`, champs de libellés et bloc `Inconnu`.
   - `_renderDisplayTab(root)` : mode du sélecteur de période (Énergie), titres, vue par défaut, `collapsed_count`, `show_zero`, `theme`.

---

## 10. Développement, Vérification et Publication

### Commandes locales
```bash
# Reconstruire dist/shelly-like-flow-cards.js depuis src/
npm run build

# Vérifier la syntaxe des sources + cohérence de dist/
npm run check

# Vérification syntaxique directe
node --check src/shelly-like-power-flow-card.js
node --check src/shelly-like-energy-flow-card.js
node --check dist/shelly-like-flow-cards.js
```

### Workflow de release (Marketplace / HACS)
1. Mettre à jour `CARD_VERSION` dans le ou les fichiers `src/*.js` modifiés.
2. Exécuter `npm run build` et commiter `src/` + `dist/shelly-like-flow-cards.js`.
3. Créer un tag sémantique et le pousser sur GitHub :
   ```bash
   git tag v1.0.0
   git push origin main --tags
   ```
4. Publier une *GitHub Release* depuis ce tag : le workflow [`.github/workflows/release.yml`](.github/workflows/release.yml) vérifie le build et attache automatiquement `dist/shelly-like-flow-cards.js` comme asset de release pour Home Assistant Marketplace / HACS.
