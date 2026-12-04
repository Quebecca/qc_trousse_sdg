<script>
    import Contact from "../Contact.svelte";
    import ContactItem from "../ContactItem.svelte";
    import {Utils} from "../../utils";
</script>

<svelte:options customElement={{tag: "qc-contact-svelte-test"}} />

<!-- Miroir EXACT de contactBaselineTest.html : mêmes cas, même ordre, même contenu.
     Le snapshot est partagé avec la fixture baseline (même nom de capture). -->

<h2 class="qc-heading-xs contact-cas">Bloc de coordonnées</h2>
<div id="cas-bloc">
  <Contact title="Joindre le ministère de l’Exemple">
    <ContactItem type="person">Geneviève Tremblay-Bouchard<br>Responsable des renseignements</ContactItem>
    <ContactItem type="date">Du lundi au vendredi</ContactItem>
    <ContactItem type="hours">De 8&nbsp;h&nbsp;30 à 16&nbsp;h&nbsp;30</ContactItem>
    <ContactItem type="phone"><a href="tel:+1-418-555-0100">418 555-0100</a></ContactItem>
    <ContactItem type="fax">418 555-0101</ContactItem>
    <ContactItem type="address">900, boulevard René-Lévesque Est, 2e étage<br>Québec (Québec)&nbsp;&nbsp;G1R&nbsp;2B5</ContactItem>
    <ContactItem type="email"><a href="mailto:renseignements.generaux@exemple.gouv.qc.ca">renseignements.generaux@exemple.gouv.qc.ca</a></ContactItem>
    <ContactItem type="website"><qc-external-link><a href="https://www.exemple.gouv.qc.ca">Site Web du ministère de l’Exemple</a></qc-external-link></ContactItem>
  </Contact>
</div>

<h2 class="qc-heading-xs contact-cas">Plusieurs valeurs sous une même icône</h2>
<div id="cas-valeurs">
  <Contact title="Joindre le ministère de l’Exemple">
    <ContactItem type="date">
      <ul>
        <li>Lundi, mardi, jeudi et vendredi : de 8&nbsp;h&nbsp;30 à 16&nbsp;h&nbsp;30</li>
        <li>Mercredi : de 10&nbsp;h à 16&nbsp;h&nbsp;30</li>
      </ul>
    </ContactItem>
    <ContactItem type="phone">
      <ul>
        <li><a href="tel:+1-418-555-0100">418 555-0100</a></li>
        <li>Sans frais : <a href="tel:+1-877-555-0100">1 877 555-0100</a></li>
        <li>Téléscripteur (ATS) : <a href="tel:+1-800-555-0199">1 800 555-0199</a></li>
      </ul>
    </ContactItem>
    <ContactItem type="email"><a href="mailto:info@exemple.gouv.qc.ca">info@exemple.gouv.qc.ca</a></ContactItem>
  </Contact>
</div>

<h2 class="qc-heading-xs contact-cas">Plusieurs adresses</h2>
<div id="cas-adresses">
  <Contact title="Joindre le ministère de l’Exemple">
    <ContactItem type="address">
      <p><strong>Bureau de Québec</strong><br>900, boulevard René-Lévesque Est<br>Québec (Québec)&nbsp;&nbsp;G1R&nbsp;2B5</p>
      <p><strong>Bureau de Montréal</strong><br>500, rue Sherbrooke Ouest, bureau 1200<br>Montréal (Québec)&nbsp;&nbsp;H3A&nbsp;3C6</p>
    </ContactItem>
  </Contact>
</div>

<h2 class="qc-heading-xs contact-cas">Contenu long</h2>
<div id="cas-long">
  <Contact title="Joindre le ministère de l’Exemple">
    <ContactItem type="email"><a href="mailto:service.aux.entreprises.et.aux.organismes@exemple.gouv.qc.ca">service.aux.entreprises.et.aux.organismes@exemple.gouv.qc.ca</a></ContactItem>
    <ContactItem type="website"><qc-external-link><a href="https://entreprises.exemple.gouv.qc.ca">Portail des services en ligne du ministère de l’Exemple pour les entreprises et les organismes</a></qc-external-link></ContactItem>
  </Contact>
</div>

<style>
    .contact-cas {
        margin-top: var(--qc-spacer-md);
        margin-bottom: var(--qc-spacer-sm);
    }
</style>

<link rel='stylesheet' href='{Utils.cssPath}'>
