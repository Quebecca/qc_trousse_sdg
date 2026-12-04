<script>
    const defaultHeader = "h2";

    let {
        title = "",
        header = defaultHeader,
        children,
        ...rest
    } = $props();

    const usedHeader = $derived(/^h[1-6]$/.test(header ?? "") ? header : defaultHeader);
</script>

<div {...rest} class="qc-contact">
    {#if title}
        <svelte:element this={usedHeader} class="qc-contact-title">{title}</svelte:element>
    {/if}
    <div class="qc-contact-list" role="list">
        {@render children?.()}
    </div>
</div>
