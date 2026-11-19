# Charte graphique du web Walima

> **À lire avant toute page web** (vitrine, espace utilisateur, administration).
> Le site vitrine fait foi : en cas de doute, ouvrir la page équivalente du site
> (`src/app/features/vitrine/presentation/`) et faire pareil.
> Code partagé : `src/styles/walima-ui.css` (jetons `--wl-*` et classes `wl-*`, importé par `src/styles.css`).

## 1. Règles d'or

1. **Mêmes couleurs, mêmes formes, mêmes mouvements** que le site vitrine. Ne rien inventer.
2. **Jamais d'emoji ni de pictogramme texte** (✓ ◐ 🤝…). Icônes = SVG « trait » (voir §7).
3. **Pas de fond noir.** Fonds clairs ou bleu de marque ; le plus sombre autorisé est le bleu nuit `#16306B`.
4. **L'orange n'est qu'un accent** (bouton d'action forte, pastille, halo). Jamais un grand aplat, jamais un texte long.
5. **Tout texte en français**, `lang="fr"`, accents corrects.
6. **Accessibilité** : contraste suffisant, focus visible, `aria-label` sur les boutons-icônes, mouvements coupés si `prefers-reduced-motion`.
7. **Aucune donnée inventée** (chiffres, avis, noms) dans l'interface publique. Exemples de montants : le dire.

## 2. Couleurs

| Rôle | Nom | Valeur | Jeton |
|---|---|---|---|
| Texte, titres, fonds sombres | Bleu nuit | `#16306B` | `--wl-nuit` |
| Action principale, liens | Bleu | `#1B44BC` | `--wl-bleu` |
| Dégradés, survols clairs | Bleu vif | `#4F7BFF` | `--wl-bleu-vif` |
| Fonds pâles, sur-titres sur fond sombre | Bleu pâle | `#9DB6FF` | `--wl-bleu-pale` |
| Accent (rare) | Orange du logo | `#F0A030` (clair `#F6B34F`) | `--wl-or`, `--wl-or-clair` |
| Page | Fond | `#F4F6FB` / `#EEF2FB` | `--wl-fond`, `--wl-fond-2` |
| Cartes, champs | Surface | `#FFFFFF` | `--wl-surface` |
| Texte courant | Gris bleuté | `#4A5A85` | `--wl-texte-doux` |
| Légendes, aides | Discret | `#6B7A9E` | `--wl-discret` |
| Filets, bordures | Bordure | `#DDE3EF` | `--wl-bordure` |
| Succès | Vert | `#166534` sur `#DCFCE7` | `--wl-ok`, `--wl-ok-fond` |
| Attention | Ambre | `#8A5A00` sur `#FDF1DA` | `--wl-attention`, `--wl-attention-fond` |
| Erreur | Rouge | `#B42318` sur `#FDE8E6` | `--wl-danger`, `--wl-danger-fond` |

Seule exception : le vert WhatsApp `#25D366` (couleur de marque tierce, bouton flottant).
Aucune autre couleur (pas de violet, pas de vert citron, pas de rose).

## 3. Dégradés

