<script>
    import Icon from "../../bases/Icon/Icon.svelte";
    import { Utils } from "../utils";

    const isFr = Utils.getPageLanguage() === "fr";

    // Icône et libellé de chaque type d'information.
    const types = {
        date: { icon: "calendar_today", label: isFr ? "Jours d’ouverture" : "Opening days" },
        hours: { icon: "schedule", label: isFr ? "Heures d’ouverture" : "Opening hours" },
        phone: { icon: "call", label: isFr ? "Numéros de téléphone" : "Phone numbers" },
        fax: { icon: "fax", label: isFr ? "Télécopieur" : "Fax" },
        address: { icon: "place", label: isFr ? "Adresse" : "Address" },
        email: { icon: "mail", label: isFr ? "Courriels" : "Emails" },
        website: { icon: "laptop_chromebook", label: isFr ? "Sites Web" : "Websites" },
        person: { icon: "person", label: isFr ? "Personne responsable" : "Responsible person" }
    };

    let {
        type = "",
        label = undefined,
        children,
        ...rest
    } = $props();

    // Type absent, vide ou inconnu : pas d'icône ni de libellé.
    const usedType = $derived(types[type] ?? null);
    const usedLabel = $derived(usedType ? (label || usedType.label) : undefined);

    let contentElement = $state();

    // Zone de contenu sans texte (vide ou faite d'espaces) : rien n'est affiché,
    // pas même l'icône. Le contenu peut changer après le montage : texte du slot
    // (web component) ou des enfants (Svelte).
    let isEmpty = $state(false);

    function readText() {
        if (!contentElement) return "";
        const slot = contentElement.querySelector("slot");
        const text = slot
            ? slot.assignedNodes({ flatten: true }).map(node => node.textContent).join("")
            : contentElement.textContent;
        return text.trim();
    }

    $effect(() => {
        if (!contentElement) return;
        const update = () => { isEmpty = readText() === ""; };
        update();
        const observer = new MutationObserver(update);
        observer.observe(contentElement, { childList: true, characterData: true, subtree: true });
        const slot = contentElement.querySelector("slot");
        const host = contentElement.getRootNode().host;
        if (host) {
            observer.observe(host, { childList: true, characterData: true, subtree: true });
        }
        slot?.addEventListener("slotchange", update);
        return () => {
            observer.disconnect();
            slot?.removeEventListener("slotchange", update);
        };
    });
</script>

<div {...rest} class="qc-contact-item" role="listitem" hidden={isEmpty}>
    <span class="qc-contact-item-icon">
        {#if usedType}
            <Icon type={usedType.icon} label={usedLabel} size="nm" color="text-primary" />
        {/if}
    </span>
    <div class="qc-contact-item-content" bind:this={contentElement}>
        {@render children?.()}
    </div>
</div>
