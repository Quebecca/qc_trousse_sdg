<script>
    import { setContext, tick } from "svelte";
    import Tag from "./Tag.svelte";
    import { Utils } from "../utils";

    // Groupe d'étiquettes : liste d'étiquettes, retrait de l'étiquette cliquée, focus
    // après le retrait, annonce du retrait.
    // - Web component (wc) : les étiquettes sont des qc-tag slottés, dans le DOM de la page.
    // - Svelte : les étiquettes viennent d'une liste liée (bind:items), retirée par le
    //   groupe, ou des enfants (composants Tag, enveloppés par Tag.svelte dans un élément
    //   de liste grâce au contexte ci-dessous).
    let {
        noAutoRemove = false,
        removeStatusMessage = undefined,
        items = $bindable(),
        wc = false,
        class: className = undefined,
        children,
        ...rest
    } = $props();

    setContext("qc-tag-group", true);

    let list = $state();
    let announcement = $state({ text: "", count: 0 });
    let announceTimer;

    // Liste liée (Svelte) : le groupe a retiré l'entrée et attend que Svelte retire
    // l'étiquette du DOM pour déplacer le focus et annoncer le retrait.
    let pending = null;
    // Le groupe a reçu le focus parce qu'il était vide : il le rend dès qu'une étiquette revient.
    let groupFocusable = false;

    // Seule la présence de l'attribut compte (no-auto-remove="false" l'active aussi).
    const isAutoRemove = () =>
        noAutoRemove === false || noAutoRemove === undefined || noAutoRemove === null;

    // Racine du groupe : l'hôte du web component, ou la liste elle-même.
    function getRoot() {
        return wc ? list?.getRootNode().host : list;
    }

    // Éléments de la liste : enfants slottés (web component) ou enfants de la liste (Svelte).
    function getItems() {
        if (!list) return [];
        if (wc) return [...(list.querySelector("slot")?.assignedElements({ flatten: true }) ?? [])];
        return [...list.children];
    }

    // Valeur d'une étiquette, comme dans le detail de qc-remove : value, sinon le libellé.
    function getItemKey(item) {
        const value = item.getAttribute("value") || item.dataset?.qcTagValue;
        if (value) return value;
        const label = item.localName === "qc-tag"
            ? item.textContent
            : item.querySelector(".qc-tag-label")?.textContent ?? item.textContent;
        return (label ?? "").replace(/\s+/g, " ").trim();
    }

    // Web component : chaque qc-tag du groupe reçoit le rôle d'élément de liste.
    function setItemRoles() {
        if (!wc) return;
        for (const item of getItems()) {
            if (item.localName === "qc-tag" && !item.hasAttribute("role")) {
                item.setAttribute("role", "listitem");
            }
        }
    }

    function getFocusTarget(item) {
        const target = item.shadowRoot?.querySelector("button, a") ?? item.querySelector("button, a");
        return target && target.getClientRects().length ? target : null;
    }

    // Une étiquette tout juste créée (web component) n'a pas encore rendu son bouton.
    const isRendered = item => item.localName !== "qc-tag" || !!item.shadowRoot?.querySelector(".qc-tag");

    function moveFocus(remainingItems, index, attempt = 0) {
        // Suivante (qui a pris la place de l'étiquette retirée), sinon précédente.
        const candidates = [...remainingItems.slice(index), ...remainingItems.slice(0, index).reverse()];
        if (attempt < 10 && candidates.some(item => !isRendered(item))) {
            requestAnimationFrame(() => moveFocus(getItems(), index, attempt + 1));
            return;
        }
        for (const item of candidates) {
            const target = getFocusTarget(item);
            if (target) {
                target.focus();
                return;
            }
        }
        // Groupe vide : le focus va au groupe, focusable par programme seulement.
        const root = getRoot();
        root.setAttribute("tabindex", "-1");
        groupFocusable = true;
        root.focus();
    }

    function announce(detail) {
        const pattern = removeStatusMessage
            || (Utils.getPageLanguage() === "fr" ? "Filtre {label} retiré" : "Filter {label} removed");
        const text = String(pattern)
            .replaceAll("{label}", detail.label)
            .replaceAll("{value}", detail.value);
        // Le message est écrit 300 ms après le déplacement du focus : écrit en même temps,
        // VoiceOver ne le lit pas sous Safari ; plus tard, il est lu après l'étiquette qui reçoit
        // le focus. Le compteur recrée le texte ({#key}) : un message identique au précédent
        // est relu.
        clearTimeout(announceTimer);
        announceTimer = setTimeout(() => {
            announcement = { text, count: announcement.count + 1 };
        }, 300);
    }

    function checkPending() {
        if (!pending) return;
        const remainingItems = getItems();
        if (remainingItems.some(item => getItemKey(item) === pending.key)) return;
        const { detail, index } = pending;
        pending = null;
        moveFocus(remainingItems, index);
        announce(detail);
    }

    function onDomChange() {
        setItemRoles();
        // Des étiquettes sont revenues : le groupe n'a plus à recevoir le focus.
        if (groupFocusable && getItems().length) {
            getRoot()?.removeAttribute("tabindex");
            groupFocusable = false;
        }
        checkPending();
    }

    // qc-remove est écouté en capture : le groupe note l'étiquette et sa position, puis agit
    // une fois l'événement traité, s'il n'a pas été annulé.
    function onQcRemove(event) {
        const currentItems = getItems();
        const item = event.composedPath().find(node => currentItems.includes(node));
        if (!item) return;
        const index = currentItems.indexOf(item);
        const detail = event.detail;
        queueMicrotask(() => {
            // Annulé (preventDefault) ou no-auto-remove : le groupe ne fait rien ;
            // l'application retire l'étiquette, place le focus et annonce le retrait.
            if (event.defaultPrevented || !isAutoRemove()) return;
            if (items !== undefined) {
                // Liste liée (Svelte) : le groupe retire l'entrée, l'application est à jour.
                pending = { key: detail.value, detail, index };
                items = items.filter(entry => (entry.value || entry.label) !== detail.value);
                tick().then(checkPending);
            } else {
                item.remove();
                moveFocus(getItems(), index);
                announce(detail);
            }
        });
    }

    $effect(() => {
        if (!list) return;
        const root = getRoot();
        onDomChange();
        const observer = new MutationObserver(onDomChange);
        observer.observe(root, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ["value", "data-qc-tag-value"]
        });
        list.addEventListener("qc-remove", onQcRemove, { capture: true });
        return () => {
            observer.disconnect();
            list.removeEventListener("qc-remove", onQcRemove, { capture: true });
            clearTimeout(announceTimer);
        };
    });
</script>

<div {...rest} bind:this={list} class={["qc-tag-group", className]} role="list">
    {@render children?.()}
    {#if items}
        {#each items as entry (entry.value || entry.label)}
            <Tag removable value={entry.value} ariaLabel={entry.ariaLabel}>{entry.label}</Tag>
        {/each}
    {/if}
</div>
<div role="status" class="qc-sr-only">
    {#key announcement.count}
        {#if announcement.text}<span>{announcement.text}</span>{/if}
    {/key}
</div>
