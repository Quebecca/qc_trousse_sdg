<script>
    import Tag from "../Tag.svelte";
    import TagGroup from "../TagGroup.svelte";
    import {Utils} from "../../utils";

    // Miroir de tagGroupBaselineTest.html : mêmes id, mêmes sections, mêmes boutons,
    // mêmes libellés. Les tests (tag-group-baseline.spec.ts, rejoué en
    // tag-group-svelte.spec.ts) passent par les mêmes id.
    // Les applications gardent leur liste dans l'état. Le modèle recommandé en Svelte est
    // la liste liée (bind:items) : c'est celui des sections « Application : liste dans
    // l'état » et « ajout ».
    // Les marqueurs {label} et {value} sont du texte pour le composant : en Svelte, une
    // chaîne qui les contient passe par une expression (sinon c'est une interpolation).
    const message = 'Filtre {label} retiré';
    const messageWithValue = 'Région {value} ({label}) retirée';
    const messageSpecial = '<em>Filtre</em> « {label} » retiré';

    const REGIONS = [
        {value: '06', label: 'Montréal'},
        {value: '03', label: 'Capitale-Nationale'},
        {value: '13', label: 'Laval'},
    ];
    const MANY_REGIONS = [
        ...REGIONS,
        {value: '16', label: 'Montérégie'},
        {value: '15', label: 'Laurentides'},
        {value: '14', label: 'Lanaudière'},
        {value: '05', label: 'Estrie'},
        {value: '07', label: 'Outaouais'},
        {value: '12', label: 'Chaudière-Appalaches'},
        {value: '17', label: 'Centre-du-Québec'},
    ];

    // Langue de la page.
    function setLangEn() {
        document.documentElement.lang = 'en';
    }
    function removeLang() {
        document.documentElement.removeAttribute('lang');
    }

    // Attributs modifiés après le montage.
    let toggleNoAutoRemove = $state(undefined);
    let toggleMessage = $state(message);

    // Ajout d'une étiquette à un groupe vide (liste liée).
    let addedTags = $state([]);
    function addTag() {
        addedTags = [...addedTags, {value: 'levis', label: 'Lévis'}];
    }

    // Application, liste liée : le groupe retire l'entrée.
    let filters = $state([...REGIONS]);

    // Contre-exemple : sans noAutoRemove ni liste liée, l'application ne réagit pas à qc-remove.
    const divergentFilters = [...REGIONS];
</script>

<svelte:options customElement={{tag: "qc-tag-group-svelte-test"}} />

<style>
  .tag-cas {
    margin-top: var(--qc-spacer-md);
    margin-bottom: var(--qc-spacer-sm);
  }
  .qc-button-group {
    margin-top: var(--qc-spacer-sm);
  }
</style>

