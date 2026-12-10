<script>
    import { getContext, untrack } from "svelte";
    import { Utils } from "../utils";

    const lang = Utils.getPageLanguage();

    // Dans un groupe (Svelte), l'étiquette est enveloppée dans un élément de liste.
    // Le web component qc-tag, lui, reçoit son rôle de l'élément qc-tag-group.
    const inGroup = getContext("qc-tag-group") === true;

    let {
        removable = false,
        value = undefined,
        ariaLabel = undefined,
        children,
        // États non pris en charge (désactivé, sélectionné) : ignorés, comme sur le
        // web component, qui ne transmet que ses attributs déclarés.
        disabled: _disabled,
        "aria-pressed": _ariaPressed,
        ...rest
    } = $props();

    // removable est lu au montage seulement : il change la structure rendue.
    // Seule la présence compte (removable="false" l'active aussi).
    const isRemovable = untrack(() =>
        removable !== false && removable !== undefined && removable !== null
    );

    const removePrefix = lang === "fr" ? "Retirer le filtre : " : "Remove filter: ";

    let labelElement = $state();

    // Libellé visible : texte du contenu, y compris le texte inséré par un slot
    // (couche web component).
    function readLabel() {
        if (!labelElement) return "";
        const slot = labelElement.querySelector("slot");
        const text = slot
            ? slot.assignedNodes({ flatten: true }).map(node => node.textContent).join("")
            : labelElement.textContent;
        return text.replace(/\s+/g, " ").trim();
    }

    // Zone de contenu sans texte (vide ou faite d'espaces) : rien n'est affiché.
    // Le libellé peut changer après le montage : texte du slot (web component) ou
    // des enfants (Svelte).
    let isEmpty = $state(false);

    $effect(() => {
        if (!labelElement) return;
        const update = () => { isEmpty = readLabel() === ""; };
        update();
        const observer = new MutationObserver(update);
        observer.observe(labelElement, { childList: true, characterData: true, subtree: true });
        const slot = labelElement.querySelector("slot");
        const host = labelElement.getRootNode().host;
        if (host) {
            observer.observe(host, { childList: true, characterData: true, subtree: true });
        }
        slot?.addEventListener("slotchange", update);
        return () => {
            observer.disconnect();
            slot?.removeEventListener("slotchange", update);
        };
    });

    // qc-remove est annulable : dans un qc-tag-group, preventDefault() empêche le retrait.
    function onRemoveClick(event) {
        rest.onclick?.(event);
        const label = readLabel();
        event.currentTarget.dispatchEvent(new CustomEvent("qc-remove", {
            bubbles: true,
            composed: true,
            cancelable: true,
            // value absente ou vide : le libellé sert de valeur.
            detail: { value: value || label, label }
        }));
    }
</script>

{#snippet tag()}
{#if isRemovable}
    <button
        {...rest}
        type="button"
        class={["qc-tag", "qc-tag-removable", rest.class]}
        aria-label={ariaLabel || undefined}
        style:display={isEmpty ? "none" : null}
        onclick={onRemoveClick}
    >{#if !ariaLabel}<span class="qc-sr-only">{removePrefix}</span>{/if}<span class="qc-tag-label" bind:this={labelElement}>{@render children?.()}</span></button>
{:else}
    <span {...rest} class={["qc-tag", rest.class]}>{@render children?.()}</span>
{/if}
{/snippet}

{#if inGroup}
    <!-- Le groupe repère l'étiquette par sa valeur (data-qc-tag-value). -->
    <span class="qc-tag-item" role="listitem" data-qc-tag-value={value || undefined}>{@render tag()}</span>
{:else}
    {@render tag()}
{/if}
