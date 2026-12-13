# Description fonctionnelle — Shelly-like Flow Cards

Ce document décrit le fonctionnement détaillé des deux cartes (**Puissance temps réel** et **Énergie sur période**), leurs modèles de calcul, la résolution automatique des pièces Home Assistant et le comportement de l'interface utilisateur.

---

## 1. Vue d'ensemble du flux énergétique

Les deux cartes suivent le même principe visuel inspiré du tableau de bord Shelly Energy :

```
  [ Sources (gauche) ]  ──── Rubans Sankey proportionnels ────>  [ Cibles triées (droite) ]
     • Réseau                                                       • Pièces ou Appareils
     • Solaire (optionnel)                                          • Tuile "Inconnu" (optionnelle)
```

- **Colonne de gauche (Sources)** :
  - La tuile **Réseau** est toujours présente et représente l'énergie/puissance soutirée au réseau public.
  - La tuile **Solaire** n'apparaît que si au moins un capteur solaire est configuré (`solar_entities` ou `solar_entity`).
  - Lorsqu'une source est active (`> 0.5 W` ou `> 0.5 Wh`), elle adopte un dégradé coloré (bleu `#2684ff` pour le réseau, ambre/orange `#ffa726` pour le solaire) avec un halo lumineux. Sinon, elle bascule dans un style neutre atténué.
- **Colonne centrale (Sankey)** :
  - Chaque cible active reçoit un ruban courbe par source active, proportionnel à la part de la cible dans le total consommé.
  - Lorsqu'il y a deux sources actives (`Réseau` et `Solaire`), le point d'arrivée sur le bord gauche de chaque tuile est **divisé proportionnellement** entre la part Réseau et la part Solaire, avec un fin espace séparateur (`1 px` à `2 px`).
- **Colonne de droite (Cibles)** :
  - Les tuiles sont triées dynamiquement par **valeur décroissante** (`> 0.05 W/Wh` de différence, sinon ordre de configuration conservé).
  - La tuile `Inconnu` (si `show_unknown: true`) participe au tri comme n'importe quelle autre tuile.
  - Au-delà de `collapsed_count` tuiles visibles (par défaut `5`), le surplus est regroupé dans une tuile interactive **Afficher N de plus** affichant la somme des éléments masqués. Un clic déplie ou replie la liste (**Réduire**).

---

## 2. Modèles de calcul

### 2.1 Carte Puissance (`shelly-like-power-flow-card`)

À chaque mise à jour de `hass.states` :

1. **Lecture des capteurs** (`_readWatts`) :
   - Les valeurs exprimées en `kW` sont automatiquement converties en `W` (`val * 1000`).
   - Les capteurs indisponibles ou non numériques valent `0`.
2. **Source Réseau (`grid_entity`)** :
   - Lecture signée (`allowNegative: true`).
   - `gridImport = max(0, rawGrid)`
   - `gridExport = rawGrid < -1 ? abs(rawGrid) : 0` (affiche le badge `Injection X W` dans la tuile Réseau).
3. **Source Solaire (`solar_entities`)** :
   - Somme de toutes les entités solaires ; si `invert_solar: true`, le signe est inversé avant le bornage à `>= 0`.
   - `totalSource = gridImport + solarPower`.
4. **Cibles (Pièces ou Appareils)** :
   - Pour chaque élément actif : `power = max(0, sum(entities) - sum(subtract_entities))`.
   - En mode multi-entités, l'entité qui consomme le plus à l'instant `t` devient `primaryEntity` : cliquer sur la tuile ouvre sa fenêtre native Home Assistant `hass-more-info`.
5. **Poste non mesuré (`Inconnu`)** :
   - `unknownPower = max(0, totalSource - sumRooms)`.
   - Permet de visualiser instantanément la consommation non instrumentée (éclairage, veille, appareils sans prise connectée).

### 2.2 Carte Énergie (`shelly-like-energy-flow-card`)

Les valeurs proviennent des statistiques horaires/journalières/mensuelles du Recorder (converties en `Wh` via `units: { energy: 'Wh' }`).

