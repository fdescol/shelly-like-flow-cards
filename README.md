# Shelly-like Flow Cards pour Home Assistant

Deux cartes Lovelace personnalisées pour Home Assistant, inspirées du diagramme de flux énergétique Shelly :

1. **`custom:shelly-like-power-flow-card`** (`v3.0.1`) — Flux de **puissance instantanée en temps réel** (`W` / `kW`) avec animation fluide de particules sur les rubans Sankey.
2. **`custom:shelly-like-energy-flow-card`** (`v2.0.0`) — Flux d'**énergie cumulée sur période** (`Wh` / `kWh`) alimenté par l'historique Recorder de Home Assistant, avec rendu statique haute performance (0 % CPU au repos) et sélecteur de période intégré ou synchronisé avec la page.

Compatible avec **Home Assistant Marketplace** (natif depuis HA `2026.11+`), **HACS**, et l'installation manuelle. Aucune dépendance externe, compatible **tous capteurs de puissance/énergie** (Shelly, Zigbee, prise connectée, pince ampèremétrique, onduleur solaire, compteur réseau / téléinformation, ESPHome, template…).

---

## Aperçu

### Flux de puissance temps réel — Mode Sombre (vue Pièces)
![Flux de puissance temps réel en mode sombre (vue Pièces)](docs/images/power-flow-dark.png)

### Flux de puissance temps réel — Mode Clair (vue Appareils)
![Flux de puissance temps réel en mode clair (vue Appareils)](docs/images/power-flow-light.png)