| Usage | Valeur |
|---|---|
| **Boutons principaux (pages d'authentification, espace utilisateur, administration)** | **linear-gradient(110deg, #16306B 20%, #1B44BC 100%)**, le même dégradé que le héros de l'accueil (--wl-degrade-hero) ; au survol le dégradé glisse (ackground-position: 100% 0) |
| Pastille d'icône | `linear-gradient(135deg, #4F7BFF, #1B44BC)` (`--wl-degrade-bouton`) |
| Bandeau, carte vedette, section tarifs | `linear-gradient(135deg, #16306B 0%, #1B44BC 55%, #4F7BFF)` (`--wl-degrade-bandeau`) |
| Bandeau de chiffres | `linear-gradient(120deg, #1B44BC, #4F7BFF 70%, #7FA0FF)` (`--wl-degrade-chiffres`) |
| Vague de bas de section | `linear-gradient(#4F7BFF, #9DB6FF)` |
| Halo de fond (clair) | `radial-gradient(… rgb(27 68 188 / .10), transparent 70%)` et un halo orange à `.10` |
| Panneau visuel d'une page d'authentification, bandeau d'appel | fond #16306B + halos gb(79 123 255 / .6), gb(27 68 188 / .9) et un halo orange .28 (jamais de bleu pastel, jamais de violet) |
| Halo de héros (sombre) | `radial-gradient(… rgb(27 68 188 / .6), transparent 70%)` sur `#16306B` |

## 4. Typographie

- Police : **Inter** (400, 500, 600, 700), déjà chargée dans `index.html`. Repli : `system-ui`.
- **Montserrat 800** uniquement pour les titres de la page Services et du bandeau des pages intérieures.
- Échelle : titre de page `clamp(1.75rem, 3.4vw, 2.5rem)` 700 · titre de héros `clamp(2.1rem, 4.3vw, 3.9rem)` 700 majuscules ·
  titre de carte `1.0625–1.25rem` 600/700 · texte `.875–.9375rem` · légende `.75rem`.
- Interligne du texte : `1.6` à `1.75`. Titres : `1.1` à `1.2`.
- Sur-titre de section : `✱` interdit (c'est un pictogramme) → utiliser la pastille `wl-badge`.

## 5. Formes, espacements, ombres

- Rayons : cartes `1.25–1.5rem` · champs et boutons `.5rem` · pilules `999px` · petites cartes de prix `.35rem`.
- Ombre de carte `0 10px 30px rgb(22 48 107 / .12)` ; au survol `0 18px 36px rgb(22 48 107 / .18)`.
- Sections : `padding: 4.5–5rem 0` (3rem sur mobile). Conteneur : largeur `min(100% - 2rem, 64rem)`
  (`69.5rem` pour l'accueil).
- Grilles : 3 colonnes de cartes, `gap: 1.25–1.9rem` ; une seule colonne sous `62rem`.
- Focus : `0 0 0 3px rgb(27 68 188 / .16)` + bordure bleue (jeton `--wl-focus`).

## 6. Composants (classes de `walima-ui.css`)

| Composant | Classes | Remarques |
|---|---|---|
| Bouton principal | `wl-btn` | **Dégradé du héros** (bleu nuit vers bleu), texte blanc ; survol : monte de 2 px et le dégradé glisse |
| Bouton orange | `wl-btn wl-btn-or` | Réservé au site public (appels à l'action de la vitrine) ; pas dans l'authentification ni l'administration |
| Bouton secondaire | `wl-btn wl-btn-vide` | Contour fin |
| Bouton destructif | `wl-btn wl-btn-danger` | Suppressions, retraits |
| Bouton pilule à flèche | `v-btn` (vitrine) | Réservé au site public |
| Champ | `wl-champ` > `wl-label` + `wl-saisie` | Étiquette au-dessus, jamais seulement un placeholder |
| Aide / erreur / succès | `wl-aide`, `wl-erreur`, `wl-succes` | Message d'erreur : `role="alert"` |
| Carte | `wl-carte` (+ `wl-carte-survol`) | Blanche, ombre douce |
| Carte vedette | `wl-carte wl-carte-bleue` | Dégradé bandeau, texte blanc |
| Pastille / état | `wl-badge`, `-ok`, `-attention`, `-danger` | Statuts (payé, en retard…) |
| Tableau | `wl-tableau` | Entêtes en majuscules, survol de ligne bleu très pâle |

Modèles à copier :

- **Page d'authentification** : `src/app/core/auth/auth-cadre.ts` (carte à deux moitiés, visuel fluide à droite,
  cartes qui défilent) et les pages `connexion.ts`, `inscription.ts`, `mot-de-passe-oublie.ts`. Champ de code secret :
  `auth-champ-pin.ts` (4 chiffres, œil pour afficher/masquer).
- **Bandeau de page intérieure** : `vitrine-bandeau.ts`.
- **Questions dépliables** : `vitrine-accordeon.ts` (couleurs réglables par variables CSS).
- **Cartes de prix** : `vitrine-tarifs.ts`.
- **Phrases d'erreur** : `shared/message-erreur.ts` (`messageDErreur`).

## 7. Icônes et images

- Icônes : SVG en ligne, `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`,
  `stroke-linecap="round"`, `stroke-linejoin="round"`, taille 16–26 px, `aria-hidden="true"`.
  Pastille d'icône : rond ou carré arrondi en dégradé bouton, icône blanche.
- Photos : `public/photos/` (Pexels, libres de droits), rayon `.75–1.5rem`, jamais d'étirement (`object-fit: cover`).
  Remplacer par de vraies photos de Walima dès qu'on en a, sous le même nom de fichier.
- Captures de l'application : `public/captures/`, **sans nom, photo ni numéro de personne réelle**, dans un cadre
  `border: 6px solid #16306B; border-radius: 1.9rem`.

## 8. Animations et transitions

Tout est coupé si `prefers-reduced-motion: reduce`. Aucune animation ne doit bloquer la lecture.

| Besoin | Règle |
|---|---|
| Survol d'une carte | Monte de 8 px + ombre de survol, `.3s ease` |
| Survol d'un bouton | Monte de 2 px, fond bleu nuit (bleu) ou orange clair (orange), `.2s` |
| Lien de navigation | Soulignement qui se déploie de gauche à droite, `.25s` |
| Icône dans une carte | Tourne de −8° et grossit de 12 % au survol de la carte |
| Entrée au chargement | `wl-entree` / `v-entree` : les enfants montent en cascade (`.1s` d'écart) |
| Entrée au défilement | `wl-anim` (monte), `wl-anim-g` (gauche), `wl-anim-d` (droite), `wl-anim-z` (zoom), `wl-anim-t` (bascule 3D) ; variantes alternées dans une même grille |
| Transition de page | Fondu + montée de 1 rem, `.5s` |
| Éléments décoratifs | `wl-flotte` : va-et-vient de 0,9 rem, 5 s, `alternate` |
| Accordéon | Hauteur via `grid-template-rows: 0fr → 1fr`, `.35s` |
| Interrupteur | Pastille qui glisse, `.3s` avec léger rebond |

Pièges : ne **jamais** mettre `animation-fill-mode: both/forwards` sur un élément qui a un survol en `transform`
(l'état final de l'animation écrase le survol) — utiliser `backwards`.

## 9. Modèles par type d'écran

### Site public (vitrine)
Navbar blanche commune (ne pas la modifier), bandeau de titre sur les pages intérieures, sections alternant fond
blanc et fond `#F4F6FB`, pied de page bleu nuit. Ne pas ajouter de lien dans la navbar sans accord.

### Espace utilisateur (proposition à valider)
- Fond `--wl-fond`, contenu en cartes `wl-carte` ; en-tête blanc avec logo et nom de l'utilisateur.
- Grandes icônes et montants en chiffres **et en lettres** (règle d'accessibilité du produit).
- Un seul bouton orange par écran (l'action qui engage de l'argent : payer, retirer, cotiser).
- Mode sombre via `data-theme='sombre'` (jetons déjà prévus).

### Administration (espace utilisateur connecté et administration générale) : composants PrimeNG
**Décision : les pages d'administration utilisent les composants PrimeNG** (tableaux, formulaires, boîtes de dialogue,
menus, sélecteurs de date, notifications…). On ne recode pas ce que PrimeNG fournit.

- État actuel : PrimeNG 21 est installé (avec `@angular/cdk` et `@primeuix/themes`). Le thème est dans `src/app/core/theme/walima-theme.ts` (préréglage Aura recoloré) et branché par `providePrimeNG` dans `app.config.ts`. **Ne pas le dupliquer : l'étendre.**
- **Modèle d'écran à copier** : le compte utilisateur, `src/app/features/espace/presentation/` (coque `espace-coque.ts` : menu latéral blanc, liens et icônes bleus, logo `walima_logo_horizontal.svg`, sans barre de défilement + barre du haut + barre d'onglets mobile ; accueil `espace-page.ts` ; icônes `esp-icone.ts`) et les pages `portefeuille`, `tontines`, `epargne`, `retrait`, `commerce`, `catalogue`, `fidelite`, `mesures-organisation`. Une page = `<div class="wl-page">` + `<header>` (`h1.wl-page-titre` + `p.wl-page-sous`), rendu en héros (style du bandeau final de la vitrine) par `walima-ui.css` + cartes `wl-carte` ; formulaires en `label.wl-champ` + `pInputText` / `p-select` ; boutons `pButton` ; retours en toasts (`src/app/shared/retours.ts`), jamais de `p-message` ; état qui dure : encart `wl-attention` / `wl-info` / `wl-erreur` + toast à l'arrivée ; listes `p-table` ; états `p-tag`. L'administration générale réutilise la même coque en changeant le menu. Une nouvelle entrée de menu = une ligne dans `espace-coque.ts` + une icône dans `esp-icone.ts`.
- **Le thème PrimeNG doit reprendre cette charte, pas l'inverse** : préréglage basé sur Aura, couleur primaire = palette
  bleue (`--wl-bleu` en 500/600, `--wl-bleu-vif`, `--wl-nuit` en 900), surfaces claires `--wl-fond` / `--wl-surface`,
  rayon `0.5rem` pour les champs et boutons, police Inter, focus `--wl-focus`. Mode sombre branché sur
  `data-theme='sombre'` (`darkModeSelector`). Aucun violet ni vert par défaut de PrimeNG ne doit rester.
- Équivalences : bouton principal = `p-button` primaire avec le **dégradé du héros** (`--wl-degrade-hero`, fond animé au survol comme `wl-btn`) · bouton secondaire = `outlined` · suppression = sévérité « danger » · champs = `pInputText`,
  `p-password`, `p-select`, `p-datepicker` · tableaux = `p-table` · états = `p-tag` (couleurs ok / attention / danger du §2) ·
  retours = `p-toast` · confirmations = `p-confirmdialog`.
- On garde les classes `wl-*` pour ce que PrimeNG ne couvre pas (cartes, bandeaux, dégradés) et les **mêmes animations** (§8).
- Pas de style en dur dans les composants PrimeNG : passer par le préréglage de thème.

#### Mise en page de l'administration générale (proposition à valider)
- Menu latéral bleu nuit `#16306B` (logo version claire), zone de contenu `--wl-fond`, barre haute blanche.
- Tableaux `wl-tableau` dans des `wl-carte` ; filtres au-dessus ; états en `wl-badge`.
- Chiffres clés en cartes `wl-carte-bleue`. Mêmes champs et boutons que partout.
- Confirmation obligatoire (fenêtre) avant toute action destructive, bouton `wl-btn-danger`.

## 10. Checklist avant de rendre une page

- [ ] Couleurs uniquement de la table du §2, pas de fond noir.
- [ ] Aucun emoji ni caractère-pictogramme ; icônes SVG trait.
- [ ] Champs avec étiquette, erreurs en `role="alert"`, états de chargement et de liste vide.
- [ ] Survols, transitions et entrées conformes au §8, coupés en `prefers-reduced-motion`.
- [ ] Testé en 1440 px et en mobile (sous 40 rem).
- [ ] `ng build` passe ; classes préfixées (`wl-`, `auth-`, `v-`) pour ne pas entrer en collision avec `styles.css`
  (attention : `.carte`, `.alerte`, `.panneau` y existent déjà).
