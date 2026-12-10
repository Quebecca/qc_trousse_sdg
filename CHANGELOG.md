# Historique des versions

## [1.7.0] - en développement

### Ajouté
- **Pied de page de navigation** (`qc-nav-footer`, nouveau composant) : section facultative placée au-dessus du pied de page du PIV. Titre du site ou du service (lien vers l'accueil, niveau réglable par `title-tag`), courte description, liens de contact (zone `links`) et jusqu'à trois colonnes de liens (zone `columns`, colonnes repérées par la classe `qc-nav-footer-column`). Trois colonnes à partir de 768 px, une en dessous. Suit le thème sombre. Disponible aussi en composant Svelte (`NavFooter.svelte`).
- **Liens vers les médias sociaux** : classes `qc-social-<réseau>` (11 réseaux) qui ajoutent l'icône décorative du réseau devant le texte du lien.
- **Étiquettes** (`qc-tag`, nouveau composant) : étiquette de navigation (un lien, vers une page interne ou, dans `qc-external-link`, vers un autre site) et étiquette avec suppression (attribut `removable`), qui émet l'événement `qc-remove` (`detail : { value, label }`) sans se retirer elle-même. Libellé sur deux lignes au plus, puis ellipse. Nom accessible par défaut en français ou en anglais selon la langue de la page, remplaçable par `aria-label`. Suit le thème sombre. Disponible aussi en composant Svelte (`Tag.svelte`).
- **Groupe d'étiquettes** (`qc-tag-group`, nouveau composant) : liste d'étiquettes (`qc-tag`), annoncée comme une liste, 8 px entre les étiquettes. Une étiquette avec suppression s'y retire d'elle-même après l'événement `qc-remove`, devenu annulable (`preventDefault()` empêche le retrait). Le focus passe à l'étiquette suivante, sinon à la précédente, sinon au groupe, et le retrait est annoncé aux lecteurs d'écran (« Filtre <libellé> retiré » ou « Filter <label> removed » selon la langue de la page, remplaçable par `remove-status-message`, marqueurs `{label}` et `{value}`). `no-auto-remove` désactive le retrait, le focus et l'annonce pour tout le groupe : l'application s'en charge. Nom de la liste par `aria-label`. Disponible aussi en composant Svelte (`TagGroup.svelte`), qui retire l'étiquette d'une liste liée (`bind:items`).
- **Coordonnées** (`qc-contact` et `qc-contact-item`, nouveau composant) : bloc qui présente les moyens de joindre un ministère, un organisme ou un service. Titre en texte brut (`title`), de niveau réglable (`header`, `h2` par défaut, apparence fixe). Chaque élément (`qc-contact-item`) prend un `type` (`date`, `hours`, `phone`, `fax`, `address`, `email`, `website`, `person`) qui fournit son icône et son libellé pour les lecteurs d'écran, en français ou en anglais selon la langue de la page, remplaçable par `label`. Bloc annoncé comme une liste. Plusieurs valeurs sous une même icône dans une liste `<ul>`, toujours sans style ; un élément vide n'est pas affiché. Suit le thème sombre. Disponible aussi en composants Svelte (`Contact.svelte`, `ContactItem.svelte`).
- **Listes** : classe `qc-list-unstyled`, liste sans puces ni numéros, sans retrait et sans marge.

### Modifié
- **Build/doc** : modification du calcul de la version affichée dans la doc, intégrant la dernière entrée du CHANGELOG.md.
- **CI** : surveillance de la branche `main` en plus de `develop`.
- **Dépôt** : `CLAUDE.md` et `.claude/` (fichiers locaux de Claude Code) ajoutés au `.gitignore`.
- **Dépôt** : `public/img/maquettes/` suivi par Git LFS (captures Figma temporaires des contrats d'API, supprimées avant la fusion d'un composant).
- **Doc** : mise à jour concernant la doc d'ajout de contenu pour quelques composants.
- **Tests** : projets Playwright mobiles (`mobile-chrome` Pixel 5, `mobile-safari` iPhone 12) réservés aux tests `@mobile`; les projets desktop les ignorent. Les cas mobiles de Tooltip, Table, Grille, Alert, PivHeader, ChoiceGroup, titres et utilitaires passent des `setViewportSize` aux projets mobiles; les autres composants et bases portent un `test.skip` `@mobile` justifié.

### Corrigé
- **Tooltip** : à exactement 768 px de large, le tooltip s'affichait en mode mobile (modale) alors que le CSS de la page est en mode desktop. Le seuil mobile est maintenant strictement inférieur au point de rupture `sm`.

## [1.6.1] - 2026-10-09

### Corrigé
- **Paquet npm** : ajout d'un `.npmignore` pour exclure du paquet publié les dossiers volumineux.

## [1.6.0] - 2026-10-09

## Migration des icônes vers Material Symbols

Les icônes du SDG passent de SVG (`mask-image`) à la font variable **Material Symbols Outlined**.
Consulter le [guide de migration](MIGRATION-ICONS.md) pour tous les détails.

## ⚠️ Changements avec impact (*breaking changes*)

- **Boutons avec icône** : les boutons contenant une icône détectent automatiquement la position de l'icône via `:has(> qc-icon:first-child)` / `:has(> qc-icon:last-child)` pour ajuster le padding à 18px côté icône. Pour que le sélecteur `:first-child` / `:last-child` fonctionne correctement, le texte du bouton doit être enveloppé dans un `<span>`. Exemple :
  ```html
  <button class="qc-button qc-primary">
      <qc-icon type="arrow_left_alt"></qc-icon>
      <span>Précédent</span>
  </button>
  ```
  
- **Icônes personnalisées (`src`)** : l'attribut `src` est désormais *legacy*. Les icônes SVG personnalisées ne s'intègrent pas visuellement avec Material Symbols (pas de variantes, pas d'héritage du `font-weight`, pas d'optical size). Les équipes doivent migrer vers un équivalent [Material Symbols](https://fonts.google.com/icons).

### Ajouté
- **Icônes** :
  - Nouveau catalogue d'icônes basée sur Material Symbols. Les anciens alias fonctionnent toujours mais affichent l'équivalent Material Symbols.
  - Nouvel attribut `use-material` sur `<qc-icon>` permettant de forcer l'utilisation du nom Material Symbols sans passer par le mapping legacy (résout les conflits de noms comme `note` vs `edit_note`).
  - Nouvel attribut `codepoint` sur `<qc-icon>` permettant d'afficher une icône Material Symbols par son codepoint Unicode, sans qu'elle soit dans le subset de la trousse. Combiné avec une inclusion dynamique `@font-face` + `unicode-range`, cela évite de recompiler la trousse.
- **Boutons** : Détection automatique de la position de l'icône. Voir note précédente.
- **qc-search-input** : 
  - Ajout de la propriété `debounce` (délai en ms avant propagation de la valeur saisie).
  - Ajout de l'événement `qc-change`, émis après le délai du debounce ou lors du clear.
  - Ajout de la propriété `value` comme attribut explicite du web component.
- **Jeton d'espacement** : ajout des jetons d'espacement --qc-spacer-1 à -12, et de --qc-spacer-main-mb
- **Titres** : nouvelles classes de taille `.qc-heading-<taille>`, taille de xxl à xs.
- **Surtitre (eyebrow)** : nouvelle classe `.qc-eyebrow` pour le surtitre, qui remplace `.qc-subhead` (voir **Déprécié**). Rendu identique à l'ancienne classe, sur les deux formes existantes&nbsp;: insérée dans le titre (`<h1><span class="qc-eyebrow">…</span>…</h1>`) ou dans un `<hgroup>`.
- **Pastille** : Ajout du composant `qc-lozenge`.
- **Tableaux et listes structurée (qc-table)** : Ajout du composant `qc-table`
- **Infobulle** : ajout d'exemples.
- **Performances**: optimisations CLS (_Cumulative Layout Shift_ - indicateur de performance d'affichage de la page) pour tous les composants.
- **Variantes `root-font-size`** : génération automatique, à chaque version, des feuilles de style réglées à `root-font-size` 100 % (`qc-sdg-rfz100.min.css`, `qc-sdg-no-grid-rfz100.min.css`, `qc-sdg-design-tokens-rfz100.min.css`) à côté des fichiers 62,5 % dans `dist/css`. Remplace la branche `main-rfz100`, désormais inutile. Les deux variantes partagent le même JavaScript (issue #48).

### Modifié
- **Icônes**: Modification de la valeur par défaut de l'attribut size (qui était `md`) ; désormais, en l'absence de l'attribut, l'icône prend la taille du texte (`font-size: 1em;`).
- **Titres** : ajustement des tailles — `h4` / `.qc-h4` / `.qc-heading-md` de 21px à 20px, `h5` / `.qc-h5` / `.qc-heading-sm` de 19px à 18px (interlignage de 24px inchangé).
- **Libellés de formulaire** : ajout d'une largeur maximale pour les libellés et descriptions des champs de formulaires.

### Corrigé
- **boutons** : Correction du fond du bouton secondaire (`.qc-secondary`), désormais transparent au lieu de blanc.
- **qc-textfield** : Correction des valeurs par défaut de `size` dans la documentation (md pour `input`, lg pour `textarea` — et non lg/xl comme indiqué précédemment).
- **qc-select** : 
  - Correction du placeholder absent quand aucune option vide n'est définie. La logique applique désormais : placeholder explicite > libellé de l'option à valeur vide > libellé par défaut.
  - Correction du décalage entre le panneau déroulant et le bouton lorsqu'une recherche réduit les options et que le panneau est retourné vers le haut. La hauteur du panneau est désormais figée à l'ouverture quand il s'affiche au-dessus, évitant tout repositionnement pendant la saisie.
  - Correction de la synchronisation de l'affichage quand un script externe change la sélection via la **propriété** `option.selected` (p. ex. `jQuery.val()`), sans muter l'attribut `selected` ni émettre d'événement natif — cas invisible du `MutationObserver`. Le composant réconcilie désormais son état dans ce cas.
- **qc-search-input** : Correction de la marge haute entre le champ et son libellé.
- **piv-header** : Correction de la hauteur excessive du titre en cas de retour à la ligne en résolution bureau
- **commutateur** : Correction css concernant le comportement des balises `sup` et `sub` dans le libellé
- **Thème sombre** : Correction d'un bug du logo PIV invisible quand le thème sombre est désactivé (`$enable-dark-theme: false`).

### Déprécié
- **Surtitre** : la classe `.qc-subhead` est **périmée**, remplacée par `.qc-eyebrow`. Elle reste prise en charge comme alias (rendu identique) pour la rétrocompatibilité, mais ne doit plus être utilisée dans du nouveau code.

## Autres changements concernant le projet (outillage & documentation)

Ci-dessous, la liste des changements internes au projet nodejs de la trousse, concernant la programmation : chaîne de build, tests, scripts de développement et documentation.

### Ajouté
- **Tests** : Script npm `test` (`npm run test [options]`) pour lancer la suite Playwright, avec passage des options à Playwright via `--` (p. ex. `npm run test -- --grep @svelte`).
- **qc-search-input** : tests Playwright (baseline + svelte) avec screenshots partagés.
- **Documentation** : Section « Tests visuels (Playwright) » dans le README (lancement, familles `baseline`/`svelte` auto-générées par `plugins/buildSvelteTests.js`, et fichier d'exceptions `tests/buildSvelteTestsIgnore.json`).

### Modifié
- **outillage de build** : passage de **Rollup** à **Vite 8** (rolldown/Oxc) pour la compilation des bundles et du CSS. La sortie distribuée (`dist/`) est inchangée ; seuls les scripts de développement évoluent (`build`, `dev`, `build:dev` via `scripts/*.mjs`). Rollup et ses greffons sont entièrement retirés.
- **site de doc et sourcemaps (développement uniquement)** : le site de documentation charge désormais la trousse depuis `dist/` (`index.html` et jeux de tests via `../dist`) ; `public/` ne contient plus que les assets propres à la doc. `yarn build` et `yarn dev` produisent des bundles minifiés **identiques** (portant le commentaire `sourceMappingURL`) ; seul `yarn dev` écrit en plus les fichiers `.map` (gitignorés, jamais distribués). Les `.map` remontent au SCSS/source (CSS via l'API Sass, JS via Vite) ; chaque SCSS n'est compilé qu'une seule fois (les entrées JS ne l'importent plus, Vite ne bâtit que le JS, les bundles CSS seuls ne lancent pas Vite). Côté consommateur, le commentaire pointe vers un `.map` non livré (requête ignorée / 404 silencieux dans les DevTools) ; le contenu des bundles est par ailleurs inchangé.

### Retiré
- **outillage mort** : suppression du script npm `rewrite-bootstrap` et du `gulpfile.js` associé (tâche `rewriteBs`). Ce code n'était plus fonctionnel (dépendances `gulp` / `gulp-transform` / `gulp-clean` / `bootstrap-for-qc-sdg` absentes) et sa sortie n'était ni versionnée ni consommée : le code de grille Bootstrap avait déjà été inliné une fois pour toutes dans le SCSS (`_grid-lib.scss`, `_display.scss`).

## [1.5.2] - 2026-04-27
### Ajouté
- **qc-textfield** : Ajout de la propriété `disabled` comme attribut explicite du web component, pour une meilleure réactivité avec les frameworks (Angular, etc.) ([#37](https://github.com/Quebecca/qc_trousse_sdg/pull/37)).
- **qc-search-input** : Ajout de la propriété `placeholder` comme attribut explicite du web component ([#37](https://github.com/Quebecca/qc_trousse_sdg/pull/37)).
### Corrigé
- **qc-select** : Correction du double event `change` et de la perte de sélection lors d'une reconstruction dynamique des options par un framework (Angular `@for`, React `.map()`, etc.) ([#36](https://github.com/Quebecca/qc_trousse_sdg/issues/36)).
- **qc-textfield** : Le label conserve un fallback sur `input.disabled` quand la propriété `disabled` n'est pas passée explicitement (rétrocompatibilité Svelte).
- **Dépendances** : Mise à jour des dépendances npm (correctifs de sécurité Dependabot).
- **SCSS** : Correction des warnings Sass `if-function` dans `_grid-lib.scss` (`if()` → `@if/@else`).
- **Svelte** : Correction des warnings `state_referenced_locally` dans les composants (Notice, Alert, ToggleSwitch, Fieldset, SearchInput, DropdownList, Tooltip, Checkbox, ToTop).

## [1.5.1] - 2026-01-13
### Ajouté
- **Infobulle** : Ajout d'un attribut pour placer un titre dans le composant ([#33](https://github.com/Quebecca/qc_trousse_sdg/issues/33))
### Corrigé
- **Documentation** : Correction du style des tableaux ([#34](https://github.com/Quebecca/qc_trousse_sdg/issues/34)).

## [1.5.0] - 2026-01-12
### Ajouté
- **Infobulle** : Ajout du composant.

## [1.4.9] - 2026-01-08
### Corrigé
- **Boutons** : Corrections concernant les liens en forme de boutons.
- **Liste déroulante** : Correction de la réactivité sur l'attribut `value`.

## [1.4.8] - 2025-12-19
### Ajouté
- **Champ de recherche** : Ajout du support des propriétés `label` et `size`.
### Corrigé
- **qc-textfield** : Correction d'un bug où les libellés de champs étaient dans le DOM d'ombre.

## [1.4.7] - 2025-12-09
### Ajouté
- **Liste déroulante** : Ajout d'envoi d'événements JS pour l'ouverture et la fermeture.
- **Alerte générale** : Possibilité de faire persister le masquage de l'alerte après rafraîchissement.
- **Tests** : Ajout de tests Playwright pour les nouveaux rendus visuels.
### Modifié
- **Lien externe** : Refonte de la structure de `qc-external-link` (meilleur contrôle des retours à la ligne).
- **Lien externe** : Remplacement du `span` d'icône par le composant `qc-icon`.
- **Liste déroulante** : Le tiroir s'affiche désormais au-dessus si l'espace inférieur est insuffisant.
### Corrigé
- **qc-required** : Ajustement de la marge pour être exactement à 8px.

## [1.4.6] - 2025-11-12
### Ajouté
- Gestion du bris de cache (*cache busting*).
### Corrigé
- **Documentation** : Correction des champs alignés horizontalement, de la position du bouton "Copier" et de l'affichage des éléments `figure`.

## [1.4.5] - 2025-10-29
### Ajouté
- **Liste déroulante** : émission de l'événement `change` lors d'un changement de sélection.
- **Tests** : Bonification des tests Playwright.
### Modifié
- **Bandeau PIV** : Retrait des marges SVG du logo Québec.
- **Champ texte** : Remplacement des jetons de largeur maximale par l'attribut `size` de `qc-textfield`.
- **Liste déroulante** : Le texte des options s'enroule désormais sur la ligne suivante au lieu d'afficher une ellipse.
- **Alerte** : Ajustement de la couleur du bouton de fermeture (`--qc-color-blue-piv`).
### Corrigé
- **qc-checkbox** : Correction de la sélection d'input passé en slot.
- **Bandeau PIV** : Ajustement du focus et du comportement du titre de site sans lien.
- **Champ texte** : Correction de la largeur dans un conteneur flex.
- **Liste déroulante** : Ajustement de la marge inférieure et synchronisation entre `select` et `qc-select`.

## [1.4.4] - 2025-09-22
### Corrigé
- Style des boutons désactivés ([#28](https://github.com/Quebecca/qc_trousse_sdg/issues/28)).

## [1.4.3] - 2025-09-18
### Corrigé
- **Boutons** : Correction de la hauteur ([#23](https://github.com/Quebecca/qc_trousse_sdg/issues/23)) et gestion des espacements via `qc-button-group`.
- **Boutons de sélection** : Ajustement de la couleur (bleu clair au lieu de gris pâle).
- **Champs texte** : Correction de la hauteur et de la graisse des libellés.
- **Haut de page** : Correction de l'outline du bouton.
- **Liste déroulante** : Correction de la hauteur à l'état fermé.

## [1.4.2] - 2025-09-10
### Ajouté
- Tests Playwright pour les composants Svelte.
### Corrigé
- Résolution des tickets [#20](https://github.com/Quebecca/qc_trousse_sdg/issues/20) et [#19](https://github.com/Quebecca/qc_trousse_sdg/issues/19).

## [1.4.1] - 2025-09-08
### Corrigé
- Résolution des tickets [#16](https://github.com/Quebecca/qc_trousse_sdg/issues/16) et [#15](https://github.com/Quebecca/qc_trousse_sdg/issues/15).

## [1.4.0] - 2025-09-04
### Ajouté
- Nouveaux composants : Radios, Cases à cocher, Boutons de sélection, Commutateur, Champ texte, Champ de recherche, Bouton, Liste déroulante, Icône.
- Organisation des composants par dossier.
- Séparation Svelte / Web Components (suffixe WC).
### Modifié
- **Architecture** : Passage à Svelte 5.
### Corrigé
- Bug visuel du PIV en basse résolution.
- Bugs du composant lien externe (retours à la ligne et URL longues).

## [1.3.3] - 2025-06-12
### Modifié
- Mise à jour des dépendances via Dependabot.

## [1.3.2] - 2025-05-20
### Modifié
- Modification de la couleur de focus des liens du bandeau PIV.

## [1.3.1] - 2025-05-16
### Modifié
- Suppression des marges par défaut pour `dl`/`dd`.
- Modification de la couleur de focus des liens du bandeau PIV.

## [1.3.0] - 2025-05-07
### Ajouté
- Composants `qc-external-link` et `qc-search-bar`.
- Attribut `sdg-css-path` pour spécifier le chemin CSS via le script JS.
- Styles pour libellés (label) et listes ordonnées (`ol`).
- Classes utilitaires : tailles de police et `qc-sr-only`.
### Modifié
- **Bandeau PIV** : Retrait de la recherche par défaut (utilisation de slot pour `qc-search-bar`).
- **Jetons de conception** : Refonte des jetons d'ombrage et de grille.
- **Architecture** : Fichier unique `_qc-sdg-lib.scss` et retrait des sprites au profit de `getImageUrl()`.

## [1.2.5] - 2024-08-21
### Ajouté
- Mise à jour des instructions d'installation et d'extension.

## [1.2.4] - 2024-08-20
### Ajouté
- Ajout de `composer.json` pour installation via Composer.
### Modifié
- Réorganisation des répertoires et suppression de dépendances NPM.

## [1.2.3] - 2024-07-05
### Modifié
- Mise à jour des dépendances NPM.

## [1.2.2] - 2024-04-03
### Ajouté
- Calcul automatique du chemin de la feuille de style.
### Corrigé
- Documentation.

## [1.2.1] - 2024-01-31
### Modifié
- Mise à jour d’un jeton de design concernant les ombrages
### Corrigé
- Anomalie visuelle PIV mobile.

## [1.2.0] - 2023-09-28
### Ajouté
- Composants : Alerte générale, Avis, Bandeau d’en-tête du PIV, Haut de page.
- Nouveaux jetons de design.

## [1.1.1] - 2022-12-06
### Modifié
- Suppression des `css.map`.

## [1.1.0] - 2022-11-28
### Ajouté
- Version CSS sans le système de grille.

## [1.0.0] - 2022-10-13
### Ajouté
- Version initiale (Bases du Système de design).