### Flux d'énergie par période — Mode Sombre (sélecteur de période intégré)
![Flux d'énergie par période en mode sombre avec sélecteur de période intégré](docs/images/energy-flow-dark.png)

---

## Comparatif des deux cartes

| Fonctionnalité | `shelly-like-power-flow-card` | `shelly-like-energy-flow-card` |
| --- | --- | --- |
| **Grandeur mesurée** | Puissance instantanée (`W`, `kW`) | Énergie consommée/produite (`Wh`, `kWh`, `MWh`) |
| **Source des données** | États temps réel `hass.states` | Statistiques long terme (`recorder/statistics_during_period`) |
| **Rendu & animation** | Rubans SVG + particules animées sur `<canvas>` | Rubans SVG statiques (transition 650 ms à la demande, 0 % CPU au repos) |
| **Surbrillance interactive** | — | Survol souris des sources ou tuiles pour isoler les flux |
| **Badges de répartition** | — | Pourcentage `%` de la consommation affiché sur chaque tuile |
| **Sources supportées** | `Réseau` (import/export négatif) + `Solaire` (multi-entités, option `invert_solar`) | `Réseau` + `grid_return_entity` (injection) + `Solaire` (autoconsommation) |
| **Sélecteur de période** | Temps réel uniquement | `page` (carte native `energy-date-selection`) **ou** `inline` (`Jour \| Semaine \| Mois \| Année`) |
| **Vues & regroupement** | `Pièces \| Appareils` + agrégation auto par `area` HA + photos de pièces HA | `Pièces \| Appareils` + agrégation auto par `area` HA + photos de pièces HA |
| **Éditeur visuel natif** | Oui (3 onglets + découverte universelle des capteurs `power`) | Oui (3 onglets + découverte universelle des capteurs `energy`) |
| **Thèmes** | `auto` (suit Home Assistant Light/Dark), `dark`, `light` | `auto` (suit Home Assistant Light/Dark), `dark`, `light` |
| **Alias rétrocompatible** | `custom:shelly-energy-flow-card` | `custom:shelly-energy-period-card` |

---

## Installation

> **Précision sur la terminologie Home Assistant (2026+)** :
> Dans les versions récentes de Home Assistant, les anciens *Add-ons* ont été renommés en **Apps** (*Paramètres > Apps*), tandis que les cartes de tableau de bord et extensions communautaires passent par le **Marketplace** (*Paramètres > Marketplace*, qui intègre HACS nativement via `hacs.json`).
> Ce dépôt fournit un bundle unique `dist/shelly-like-flow-cards.js` contenant **les deux cartes** afin qu'une seule ressource suffise lors de l'installation via Marketplace / HACS.

### Méthode 1 : Home Assistant Marketplace / HACS (recommandée)

1. Ouvrez **Paramètres > Marketplace** (ou **HACS > Interface** sur les versions antérieures).
2. Ouvrez le menu **⋮ > Dépôts personnalisés**.
3. Ajoutez l'URL de ce dépôt GitHub dans la catégorie **Tableau de bord** (*Dashboard* / *Lovelace*).
4. Recherchez **Shelly-like Flow Cards**, puis cliquez sur **Télécharger / Installer**.
5. Home Assistant enregistre automatiquement la ressource `/hacsfiles/shelly-like-flow-cards/shelly-like-flow-cards.js` (qui embarque les deux cartes).
6. Rechargez votre navigateur (`Ctrl+F5` ou `Cmd+Shift+R`).

### Méthode 2 : Installation manuelle (bundle combiné ou fichiers séparés)

#### Option A — Bundle combiné (les 2 cartes en 1 fichier)
1. Téléchargez [`dist/shelly-like-flow-cards.js`](dist/shelly-like-flow-cards.js) et copiez-le dans `/config/www/shelly-like-flow-cards.js`.
2. Dans Home Assistant : **Paramètres > Tableaux de bord > ⋮ > Ressources > + Ajouter une ressource** :
   - **URL** : `/local/shelly-like-flow-cards.js?v=1.0.0`
   - **Type** : `Module JavaScript`

#### Option B — Fichiers individuels (1 seule carte au choix)
Vous pouvez également copier uniquement [`src/shelly-like-power-flow-card.js`](src/shelly-like-power-flow-card.js) et/ou [`src/shelly-like-energy-flow-card.js`](src/shelly-like-energy-flow-card.js) dans `/config/www/` et déclarer la ou les ressources correspondantes en tant que `Module JavaScript`.

---

## Éditeur visuel natif

Les deux cartes disposent d'un **éditeur visuel natif intégré** directement accessible depuis le bouton *Modifier* de la carte dans Home Assistant. Aucun YAML n'est requis pour démarrer.

Il est structuré en **3 onglets** :

1. **Appareils** :
   - **Découverte automatique** de tous les capteurs non encore configurés :
     - Carte Puissance : tout `sensor.*` avec `device_class: power` ou unité `W` / `kW` (hors puissance apparente `VA` et réactive `var`).
     - Carte Énergie : tout `sensor.*` avec `device_class: energy` ou unité `Wh` / `kWh` / `MWh`.
   - Filtrage par texte, sélection multiple et ajout en un clic (*Ajouter sélection* ou `+`).
   - Modification de chaque appareil : nom affiché, entité principale, pièce Home Assistant (`area`), couleur, icône MDI, image personnalisée, entités supplémentaires/à soustraire, réordonnancement (`↑`/`↓`) et suppression.
2. **Sources** :
   - Sélection du capteur **Réseau** (`grid_entity`) et, pour la carte Énergie, du capteur d'**injection réseau** (`grid_return_entity`).
   - Liste dynamique des capteurs **Solaire / PV** (`solar_entities`), option `invert_solar` sur la carte Puissance (utile si les onduleurs/prises remontent une puissance négative).
   - Personnalisation des libellés et sous-titres (`Réseau`, `Solaire`) ainsi que du poste résiduel `Inconnu`.
3. **Affichage** :
   - **Mode du sélecteur de période** (carte Énergie) : synchronisé avec la page (`page`) ou barre intégrée (`inline`) avec période par défaut (`day`, `week`, `month`, `year`).
   - Titres (`rooms_title`, `devices_title`), vue par défaut (`rooms` / `devices`), libellés des boutons de vue, nombre de tuiles en mode réduit (`collapsed_count`), affichage des valeurs nulles (`show_zero`) et thème (`auto`, `dark`, `light`).

---

## Exemples de configuration YAML

### 1. Carte Puissance temps réel (Option 2 — liste unique `devices`)

C'est la configuration recommandée : vous déclarez uniquement vos appareils dans `devices`. La carte regroupe automatiquement les appareils par pièce grâce à leur `area` Home Assistant et récupère les photos de pièces définies dans *Paramètres > Pièces, étiquettes et zones*.

```yaml
type: custom:shelly-like-power-flow-card
rooms_title: Puissance par pièce
devices_title: Puissance par appareil
grid_entity: sensor.grid_power
grid_name: Réseau
grid_subtitle: Compteur principal
solar_entities:
  - sensor.solar_inverter_power
solar_name: Solaire
solar_subtitle: Panneaux PV
invert_solar: false
collapsed_count: 5
show_zero: false
show_unknown: true
theme: auto
devices:
  - entity: sensor.fridge_power
    name: Réfrigérateur
    area: cuisine
    color: '#f97316'
  - entity: sensor.desk_pc_power
    name: Bureau
    area: bureau
    color: '#a855f7'
  - entity: sensor.washing_machine_power
    name: Lave-linge
    area: buanderie
    color: '#06b6d4'
```

### 2. Carte Énergie synchronisée avec le sélecteur de la page

Idéal dans un tableau de bord *Énergie* ou une vue contenant déjà la carte native `type: energy-date-selection` :

```yaml
type: energy-date-selection
```

```yaml
type: custom:shelly-like-energy-flow-card
period_selector_mode: page
rooms_title: Énergie par pièce
devices_title: Énergie par appareil
grid_entity: sensor.grid_energy
grid_return_entity: sensor.grid_energy_returned
solar_entities:
  - sensor.solar_energy
collapsed_count: 6
show_zero: false
show_unknown: true
devices:
  - entity: sensor.fridge_energy
    name: Réfrigérateur
    area: cuisine
    color: '#f97316'
  - entity: sensor.desk_pc_energy
    name: Bureau
    area: bureau
    color: '#a855f7'
```

### 3. Carte Énergie autonome (sélecteur de période intégré)

Pour utiliser la carte sur n'importe quel tableau de bord sans ajouter `energy-date-selection` :

```yaml
type: custom:shelly-like-energy-flow-card
period_selector_mode: inline
default_period: week
grid_entity: sensor.grid_energy
grid_return_entity: sensor.grid_energy_returned
solar_entities:
  - sensor.solar_energy
devices:
  - entity: sensor.heat_pump_energy
    name: Pompe à chaleur
    area: salon
    color: '#10b981'
```

### 4. Exemple avancé : `rooms` explicites, multi-entités et `subtract_entities`

Si vous avez un disjoncteur global (ex. tableau garage) qui inclut un sous-compteur déjà affiché séparément (ex. borne VE), utilisez `entities` + `subtract_entities` pour éviter le double comptage :

```yaml
type: custom:shelly-like-power-flow-card
grid_entity: sensor.grid_power
default_view: rooms
rooms:
  - id: garage_autres
    name: Garage (hors borne VE)
    area: garage
    color: '#eab308'
    entities:
      - sensor.garage_main_power
    subtract_entities:
      - sensor.ev_charger_power
  - id: borne_ve
    name: Borne VE
    area: garage
    color: '#3b82f6'
    entity: sensor.ev_charger_power
```

---

## Référence complète des options YAML

### Options communes aux deux cartes

| Clé | Type | Défaut | Description |
| --- | --- | --- | --- |
| `grid_entity` | `string` | **Requis** | Entité du compteur réseau principal (`W`/`kW` pour Puissance, `Wh`/`kWh`/`MWh` pour Énergie). |
| `grid_name` | `string` | `'Réseau'` | Libellé de la tuile source Réseau. |
| `grid_subtitle` | `string` | `'Compteur réseau'` | Sous-titre affiché en bas de la tuile Réseau. |
| `solar_entities` | `string[]` | `[]` | Liste des capteurs de production solaire (additionnés). |
| `solar_entity` | `string` | `undefined` | Raccourci mono-capteur solaire (si `solar_entities` absent). |
| `solar_name` | `string` | `'Solaire'` | Libellé de la tuile source Solaire. |
| `solar_subtitle` | `string` | `'Prises PV'` | Sous-titre de la tuile Solaire. |
| `devices` | `DeviceItem[]` | `[]` | Liste des appareils suivis (Option 2 : génère aussi automatiquement la vue `Pièces` si `rooms` est absent). |
| `rooms` | `RoomItem[]` | `[]` | Liste manuelle explicite des pièces (prioritaire sur l'agrégation auto si renseignée). |
| `items` | `RoomItem[]` | `[]` | Alias hérité pour `rooms` (ignoré si `rooms` ou `devices` est fourni). |
| `title` | `string` | `''` | Titre fixe de secours utilisé si `rooms_title` ou `devices_title` n'est pas défini. |
| `rooms_title` | `string` | `'Puissance par pièce'` / `'Énergie par pièce'` | Titre affiché en mode vue Pièces. |
| `devices_title` | `string` | `'Puissance par appareil'` / `'Énergie par appareil'` | Titre affiché en mode vue Appareils. |
| `default_view` | `'rooms' \| 'devices'` | `'rooms'` | Vue active au premier chargement (avant mémorisation utilisateur dans `localStorage`). |
| `rooms_label` | `string` | `'Pièces'` | Libellé du bouton de vue Pièces dans l'en-tête. |
| `devices_label` | `string` | `'Appareils'` | Libellé du bouton de vue Appareils dans l'en-tête. |
| `collapsed_count` | `number` | `5` | Nombre maximum de tuiles visibles avant le bouton *Afficher N de plus*. |
| `show_zero` | `boolean` | `true` | État initial de la case *Afficher 0 W* / *Afficher 0 kWh* (modifiable en direct et persisté). |
| `show_unknown` | `boolean` | `true` | Affiche une tuile `Inconnu` représentant la part non mesurée par les capteurs configurés. |
| `unknown_name` | `string` | `'Inconnu'` | Libellé de la tuile non mesurée. |
| `unknown_color` | `string` | `'#64748b'` | Couleur du ruban et du contour de la tuile non mesurée. |
| `theme` | `'auto' \| 'dark' \| 'light'` | `'auto'` | Thème visuel. `auto` suit `hass.themes.darkMode` puis `prefers-color-scheme`. |

### Options spécifiques à `shelly-like-power-flow-card`

| Clé | Type | Défaut | Description |
| --- | --- | --- | --- |
| `invert_solar` | `boolean` | `false` | Inverse le signe des capteurs solaires (utile si un capteur remonte `-450 W` en production, comme certaines prises Shelly bidirectionnelles). |

> **Note import/export sur `grid_entity`** : si `grid_entity` devient négatif (`< -1 W`), la carte affiche automatiquement un badge **Injection** sur la tuile Réseau et met l'import réseau à `0 W`.

### Options spécifiques à `shelly-like-energy-flow-card`

| Clé | Type | Défaut | Description |
| --- | --- | --- | --- |
| `grid_return_entity` | `string` | `''` | Entité mesurant l'énergie réinjectée vers le réseau (`Wh`/`kWh`) sur la période. Permet de calculer l'autoconsommation réelle (`solarTotal - gridExport`). |
| `period_selector_mode` | `'page' \| 'inline'` | `'page'` | `'page'` : synchronise la période avec la carte `energy-date-selection` de la page. `'inline'` : affiche une barre intégrée `Jour \| Semaine \| Mois \| Année` + navigation `‹` / `›` / `Actuel`. |
| `default_period` | `'day' \| 'week' \| 'month' \| 'year'` | `'day'` | Granularité initiale en mode `inline`. |
| `collection_key` | `string` | `''` | Clé explicite de collection Énergie Home Assistant (ex. `'energy_mon_dashboard'`), utile si plusieurs sélecteurs coexistent ou sur un tableau de bord personnalisé. |

### Schéma d'un élément `devices[]` ou `rooms[]`

| Propriété | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifiant interne unique (généré automatiquement depuis `entity` ou `name` si omis). |
| `name` | `string` | Nom affiché sur la tuile. Pour `devices`, déduit du `friendly_name` nettoyé si omis ; pour `rooms`, déduit de l'aire HA. |
| `entity` | `string` | Entité capteur principale. |
| `entities` | `string[]` | Liste d'entités à additionner (prioritaire sur `entity` si présente et non vide). |
| `subtract_entities` | `string[]` | Liste d'entités à soustraire de la somme (bornée à `0`). |
| `area` | `string` | `area_id` Home Assistant (résolu automatiquement depuis `hass.entities` / `hass.devices` si omis). Sert au regroupement automatique en mode Pièces et fournit l'image de fond. |
| `subtitle` | `string` | Sous-titre optionnel (en vue Appareils, affiche le nom de la pièce par défaut). |
| `icon` | `string` | Icône MDI (ex. `mdi:fridge`), affichée en badge en vue Appareils. |
| `color` | `string` | Couleur hexadécimale du ruban Sankey et du halo de la tuile. |
| `image` | `string` | URL d'image de fond personnalisée (remplace la photo de l'aire HA si définie). |

---

## Rétrocompatibilité & Dépannage

- **Anciens noms de cartes** : les types `custom:shelly-energy-flow-card` et `custom:shelly-energy-period-card` restent enregistrés comme alias afin de ne casser aucun tableau de bord existant.
- **L'éditeur n'affiche pas un capteur** : vérifiez que l'entité commence par `sensor.` et possède bien un `device_class` (`power` ou `energy`) ou une unité reconnue (`W`, `kW` / `Wh`, `kWh`, `MWh`). Les capteurs déjà présents dans `Sources` ou `Appareils` sont volontairement masqués de la liste de découverte pour éviter les doublons.
- **La carte Énergie affiche 0 kWh alors que les capteurs fonctionnent** : les statistiques long terme (`recorder`) de Home Assistant sont compilées toutes les heures. Un capteur fraîchement créé ou sans `state_class: total_increasing` / `total` n'apparaîtra qu'après enregistrement dans le Recorder.
- **En mode `page`, le sélecteur ne pilote pas la carte** : assurez-vous qu'une carte `type: energy-date-selection` est présente sur la même vue Lovelace, ou passez `period_selector_mode: inline`. En cas de tableau de bord personnalisé spécifique, vous pouvez aussi renseigner `collection_key`.

---

## Documentation complémentaire

- [Description du fonctionnement](docs/FONCTIONNEMENT.md) — Logique métier, formules de calcul réseau/solaire/inconnu, agrégation Option 2, gestion des périodes et moteur Sankey.
- [Documentation technique du code](docs/CODE_DOCUMENTATION.md) — Architecture Web Components, cycle de vie, géométrie Bézier, WebSocket Recorder, variables CSS et éditeur visuel.

## Licence

Distribué sous licence [MIT](LICENSE).