1. **Sources et autoconsommation** :
   - `gridImport = max(0, Wh(grid_entity))`
   - `gridExport = max(0, Wh(grid_return_entity))` (ou `0` si non configuré)
   - `solarTotal = sum(Wh(solar_entities))`
   - `solarUsed = max(0, solarTotal - gridExport)` — part de la production solaire réellement consommée par le logement (le reste ayant été injecté sur le réseau).
   - `totalHome = max(0, gridImport + solarTotal - gridExport)` — consommation nette totale du logement sur la période.
2. **Affichage des sources** :
   - La tuile Réseau affiche `gridImport`, plus un badge `Injection X kWh` si `gridExport > 0.5 Wh`.
   - La tuile Solaire affiche `solarUsed` (autoconsommation), et si `gridExport > 0.5 Wh`, un sous-titre détaillé (`Prod. totale • Injecté`) lorsque `solar_subtitle` est conservé à sa valeur par défaut.
3. **Cibles et pourcentages** :
   - Chaque cible calcule `energy = max(0, sum(entities) - sum(subtract_entities))`.
   - `unknownEnergy = max(0, totalHome - sumItems)`.
   - Sur chaque tuile (y compris `Inconnu`), un badge affiche le pourcentage de contribution par rapport à `totalHome` (ou la somme des cibles).

---

## 3. Agrégation automatique par pièce (« Option 2 »)

Pour éviter de maintenir deux listes distinctes (`rooms` et `devices`), le mode recommandé consiste à ne configurer **que `devices`**:

