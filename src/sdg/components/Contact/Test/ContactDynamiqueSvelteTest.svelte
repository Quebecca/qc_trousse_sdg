<script>
    import Contact from "../Contact.svelte";
    import ContactItem from "../ContactItem.svelte";
    import {Utils} from "../../utils";

    // Miroir de contactDynamiqueBaselineTest.html : l'application garde l'état, le
    // composant Svelte l'affiche. Mêmes conteneurs (id), mêmes boutons, même effet.
    let titre = $state("Titre initial");
    let niveau = $state(undefined);
    let typeChange = $state("phone");
    let typeAjout = $state(undefined);
    let aria = $state("Courriel initial");
    let contenuVider = $state("De 8 h 30 à 16 h 30");
    let contenuRemplir = $state("");
    let elements = $state(["dyn-type", "dyn-type-ajout", "dyn-aria", "dyn-vider", "dyn-remplir"]);
    let langue = $state([]);

    function ajouterDansLangue(texte) {
        langue = [...langue, texte];
    }
</script>

<svelte:options customElement={{tag: "qc-contact-dynamique-svelte-test"}} />

<h2 class="qc-heading-xs contact-cas">Niveau du titre</h2>
<div id="cas-header-h3"><Contact title="Niveau h3" header="h3"><ContactItem type="phone">418 555-0100</ContactItem></Contact></div>
<div id="cas-header-invalide"><Contact title="Niveau invalide" header="h7"><ContactItem type="phone">418 555-0100</ContactItem></Contact></div>
<div id="cas-header-vide"><Contact title="Niveau vide" header=""><ContactItem type="phone">418 555-0100</ContactItem></Contact></div>

<h2 class="qc-heading-xs contact-cas">Titre</h2>
<div id="cas-sans-titre"><Contact><ContactItem type="phone">418 555-0100</ContactItem></Contact></div>
<div id="cas-titre-html"><Contact title="Titre <em>brut</em>"><ContactItem type="phone">418 555-0100</ContactItem></Contact></div>

<h2 class="qc-heading-xs contact-cas">Type et libellé</h2>
<div id="cas-types">
  <Contact title="Types">
    <ContactItem id="type-inconnu" type="inconnu">Type inconnu</ContactItem>
    <ContactItem id="type-absent">Type absent</ContactItem>
    <ContactItem id="type-vide" type="">Type vide</ContactItem>
    <ContactItem id="label" type="phone" label="Téléphone du bureau">418 555-0100</ContactItem>
    <ContactItem id="label-sans-type" label="Libellé seul">Sans type</ContactItem>
  </Contact>
</div>

<h2 class="qc-heading-xs contact-cas">Zones vides</h2>
<div id="cas-element-vide">
  <Contact title="Élément vide">
    <ContactItem type="phone">418 555-0100</ContactItem>
    <ContactItem type="fax"></ContactItem>
    <ContactItem type="email">   </ContactItem>
    <ContactItem type="address">900, boulevard René-Lévesque Est</ContactItem>
  </Contact>
</div>
<div id="cas-bloc-vide"><Contact title="Bloc vide"></Contact></div>

<h2 class="qc-heading-xs contact-cas">Changements après le montage</h2>
<div id="dyn">
  <Contact title={titre} header={niveau}>
    {#each elements as id (id)}
      {#if id === "dyn-type"}
        <ContactItem type={typeChange}>418 555-0100</ContactItem>
      {:else if id === "dyn-type-ajout"}
        <ContactItem type={typeAjout}>Sans type au montage</ContactItem>
      {:else if id === "dyn-aria"}
        <ContactItem type="email" label={aria}>info@exemple.gouv.qc.ca</ContactItem>
      {:else if id === "dyn-vider"}
        <ContactItem type="hours">{contenuVider}</ContactItem>
      {:else if id === "dyn-remplir"}
        <ContactItem type="date">{contenuRemplir}</ContactItem>
      {:else}
        <ContactItem type="website">Élément ajouté</ContactItem>
      {/if}
    {/each}
  </Contact>
</div>
<div class="qc-button-group qc-compact">
  <button type="button" id="changer-titre" class="qc-button qc-secondary qc-compact" onclick={() => { titre = "Titre modifié"; niveau = "h3"; }}>Changer le titre et le niveau</button>
  <button type="button" id="changer-type" class="qc-button qc-secondary qc-compact" onclick={() => { typeChange = "fax"; typeAjout = "address"; }}>Changer les types</button>
  <button type="button" id="changer-aria" class="qc-button qc-secondary qc-compact" onclick={() => { aria = "Courriel modifié"; }}>Changer le libellé</button>
  <button type="button" id="changer-contenu" class="qc-button qc-secondary qc-compact" onclick={() => { contenuVider = ""; contenuRemplir = "Du lundi au vendredi"; }}>Vider et remplir</button>
  <button type="button" id="ajouter-element" class="qc-button qc-secondary qc-compact" onclick={() => { elements = [...elements, "ajout"]; }}>Ajouter un élément</button>
  <button type="button" id="retirer-element" class="qc-button qc-secondary qc-compact" onclick={() => { elements = elements.slice(1); }}>Retirer le premier élément</button>
  <button type="button" id="retirer-titre" class="qc-button qc-secondary qc-compact" onclick={() => { titre = undefined; }}>Retirer le titre</button>
</div>

<h2 class="qc-heading-xs contact-cas">Langue de la page</h2>
<div id="dyn-langue">
  <Contact title="Langue">
    {#each langue as texte (texte)}
      <ContactItem type="phone">{texte}</ContactItem>
    {/each}
  </Contact>
</div>
<div class="qc-button-group qc-compact">
  <button type="button" id="ajouter-anglais" class="qc-button qc-secondary qc-compact" onclick={() => { document.documentElement.lang = "en"; ajouterDansLangue("418 555-0100 (en)"); }}>Ajouter en anglais</button>
  <button type="button" id="ajouter-sans-langue" class="qc-button qc-secondary qc-compact" onclick={() => { document.documentElement.removeAttribute("lang"); ajouterDansLangue("418 555-0100 (sans langue)"); }}>Ajouter sans langue</button>
</div>

<h2 class="qc-heading-xs contact-cas">Cas non pris en charge</h2>
<div id="cas-autre-contenu">
  <Contact title="Autre contenu"><p>Paragraphe hors élément</p><ContactItem type="phone">418 555-0100</ContactItem></Contact>
</div>
<div id="cas-hors-bloc">
  <ContactItem type="phone">418 555-0100</ContactItem>
</div>
<div id="cas-liste-numerotee">
  <Contact title="Liste numérotée">
    <ContactItem type="phone">
      <ol>
        <li>418 555-0100</li>
        <li>418 555-0101</li>
      </ol>
    </ContactItem>
  </Contact>
</div>
<div id="cas-imbrique">
  <Contact title="Bloc parent">
    <ContactItem type="phone">418 555-0100</ContactItem>
    <Contact title="Bloc imbriqué"><ContactItem type="email">info@exemple.gouv.qc.ca</ContactItem></Contact>
  </Contact>
</div>

<style>
    .contact-cas {
        margin-top: var(--qc-spacer-md);
        margin-bottom: var(--qc-spacer-sm);
    }
    .qc-button-group {
        margin-top: var(--qc-spacer-sm);
    }
</style>

<link rel='stylesheet' href='{Utils.cssPath}'>
