<svelte:options customElement={{
    tag: 'qc-tag-group',
    props: {
        noAutoRemove: { attribute: 'no-auto-remove', type: 'String' },
        removeStatusMessage: { attribute: 'remove-status-message', type: 'String' },
        ariaLabel: { attribute: 'aria-label', type: 'String' }
    }
}} />

<script>
    import TagGroup from './TagGroup.svelte';
    import { Utils } from "../utils";

    // aria-label est transmis à la liste (role="list", dans le shadow DOM) : sur l'hôte,
    // qui n'a pas de rôle, il ne serait pas lu.
    let { noAutoRemove, removeStatusMessage, ariaLabel } = $props();
</script>

<TagGroup wc {noAutoRemove} {removeStatusMessage} aria-label={ariaLabel || undefined}><slot /></TagGroup>
<link rel='stylesheet' href='{Utils.cssPath}'>
