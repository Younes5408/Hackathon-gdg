# Juste Prix: design and functions spec

Build the app exactly as described here. Do not change the palette, type, spacing, layout, wording or flows, and do not add screens or features that are not listed.

The name "Juste Prix" is a placeholder (possibly "Medina" later). Keep it in one variable.

## 1. Product

- **Problem:** tourists often overpay for taxis, restaurants, hotels and groceries.
- **Solution:** before paying, the user scans, types or says what they want to buy. The app returns a fair price range, a verdict on the seller's price, a negotiation tip, a Darija phrase when there is one, and the reasons.
- **Qualities:** very easy to use (1â€“2 taps), readable at a glance in a busy market, calm and not "vibecoded".
- **UI language:** French. **Currency:** DH. **City:** Oujda (Hay Lazaret).
- **Stack:** Expo React Native with TypeScript and Expo Router for Android and iOS. The Express API is served over HTTP.

## 2. Design system

### Tokens

```css
:root {
  /* Primary blue */
  --blue-950:#0B2340; --blue-900:#12335A; --blue-800:#194A82; --blue-700:#1F5FA8; /* primary action */
  --blue-600:#2F74C4; --blue-500:#4B8EDB; --blue-300:#A9CBF1; --blue-200:#CFE2F7;
  --blue-100:#E5F0FB; --blue-50:#F2F7FD;
  /* Cool neutrals */
  --ink:#0F2238; --text:#2B3B50; --muted:#5E6E83; --subtle:#8A99AC;
  --line:#E2E9F1; --line-strong:#CBD7E4; --bg:#F4F7FB; --surface:#FFFFFF;
  /* Verdict colours: meaning only, never decoration */
  --fair:#17885C; --fair-bg:#E2F4EB; --fair-soft:#BFE6D3;
  --warn:#A86A06; --warn-bg:#FDF1D8; --warn-soft:#F6D995;
  --over:#C93C3C; --over-bg:#FBE8E8; --over-soft:#F2BDBD;
  /* Type */
  --font:"Inter",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  --fs-xs:12px; --fs-sm:13px; --fs-base:15px; --fs-md:17px; --fs-lg:20px; --fs-xl:24px; --fs-2xl:32px; --fs-3xl:40px;
  /* Spacing, 4 px grid */
  --s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:20px; --s6:24px; --s8:32px; --s10:40px;
  /* Radii */
  --r-sm:10px; --r-md:14px; --r-lg:20px; --r-xl:28px; --r-full:999px;
  /* Soft blue-tinted shadows */
  --sh-1:0 1px 2px rgba(18,51,90,.06),0 1px 1px rgba(18,51,90,.04);
  --sh-2:0 6px 16px -6px rgba(18,51,90,.14),0 2px 4px rgba(18,51,90,.05);
  --sh-3:0 18px 40px -12px rgba(18,51,90,.28);
  /* Motion */
  --ease-out:cubic-bezier(.2,.8,.2,1); --ease-sharp:cubic-bezier(.05,.7,.2,1);
  --t-fast:150ms; --t-med:240ms; --t-slow:380ms;
  --nav-h:76px;
}
```

Category colours (icon tile background / icon):

| Category | Background | Icon |
|---|---|---|
| Taxi | `#FFF4D6` | `#9A6B00` |
| Restaurant | `#FDEBE3` | `#B4532A` |
| HÃ´tel | `#EDE9FB` | `#5B47B8` |
| Courses | `#E3F4EC` | `#1C7A50` |

### Type and icons
- Inter variable, self-hosted. Tabular numbers everywhere; `font-feature-settings:"cv11","ss01"`.
- Body 15 px, line height 1.45. Headings in `--ink`, letter spacing -0.015em.
- Page title 32/700. Section title 17/650. Price range 44/750, letter spacing -0.035em.
- Line icons in the Lucide style (names below), inline SVG. No emoji.