<h2 class="qc-heading-xs tag-cas">Groupe avec suppression et message d’annonce</h2>
<TagGroup id="g-base" removeStatusMessage={message}>
  {#each REGIONS as region (region.value)}
    <Tag removable value={region.value}>{region.label}</Tag>
  {/each}
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Groupe d’étiquettes de navigation et de suppression</h2>
<TagGroup id="g-mixed">
  <Tag><a href="/sujet">Sujet</a></Tag>
  <Tag><qc-external-link><a href="https://www.exemple.gouv.qc.ca">Autre site</a></qc-external-link></Tag>
  <Tag removable value="06">Montréal</Tag>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Nom de la liste</h2>
<TagGroup id="g-named" aria-label="Filtres actifs">
  <Tag removable value="06">Montréal</Tag>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Enfant qui n’est pas une étiquette</h2>
<TagGroup id="g-other">
  <Tag removable value="06">Montréal</Tag>
  <span id="other-child">Autre contenu</span>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Classes de l’intégrateur</h2>
<TagGroup id="g-class" class="ma-classe-groupe">
  <Tag class="ma-classe-lien"><a href="/sujet">Sujet</a></Tag>
  <Tag removable value="06" class="ma-classe-bouton">Montréal</Tag>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Une seule étiquette</h2>
<TagGroup id="g-single" removeStatusMessage={message}>
  <Tag removable value="06">Montréal</Tag>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Message par défaut</h2>
<p>Sans remove-status-message. Les boutons changent la langue de la page.</p>
<TagGroup id="g-default">
  <Tag removable value="06">Montréal</Tag>
  <Tag removable value="03">Capitale-Nationale</Tag>
</TagGroup>
<div class="qc-button-group qc-compact">
  <button type="button" id="lang-en" class="qc-button qc-secondary qc-compact" onclick={setLangEn}>Passer la page en anglais</button>
  <button type="button" id="lang-none" class="qc-button qc-secondary qc-compact" onclick={removeLang}>Retirer la langue de la page</button>
</div>

<h2 class="qc-heading-xs tag-cas">Message vide</h2>
<TagGroup id="g-empty-message" removeStatusMessage="">
  <Tag removable value="06">Montréal</Tag>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Message avec la valeur</h2>
<TagGroup id="g-value" removeStatusMessage={messageWithValue}>
  <Tag removable value="06">Montréal</Tag>
  <Tag removable value="03">Capitale-Nationale</Tag>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Caractères spéciaux et balises</h2>
<p>Libellé avec une balise et des caractères spéciaux ; message avec une balise, lue comme du texte.</p>
<TagGroup id="g-special" removeStatusMessage={messageSpecial}>
  <Tag removable value="ile">L’Île-<strong>Perrot</strong> &amp; Vaudreuil</Tag>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Retrait annulé par l’application</h2>
<p>Le test pose un écouteur qui appelle preventDefault() sur qc-remove.</p>
<TagGroup id="g-cancelled" removeStatusMessage={message}>
  {#each REGIONS as region (region.value)}
    <Tag removable value={region.value}>{region.label}</Tag>
  {/each}
</TagGroup>

<h2 class="qc-heading-xs tag-cas">no-auto-remove sans application</h2>
<p>Personne ne retire l’étiquette : elle reste.</p>
<TagGroup id="g-no-auto" noAutoRemove removeStatusMessage={message}>
  {#each REGIONS as region (region.value)}
    <Tag removable value={region.value}>{region.label}</Tag>
  {/each}
</TagGroup>

<h2 class="qc-heading-xs tag-cas">no-auto-remove="false"</h2>
<TagGroup id="g-no-auto-false" noAutoRemove="false">
  <Tag removable value="06">Montréal</Tag>
  <Tag removable value="03">Capitale-Nationale</Tag>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Attributs modifiés après le montage</h2>
<p>Les boutons posent ou retirent no-auto-remove et changent le message.</p>
<TagGroup id="g-toggle" noAutoRemove={toggleNoAutoRemove} removeStatusMessage={toggleMessage}>
  {#each REGIONS as region (region.value)}
    <Tag removable value={region.value}>{region.label}</Tag>
  {/each}
</TagGroup>
<div class="qc-button-group qc-compact">
  <button type="button" id="set-no-auto" class="qc-button qc-secondary qc-compact" onclick={() => toggleNoAutoRemove = ''}>Poser no-auto-remove</button>
  <button type="button" id="unset-no-auto" class="qc-button qc-secondary qc-compact" onclick={() => toggleNoAutoRemove = undefined}>Retirer no-auto-remove</button>
  <button type="button" id="change-message" class="qc-button qc-secondary qc-compact" onclick={() => toggleMessage = 'Région {label} retirée'}>Changer le message</button>
</div>

<h2 class="qc-heading-xs tag-cas">Groupe vide et ajout d’une étiquette</h2>
<p>Le groupe commence vide. Le bouton y ajoute une étiquette avec suppression.</p>
<TagGroup id="g-added" removeStatusMessage={message} bind:items={addedTags} />
<div class="qc-button-group qc-compact">
  <button type="button" id="add-tag" class="qc-button qc-secondary qc-compact" onclick={addTag}>Ajouter Lévis</button>
</div>

<h2 class="qc-heading-xs tag-cas">Disposition</h2>
<TagGroup id="g-long">
  {#each MANY_REGIONS as region (region.value)}
    <Tag removable value={region.value}>{region.label}</Tag>
  {/each}
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Même hauteur : quatre étiquettes sur deux rangées</h2>
<p>Deux lignes, une ligne, une ligne, deux lignes. La largeur du groupe force le retour à la ligne : deux étiquettes par rangée, chaque rangée mêlant une étiquette de deux lignes et une d’une ligne : dans une rangée, les étiquettes ont la même hauteur.</p>
<TagGroup id="g-align" style="max-inline-size: 700px">
  <Tag removable value="cabinet">Cabinet de la ministre responsable de l’Habitation</Tag>
  <Tag removable value="shq">Société d’habitation du Québec</Tag>
  <Tag removable value="regie">Régie du logement</Tag>
  <Tag removable value="mamh">Ministère de l’Habitation et des Affaires municipales de la région</Tag>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Même hauteur : étiquette de navigation et étiquette avec suppression</h2>
<TagGroup id="g-align-nav">
  <Tag><a href="/cabinet">Cabinet de la ministre responsable de l’Habitation</a></Tag>
  <Tag removable value="shq">Société d’habitation du Québec</Tag>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Même hauteur : deux étiquettes de navigation</h2>
<TagGroup id="g-align-links">
  <Tag><a href="/cabinet">Cabinet de la ministre responsable de l’Habitation</a></Tag>
  <Tag><a href="/shq">Société d’habitation du Québec</a></Tag>
</TagGroup>

<h2 class="qc-heading-xs tag-cas">Application : liste dans l’état</h2>
<p>Web component : no-auto-remove, l’application garde la liste et réaffiche les étiquettes à chaque qc-remove. Svelte : liste liée.</p>
<TagGroup id="app-list" removeStatusMessage={message} bind:items={filters} />
<p id="app-state">{filters.length} filtres</p>

<h2 class="qc-heading-xs tag-cas">Application : sans no-auto-remove</h2>
<p>Contre-exemple : le groupe retire l’étiquette de l’écran, mais l’application la garde dans sa liste.</p>
<TagGroup id="app-divergence">
  {#each divergentFilters as filter (filter.value)}
    <Tag removable value={filter.value}>{filter.label}</Tag>
  {/each}
</TagGroup>
<p id="app-divergence-state">{divergentFilters.length} filtres</p>

<link rel='stylesheet' href='{Utils.cssPath}'>
