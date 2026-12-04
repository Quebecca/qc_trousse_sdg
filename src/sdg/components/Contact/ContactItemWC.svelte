<svelte:options customElement={{
    tag: 'qc-contact-item',
    props: {
        type: { attribute: 'type', type: 'String' },
        label: { attribute: 'label', type: 'String' }
    }
}} />

<script>
    import ContactItem from './ContactItem.svelte';
    import { Utils } from "../utils";

    let { type, label } = $props();
</script>

<ContactItem {type} {label}><slot /></ContactItem>
<link rel='stylesheet' href='{Utils.cssPath}'>
