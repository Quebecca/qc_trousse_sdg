<script>
    import Tag from "../Tag.svelte";
    import TagGroup from "../TagGroup.svelte";
    import {Utils} from "../../utils";

    // Miroir de tagDynamiqueBaselineTest.html : l'application garde l'état, le
    // composant Svelte l'affiche. Modèle de la MR !15 (réponse 1) : la collection est
    // mise à jour au clic (onclick).
    // Lisibilité : une section par sujet, ses étiquettes dans un qc-tag-group (no-auto-remove : l’application garde l’état), ses
    // boutons de commande juste dessous dans un qc-button-group.
    window.journalTag = [];

    let filtres = $state([
        {value: '06', label: 'Montréal'},
        {value: '03', label: 'Capitale-Nationale'},
        {value: '13', label: 'Laval'},
    ]);
    let ariaMontreal = $state('Retirer la région : Montréal');
    let ariaLaval = $state(undefined);
    let libelle = $state('Québec');
    let libelleMatane = $state('Matane');
    let removableGatineau = $state(false);
    let enAnglais = $state([]);

    function retirer(filtre) {
        filtres = filtres.filter(f => f.value !== filtre.value);
    }

    function ajouter() {
        filtres = [...filtres, {value: 'levis', label: 'Lévis'}];
    }

    function modifierAria() {
        ariaMontreal = 'Retirer la ville : Montréal';
        ariaLaval = 'Retirer la ville : Laval';
    }

    let ariaGaspe = $state('Retirer la ville : Gaspé');
    let valeurBaie = $state('baie-comeau-avant');
    let sansLangue = $state([]);

    function ajouterSansLangue() {
        document.documentElement.removeAttribute('lang');
        sansLangue = [...sansLangue, 'Montréal'];
    }

    function ajouterEnAnglais() {
        document.documentElement.lang = 'en';
        enAnglais = [...enAnglais, 'Montreal'];
    }
</script>

<svelte:options customElement={{tag: "qc-tag-dynamique-svelte-test"}} />