### Layout
- Mobile first. On screens wider than 500 px, show a 390 Ã— 844 phone frame (radius 48, dark `#10233B` bezel, fake 9:41 status bar) on a soft pale-blue backdrop. At 500 px and below, full screen with no frame.
- Side padding 20 px. Gaps between blocks 14â€“22 px. Scrollbars hidden.
- Touch targets at least 44 px.

### Components
| Component | Spec |
|---|---|
| Card | White, radius 20, `--sh-2`, 1 px faint border |
| Primary button | Height 52, radius 14, `--blue-700`, white, 600; hover `--blue-800`; disabled `--blue-200`; pressed scale .98 |
| Ghost button | `--blue-100` background, `--blue-800` text |
| Icon button | 44 Ã— 44, radius 14; "soft" = white with border; "glass" = translucent dark with 12 px blur (on camera) |
| Filter pill | Height 38, fully round, white with border; selected `--blue-900` with white text |
| Segmented control | Rounded track, selected segment white; dark glass version on camera, `--blue-100` version elsewhere |
| Verdict chip | Round, height 28 (small 24), icon + label, verdict colour on its pale background |
| Banner | Radius 14, icon + bold title + short text, verdict colours; "idle" version in blue |
| List row | Min height 64, 40 px category icon tile, title + meta, right-aligned chip and saving, 1 px dividers |
| Number field | Height 56, radius 14, 20 px bold value, "DH" suffix, blue focus ring |
| Bottom actions | Sticky, two equal buttons, fading into the background |
| Toast | Dark `--blue-950` pill at the top, green check, disappears after 2.2 s |
| Top bar | Back chevron, centred title, optional right action |

### Fair-price bar (the key visual)
- 10 px rounded track, gradient from `--blue-100` through `--line` to `--over-soft`.
- Green zone from min to max, with a 3 px white halo. Min and max written in green underneath.
- Seller's price: a 4 Ã— 24 px vertical marker in the verdict colour, with a tag above showing the amount.
- Scale runs from `floor(min Ã— 0.5)` to `ceil(max(max Ã— 1.6, asked Ã— 1.1))`. Marker clamped to 3â€“97 %.
- The marker slides with `--ease-sharp` when the price changes.

### Motion
| Element | Motion |
|---|---|
| Screen change | Blocks fade in and rise 8 px, 380 ms |
| Home scan button | Ring pulses outward every 2.8 s |
| Weekly bars | Grow from the bottom, 40 ms stagger |
| Scan frame | Light beam sweeps up and down (2.2 s); frame shrinks to .92 and turns light blue on capture |
| Result sheet on scan | Slides up with `--ease-sharp` |
| Taxi route | Line draws itself in 1.4 s |
| Agent progress | Spinning sparkle; each step goes pending â†’ spinner â†’ blue check |
| Mic listening | Button widens from 52 to 96 px, turns red, shows 5 animated bars |

Respect `prefers-reduced-motion` by turning animations off.

## 3. Navigation

Tab bar, 5 items: **Accueil** (`house`), **Taxi** (`car-taxi-front`), **Scanner** (`scan-line`, raised 56 px blue button in the centre), **Historique** (`history`), **Profil** (`user`). Active tab in `--blue-700`.

The tab bar is hidden on Scan, Result and Demander un prix.

Routes: `#/`, `#/scan?mode=produit|menu`, `#/result/:id?asked=N&from=scan|taxi|ask`, `#/taxi`, `#/ask?cat=hotel|restaurant|courses|taxi`, `#/history`, `#/profile`.

## 4. Screens

Order on each screen is top to bottom.

### 4.1 Accueil
1. Location line "Hay Lazaret, Oujda" and "Bonjour, explorateur". Bell button with red dot â†’ Profile.
2. **Hero card**, blue gradient with faint wave lines: "Scannez. / Estimez. / Ã‰conomisez." (26/750), subtitle "Pointez un produit ou un menu : le juste prix en 3 secondes.", and a 112 px white round **Scanner** button â†’ Scan.
3. **Search bar** "DÃ©crivez ce que vous voulez payerâ€¦" with a mic square â†’ Demander un prix.
4. "Que voulez-vous vÃ©rifier ?": 4 tiles. Taxi â†’ Taxi; Restaurant â†’ Scan (menu); HÃ´tel â†’ Demander (hÃ´tel); Courses â†’ Scan (produit).
5. **Weekly card:** "Ã‰conomisÃ© cette semaine", total, "N vÃ©rifications Â· N prix renÃ©gociÃ©s", link "Tout voir" â†’ History, 7 bars L M M J V S D (today `--blue-700`, days with savings `--blue-500`, others `--blue-200`).
6. "Analyses rÃ©centes" with link "Historique": 3 rows, each â†’ its result.

