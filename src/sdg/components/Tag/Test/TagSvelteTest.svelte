<script>
    import Tag from "../Tag.svelte";
    import {Utils} from "../../utils";
</script>

<svelte:options customElement={{tag: "qc-tag-svelte-test"}} />

<!-- Miroir EXACT de tagBaselineTest.html : mêmes cas, même ordre, même contenu.
     Le snapshot est partagé avec la fixture baseline (même nom de capture). -->

<h2 class="qc-heading-xs tag-cas">Étiquette de navigation</h2>
<div id="cas-navigation">
  <Tag><a href="/sujet">Étiquette</a></Tag>
</div>

<h2 class="qc-heading-xs tag-cas">Étiquette de navigation vers un autre site</h2>
<div id="cas-externe">
  <Tag><qc-external-link><a href="https://www.exemple.gouv.qc.ca">Étiquette</a></qc-external-link></Tag>
</div>

<h2 class="qc-heading-xs tag-cas">Étiquette avec suppression</h2>
<div id="cas-suppression">
  <Tag removable value="etiquette">Étiquette</Tag>
</div>

<h2 class="qc-heading-xs tag-cas">Groupe d’étiquettes</h2>
<div id="cas-groupe" class="qc-tag-group">
  <Tag removable value="06">Montréal</Tag>
  <Tag removable value="03">Capitale-Nationale</Tag>
  <Tag removable value="13">Laval</Tag>
  <Tag removable value="16">Montérégie</Tag>
  <Tag removable value="15">Laurentides</Tag>
  <Tag removable value="14">Lanaudière</Tag>
  <Tag removable value="05">Estrie</Tag>
  <Tag removable value="07">Outaouais</Tag>
  <Tag removable value="12">Chaudière-Appalaches</Tag>
  <Tag removable value="17">Centre-du-Québec</Tag>
</div>

<h2 class="qc-heading-xs tag-cas">Libellé long</h2>
<div id="cas-long" class="qc-tag-group">
  <Tag><a href="/sujet">Étiquette avec un très long libellé qui dépasse deux lignes : la fin est coupée et remplacée par des points de suspension</a></Tag>
  <Tag removable>Étiquette avec un très long libellé qui dépasse deux lignes : la fin est coupée et remplacée par des points de suspension</Tag>
</div>

<style>
    .tag-cas {
        margin-top: var(--qc-spacer-md);
        margin-bottom: var(--qc-spacer-sm);
    }
</style>

<link rel='stylesheet' href='{Utils.cssPath}'>