<h2 class="qc-heading-xs tag-cas">Liste de filtres</h2>
<p>L’application garde la liste et retire l’étiquette cliquée.</p>
<TagGroup id="cas-liste" noAutoRemove>
  {#each filtres as filtre (filtre.value)}
    <Tag removable value={filtre.value} onclick={() => retirer(filtre)}>{filtre.label}</Tag>
  {/each}
</TagGroup>
<div class="qc-button-group qc-compact">
  <button type="button" id="ajouter" class="qc-button qc-secondary qc-compact" onclick={ajouter}>Ajouter Lévis</button>
</div>

<h2 class="qc-heading-xs tag-cas">Gestionnaire de clic transmis</h2>
<TagGroup noAutoRemove>
  <div id="dyn-onclick">
    <Tag removable value="sherbrooke" onclick={() => window.journalTag.push('onclick')}>Sherbrooke</Tag>
  </div>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">aria-label après le montage</h2>
<p>Montréal : aria-label au montage. Laval : aucun au montage. Rimouski : aria-label vide. Gaspé : aria-label au montage, retiré par le bouton.</p>
<TagGroup noAutoRemove>
  <div id="dyn-aria">
    <Tag removable ariaLabel={ariaMontreal}>Montréal</Tag>
  </div>
  <div id="dyn-aria-ajout">
    <Tag removable ariaLabel={ariaLaval}>Laval</Tag>
  </div>
  <div id="dyn-aria-vide">
    <Tag removable ariaLabel="">Rimouski</Tag>
  </div>
  <div id="dyn-aria-retrait">
    <Tag removable ariaLabel={ariaGaspe}>Gaspé</Tag>
  </div>
</TagGroup>
<div class="qc-button-group qc-compact">
  <button type="button" id="modifier-aria" class="qc-button qc-secondary qc-compact" onclick={modifierAria}>Modifier les aria-label</button>
  <button type="button" id="retirer-aria" class="qc-button qc-secondary qc-compact" onclick={() => ariaGaspe = undefined}>Retirer l’aria-label</button>
</div>

<h2 class="qc-heading-xs tag-cas">Libellé</h2>
<p>Québec : libellé modifié par le bouton. Sept-Îles : balise HTML dans le libellé. Dernière étiquette : caractères spéciaux.</p>
<TagGroup noAutoRemove>
  <div id="dyn-libelle">
    <Tag removable>{libelle}</Tag>
  </div>
  <div id="dyn-html">
    <Tag removable><strong>Sept-Îles</strong></Tag>
  </div>
  <div id="dyn-caracteres">
    <Tag removable>{'Rivière-du-Loup & « Bas » <Saint-Laurent>'}</Tag>
  </div>
</TagGroup>
<div class="qc-button-group qc-compact">
  <button type="button" id="modifier-libelle" class="qc-button qc-secondary qc-compact" onclick={() => libelle = 'Lévis'}>Modifier le libellé</button>
</div>

<h2 class="qc-heading-xs tag-cas">value</h2>
<p>Baie-Comeau : value modifiée par le bouton. Alma : value vide, le libellé sert de valeur.</p>
<TagGroup noAutoRemove>
  <div id="dyn-value-modifiee">
    <Tag removable value={valeurBaie}>Baie-Comeau</Tag>
  </div>
  <div id="dyn-value-vide">
    <Tag removable value="">Alma</Tag>
  </div>
</TagGroup>
<div class="qc-button-group qc-compact">
  <button type="button" id="modifier-value" class="qc-button qc-secondary qc-compact" onclick={() => valeurBaie = 'baie-comeau-apres'}>Modifier la value</button>
</div>

<h2 class="qc-heading-xs tag-cas">removable</h2>
<p>Gatineau : ni removable ni lien (cas que le contrat ne définit pas : le texte s’affiche sans habillage). Le bouton pose removable après le montage et ne doit rien changer. Lévis : removable="false" active quand même la suppression.</p>
<TagGroup noAutoRemove>
  <div id="dyn-removable">
    <Tag removable={removableGatineau}>Gatineau</Tag>
  </div>
  <div id="dyn-removable-false">
    <Tag removable="false">Lévis</Tag>
  </div>
</TagGroup>
<div class="qc-button-group qc-compact">
  <button type="button" id="poser-removable" class="qc-button qc-secondary qc-compact" onclick={() => removableGatineau = true}>Poser removable</button>
</div>

<h2 class="qc-heading-xs tag-cas">Contenu vide</h2>
<p>Une étiquette sans texte ne s’affiche pas : quatre cas vides, plus Matane, vidée par le bouton.</p>
<TagGroup noAutoRemove>
  <div id="dyn-vide-navigation"><Tag></Tag></div>
  <div id="dyn-vide-suppression"><Tag removable></Tag></div>
  <div id="dyn-espaces-navigation"><Tag>{' '}</Tag></div>
  <div id="dyn-espaces-suppression"><Tag removable>{'\n'}</Tag></div>
  <div id="dyn-devient-vide"><Tag removable>{libelleMatane}</Tag></div>
</TagGroup>
<div class="qc-button-group qc-compact">
  <button type="button" id="vider-libelle" class="qc-button qc-secondary qc-compact" onclick={() => libelleMatane = ' '}>Vider le libellé</button>
</div>

<h2 class="qc-heading-xs tag-cas">Cas non pris en charge</h2>
<p>Lien et suppression ensemble, disabled, aria-pressed, lien visité et jamais visité : les tests documentent le comportement réel.</p>
<TagGroup noAutoRemove>
  <div id="nc-lien-supprimable">
    <Tag removable><a href="#lien-supprimable">Lien et suppression</a></Tag>
  </div>
  <div id="nc-desactive">
    <Tag removable disabled>Rouyn-Noranda</Tag>
  </div>
  <div id="nc-selectionne">
    <Tag removable aria-pressed="true">Val-d’Or</Tag>
  </div>
  <div id="nc-visite">
    <Tag><a href="#lien-visite">Sujet</a></Tag>
  </div>
  <div id="nc-jamais-visite">
    <Tag><a href="#lien-jamais-visite">Sujet</a></Tag>
  </div>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Langue de la page</h2>
<p>Le premier bouton passe la page en anglais et ajoute une étiquette à la première zone ; le second retire la langue de la page et ajoute une étiquette à la seconde. Les deux zones sont dans un même groupe : tout ajout ou retrait se fait dans un qc-tag-group (no-auto-remove : l’application garde l’état).</p>
<div>
  <TagGroup id="cas-langue" noAutoRemove>
    {#each enAnglais as libelleEn}
      <Tag removable>{libelleEn}</Tag>
    {/each}
  </TagGroup>
  <TagGroup id="cas-langue-absente" noAutoRemove>
    {#each sansLangue as libelle}
      <Tag removable>{libelle}</Tag>
    {/each}
  </TagGroup>
</div>
<div class="qc-button-group qc-compact">
  <button type="button" id="ajouter-en" class="qc-button qc-secondary qc-compact" onclick={ajouterEnAnglais}>Passer la page en anglais et ajouter une étiquette</button>
  <button type="button" id="ajouter-sans-langue" class="qc-button qc-secondary qc-compact" onclick={ajouterSansLangue}>Retirer la langue de la page et ajouter une étiquette</button>
</div>

<style>
    .tag-cas {
        margin-top: var(--qc-spacer-md);
        margin-bottom: var(--qc-spacer-sm);
    }
    .qc-button-group {
      margin-top: var(--qc-spacer-sm);
    }
</style>

<link rel='stylesheet' href='{Utils.cssPath}'>
