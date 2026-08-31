<script>
    import { onMount, onDestroy } from "svelte";
    import { getNotes, subscribe, setDisplayMode, setTexts, getText } from "./NoteRegistry.js";
    import Icon from "../../bases/Icon/Icon.svelte";
    import { Utils } from "../utils";

    let {
        scope = 'page',
        display = 'inline',
        title = '',
        // Textes d'accessibilité pour toute la page (voir NoteRegistry)
        returnLabel = '',
        listLabel = '',
        noteLabel = '',
        noteWithTermLabel = '',
        opensSheetLabel = '',
        sheetCloseLabel = '',
    } = $props();

    const titleId = Utils.generateId('qc-note-list-title');

    let notes = $state([]);
    // Incrémenté à chaque changement du registre, pour relire les textes
    let registryVersion = $state(0);
    let unsubscribe;

    // Nom de la liste quand elle n'a pas de titre visible
    let defaultListLabel = $derived.by(() => {
        registryVersion;
        return getText('listLabel');
    });

    // Étiquette du lien de retour vers l'appel numéro N
    function returnText(number) {
        registryVersion;
        return getText('returnLabel', { number });
    }

    onMount(() => {
        setTexts({ returnLabel, listLabel, noteLabel, noteWithTermLabel, opensSheetLabel, sheetCloseLabel });
        setDisplayMode(scope, display);
        notes = getNotes(scope);
        unsubscribe = subscribe(() => {
            notes = getNotes(scope);
            registryVersion++;
        });
    });

    onDestroy(() => unsubscribe?.());
</script>

<!-- Contenu d'une note : ses liens de retour (backlinks) + sa définition.
     Réutilisé pour le cas liste (<li>) et le cas note unique.
     La définition est un <div> : elle peut contenir du HTML de bloc (paragraphe,
     liste), interdit dans un <span> ou un <p>. -->
{#snippet noteContent(note)}
    <span class="qc-note-backlinks">
        {#each note.refs as ref (ref.number)}
            <a id={ref.defElementId}
               href="#{ref.refElementId}"
               class="qc-note-backlink"
               aria-label={returnText(ref.number)}>
                <!-- Numéro purement visuel : l'info est déjà portée par
                     aria-label du lien, on évite ainsi une double annonce. -->
                <span class="qc-note-backlink-number" aria-hidden="true">{ref.number}</span>
                <span class="qc-note-backlink-icon"><Icon type="north" color="blue-piv" size="sm" /></span>
            </a>
        {/each}
    </span>
    <div class="qc-note-definition">{@html note.definition}</div>
{/snippet}

{#if display !== 'sheet' && notes.length > 0}
    {#if title}
        <h2 class="qc-note-list-title" id={titleId}>{title}</h2>
    {/if}

    {#if notes.length === 1}
        <!-- Une seule définition : pas de liste à un seul élément (le lecteur
             d'écran annoncerait « liste, 1 élément »), mais la sémantique de
             note de bas de page est conservée. -->
        <div class="qc-note-list qc-note-list-single" role="doc-footnote">
            {@render noteContent(notes[0])}
        </div>
    {:else}
        <!-- Plusieurs définitions : vraie liste ordonnée. Les <li> gardent leur
             rôle natif listitem (un role sur le <li> le remplacerait et rendrait
             la liste invalide). role="list" rétablit la sémantique de liste dans
             Safari/VoiceOver malgré list-style:none. -->
        <ol class="qc-note-list"
            role="list"
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : defaultListLabel}>
            {#each notes as note (note.noteId)}
                <li>
                    {@render noteContent(note)}
                </li>
            {/each}
        </ol>
    {/if}
{/if}