1. Pour chaque appareil dans `devices`, la carte détermine son `area_id` selon la priorité suivante (`resolveEntityAreaId`) :
   - `device.area` défini explicitement dans la configuration de la carte ;
   - sinon `hass.entities[entityId].area_id` (pièce attribuée à l'entité dans HA) ;
   - sinon `hass.devices[ent.device_id].area_id` (pièce attribuée à l'appareil parent dans HA).
2. Si `rooms` n'est pas fourni dans le YAML, la carte regroupe automatiquement les appareils partageant le même `area_id` (ou le même `subtitle` à défaut, ou `'Autres'`).
3. Pour chaque pièce ainsi créée :
   - **Nom** : issu de `hass.areas[areaId].name` (avec traduction automatique de `all_house / "All House"` en `"Toute la maison"`).
   - **Image de fond** : photo officielle de la pièce dans Home Assistant (`hass.areas[areaId].picture`), sinon image du premier appareil.
   - **Couleur** : couleur du premier appareil de la pièce (ou palette par défaut).
   - **Entités** : union dédoublonnée des `entities` et `subtract_entities` des appareils de la pièce.
4. En **vue Appareils**, la même photo de pièce HA sert de fond visuel discret, complétée par le sous-titre indiquant le nom de la pièce et l'icône MDI de l'appareil.
5. Si vous renseignez explicitement `rooms:` dans le YAML, cette liste manuelle prend la priorité pour la vue Pièces tout en conservant la bascule vers `devices:`.

---

## 4. Vues, filtrage à zéro et persistance locale

Lorsqu'au moins une pièce et un appareil sont résolus (`_hasBothViews = true`), un sélecteur segmenté **`Pièces | Appareils`** apparaît dans l'en-tête, accompagné du titre dynamique correspondant (`rooms_title` / `devices_title`).

- **Case `Afficher 0 W` / `Afficher 0 kWh`** :
  - Décochée : toutes les tuiles dont la valeur est `<= 0.05` sont masquées proprement (y compris en mode étendu, sans laisser d'espace vide ni casser la hauteur du conteneur).
  - Cochée : même les appareils/pièces à l'arrêt restent visibles dans la liste.
- **Persistance `localStorage`** :
  - L'état de la case *Afficher 0* (`shelly_power_flow_show_zero:<clé>` / `shelly_energy_flow_show_zero:<clé>`) et de la vue active (`shelly_power_flow_view_mode:<clé>` / `shelly_energy_flow_view_mode:<clé>`) est sauvegardé par carte dans le navigateur.

---

## 5. Découverte universelle dans l'éditeur visuel

L'onglet **Appareils** parcourt `hass.states` pour proposer tous les capteurs compatibles non encore utilisés (ni dans `grid_entity`, ni dans `solar_entities`, ni dans `devices`) :

- **Carte Puissance** (`_discoverPowerSensors`) :
  - Préfixe `sensor.`
  - `device_class === 'power'` ou unité `'W'` / `'kW'`
  - Exclusion explicite des grandeurs non actives : `device_class` `'apparent_power'` / `'reactive_power'` et unités `'VA'` / `'var'`.
  - Nettoyage automatique du nom (`cleanPowerSensorName` retire les suffixes `(puissance)`, `(power)`, `puissance`, `power`).
- **Carte Énergie** (`_discoverEnergySensors`) :
  - Préfixe `sensor.`
  - `device_class === 'energy'` ou unité `'Wh'` / `'kWh'` / `'MWh'`.
  - Nettoyage automatique du nom (`cleanEnergySensorName` retire `(énergie)`, `(energie)`, `(energy)`, `(énergie consommée)`, etc.).

---

## 6. Gestion des périodes (Carte Énergie)

La carte Énergie supporte deux modes exclusifs pilotés par `period_selector_mode` :

### Mode `'page'` (par défaut)
- Recherche la collection énergétique native attachée à `hass.connection` dans cet ordre :
  1. `_${config.collection_key}` (si défini)
  2. `_energy_${hass.panelUrl}` (indispensable sur les tableaux de bord personnalisés où HA nomme la collection selon l'URL du panneau)
  3. `_energy` (tableau de bord Énergie standard)
- S'abonne en temps réel aux changements de dates émis par la carte `energy-date-selection` et affiche la plage sélectionnée dans une pilule dédiée en en-tête.
- Si la collection met un court instant à s'initialiser au chargement de la page, un sondage léger (`250 ms`, max 40 essais) prend le relais après avoir chargé la période par défaut mémorisée par HA (`energy-default-period-*`).

### Mode `'inline'`
- Détache l'abonnement à la collection de page et affiche une barre intégrée directement dans la carte :
  - Sélecteur de granularité : **`Jour | Semaine | Mois | Année`**
  - Boutons de navigation : **`‹`** (période précédente), **`›`** (période suivante, désactivé sur la période courante) et **`Actuel`** (retour à `offset = 0`, masqué si déjà sur la période en cours)
  - Libellé formaté en français (`13 déc. 2026`, `Décembre 2026`, `7 déc. – 13 déc. 2026`, `2026`).

### Adaptation automatique de la granularité Recorder
La méthode `chooseStatsPeriod(start, end)` sélectionne automatiquement la finesse de requête WebSocket :
- Plage > 35 jours commençant le 1er du mois → `'month'`
- Plage > 2 jours → `'day'`
- Plage ≤ 2 jours → `'hour'`

---

## 7. Rendu Sankey, performance et thèmes

- **Carte Puissance (temps réel animé)** :
  - Dessine les rubans dégradés en SVG et anime des tirets lumineux blancs sur un `<canvas>` superposé (`pointer-events: none`) calé sur les courbes de Bézier cubiques (`cubicPoint` et `cubicTangent`).
  - L'animation canvas s'adapte à la puissance relative de chaque flux, s'arrête automatiquement lorsque l'onglet est en arrière-plan (`visibilitychange` / `document.hidden`) et respecte `prefers-reduced-motion: reduce`.
- **Carte Énergie (statique zéro-CPU)** :
  - N'utilise aucun `<canvas>` et ne lance aucune boucle continue.
  - Seule une fenêtre d'animation `requestAnimationFrame` de **650 ms** (`_triggerAnim`) est déclenchée lors d'un changement de période, de vue ou de dépliage pour accompagner en douceur la transition CSS (`0.45s cubic-bezier(...)`) des tuiles avant de s'arrêter complètement.
  - Le survol souris d'une source ou d'une tuile applique la classe `has-hover` au `<svg>` et `is-highlighted` aux rubans associés pour isoler visuellement le flux inspecté.
- **Adaptation Light / Dark** :
  - Chaque carte applique un attribut `data-theme="light"` ou `data-theme="dark"` sur l'élément hôte selon `config.theme`, `hass.themes.darkMode` ou `window.matchMedia('(prefers-color-scheme: dark)')`, en basculant toutes les variables CSS (fonds, bordures, ombres, opacité des rubans et contraste des tuiles sans image).
