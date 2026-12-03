<svelte:options customElement={{
    tag: 'qc-tag',
    props: {
        removable: { attribute: 'removable', type: 'String' },
        value: { attribute: 'value', type: 'String' },
        ariaLabel: { attribute: 'aria-label', type: 'String' }
    }
}} />

<script>
    import Tag from './Tag.svelte';
    import { Utils } from "../utils";

    // Seuls les attributs déclarés passent au composant : les autres attributs de
    // l'hôte (id, class…) restent sur qc-tag et ne sont pas dupliqués dans le shadow.
    let { removable, value, ariaLabel } = $props();
</script>

<Tag {removable} {value} {ariaLabel}><slot /></Tag>
<link rel='stylesheet' href='{Utils.cssPath}'>