### 4.2 Scan (dark, full screen)
- Live rear camera. Without camera access, show an illustrated scene (olives with a 35 DH tag, or a paper menu).
- Top: close (`x`) â†’ Home; segmented **Produit / Menu**; torch (`zap`).
- Middle: 4 white corner brackets with beam (250 Ã— 250; 230 Ã— 330 for menu). Hint "Cadrez le produit et son prix" or "Cadrez le menu en entier".
- Bottom: import photo (`image`, analyses at once); 80 px white shutter "Analyser"; keyboard â†’ Demander un prix.
- On capture: controls fade out, agent progress sheet slides up, then Result.
- Error: "Analyse impossible" / "VÃ©rifiez la connexion puis rÃ©essayez."; the user can retry.

### 4.3 Result (single item)
1. Top bar: back, category name, bookmark (save).
2. Category icon, item title, detail.
3. Price card: "Juste prix estimÃ©", "25 â€“ 31 DH", unit, fair-price bar. Taxi also shows Distance and DurÃ©e tiles.
4. Field "Prix annoncÃ© par le vendeur". Bar and banner update live while typing.
5. Verdict banner. Empty field: "Entrez le prix annoncÃ© pour savoir s'il est juste."
6. "Conseil de nÃ©gociation" card (`lightbulb`).
7. "Phrase utile en darija" card, if any: Darija, French, speaker button that reads the **French** translation.
8. "Pourquoi ce prix ?" collapsible, open by default: check list and "Estimation de l'agent Â· N prix comparÃ©s".
9. Bottom: **Nouvelle vÃ©rification** (back to where the user came from) and **Enregistrer** (toast "AjoutÃ© Ã  votre historique").

Verdict rules:

| Condition | Label | Colour | Banner text |
|---|---|---|---|
| asked < min | Bonne affaire | fair | "X DH sous le juste prix. Vous pouvez accepter." |
| min â‰¤ asked â‰¤ max | Juste prix | fair | "Ce prix est dans la fourchette habituelle." |
| max < asked â‰¤ max Ã— 1.2 | Un peu cher | warn | "X DH au-dessus. NÃ©gociez un peu." |
| asked > max Ã— 1.2 | Trop cher | over | "X DH au-dessus du juste prix." |

### 4.4 Result (menu)
- Title "Restaurant", then restaurant name and "Menu Â· 5 plats analysÃ©s".
- Summary banner: "N plat au-dessus du juste prix" or "Tous les prix sont justes", with "X plats sur Y sont au bon prix."
- Dish list: name, "juste min â€“ max DH", quoted price, verdict chip. Overpriced rows have a red left edge and pale red fade.
- Then tip and reasons. Buttons: **Scanner un autre menu**, **Enregistrer**.

### 4.5 Taxi
1. "Taxi" / "Le juste prix de votre course, avant de monter."
2. Trip card: **DÃ©part** (prefilled with the area) and **Destination** ("Gare d'Oujda"), dotted rail, swap button.
3. Stylised map (210 px) with blue route along the streets and a chip "11,0 km Â· 24 min".
4. Segmented **Petit taxi / Grand taxi** and **Jour / Nuit**.
5. **Analyser le prix** â†’ agent progress below â†’ Result.
6. Note: "Estimation basÃ©e sur les tarifs au compteur et 120 trajets similaires."

