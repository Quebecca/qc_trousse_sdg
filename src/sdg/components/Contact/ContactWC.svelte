<svelte:options customElement={{
    tag: 'qc-contact',
    props: {
        title: { attribute: 'title', type: 'String' },
        header: { attribute: 'header', type: 'String' }
    }
}} />

<script>
    import Contact from './Contact.svelte';
    import { Utils } from "../utils";

    let { title, header } = $props();
</script>

<Contact {title} {header}><slot /></Contact>
<link rel='stylesheet' href='{Utils.cssPath}'>