### 4.6 Demander un prix
1. Top bar with back.
2. Pills **HÃ´tel, Restaurant, Courses, Taxi**.
3. Text box "DÃ©crivez ce que vous voulez payerâ€¦", hint "Ã‰crivez ou dictez en franÃ§ais" ("Je vous Ã©couteâ€¦" while listening), mic button.
4. "Exemples", two per category; tapping one fills the box:
   - HÃ´tel: "Chambre double, 2 nuits, centre-ville"; "Riad pour 4 personnes, 1 nuit"
   - Restaurant: "Tajine poulet citron pour une personne"; "ThÃ© Ã  la menthe en terrasse"
   - Courses: "1 kg de clÃ©mentines au marchÃ©"; "Huile d'argan, 250 ml"
   - Taxi: "Taxi de Hay Lazaret Ã  la gare"; "Grand taxi pour l'aÃ©roport"
5. Bottom button **Estimer le juste prix**, disabled under 3 characters.

Voice uses the browser's speech recognition (`fr-FR`). If unavailable, type a sample request word by word.

### 4.7 Historique
1. "Historique" / "Vos vÃ©rifications et vos Ã©conomies."
2. Summary card: total saved, tall weekly chart, 3 figures: vÃ©rifications, prix dÃ©jÃ  justes, average % reduction "aprÃ¨s nÃ©gociation".
3. Scrollable filters: Tout, Taxi, Restaurant, HÃ´tel, Courses.
4. Rows grouped by day; empty state "Aucune vÃ©rification dans cette catÃ©gorie."

### 4.8 Profil
- Card "Explorateur" / "Voyageur Ã  Oujda depuis lundi".
- Rows: Langue (FranÃ§ais), Devise d'affichage (Dirham (DH)), Ville (Oujda), Alertes prix (ActivÃ©es), ConfidentialitÃ©, Aide et contact. Display only for now.
- Fine print: "Les prix sont des estimations de l'agent Ã  partir de relevÃ©s rÃ©cents. Ils ne remplacent pas un tarif officiel."

## 5. Agent and data

### Request
`estimate({ kind: "scan"|"menu"|"ask"|"taxi", query?, image? }, onStep)`, sent as multipart `POST /api/estimate`. Use OpenAI to identify the scanned item and generate the estimate; do not use mock data.

### Response
```
{ id, cat, title, detail, min, max, unit, asked?, samples, why: [], tip,
  phrase?: { darija, fr }, distance?, duration? }
Menu: { id, cat, title, detail, samples, dishes: [{ name, min, max, asked }], why: [], tip }
```

### Progress steps shown while waiting
| Kind | Steps |
|---|---|
| scan | Identification de l'article â†’ Recherche des prix Ã  Oujda â†’ Calcul de la fourchette juste |
| menu | Lecture du menu â†’ Comparaison avec 64 restaurants â†’ VÃ©rification plat par plat |
| ask | ComprÃ©hension de la demande â†’ Recherche des prix comparables â†’ Calcul de la fourchette juste |
| taxi | Calcul de l'itinÃ©raire â†’ Tarif au compteur d'Oujda â†’ Ajustement trafic et horaire |

## 6. Fix these while building
## 6. Fix these while building
- The shutter must capture the current camera frame and send it as `image`. Today only imported photos are sent.
- Every example must return a matching item. Today "ThÃ© Ã  la menthe en terrasse" and "Huile d'argan, 250 ml" return clementines.
- **Enregistrer** and the bookmark should really add the check to the history. Today they only show the toast.
- Petit/Grand taxi, Jour/Nuit and the destination should be sent with the request. Today they change nothing.


## 7. Carte des zones touristiques

La carte est distincte de la carte Taxi et couvre plusieurs villes touristiques marocaines. Elle affiche une image satellite statique avec des taches colorées par zone. Zones de référence initiales : la médina d’Essaouira et Jemaa el-Fna à Marrakech. Ces zones sont considérées comme très fréquentées par les touristes et à risque élevé de surfacturation. Afficher ce niveau de façon qualitative; ne pas inventer de taux, de nombres de signalements ou de montants. Les indicateurs chiffrés ne seront affichés qu’à partir de données vérifiées collectées par l’application.
