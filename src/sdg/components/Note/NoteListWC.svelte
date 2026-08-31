<svelte:options customElement={{
    tag: 'qc-note-list',
    shadow: 'none',
    props: {
        scope: { attribute: 'scope', type: 'String' },
        display: { attribute: 'display', type: 'String' },
        listTitle: { attribute: 'title', type: 'String' },
        returnLabel: { attribute: 'return-label', type: 'String' },
        listLabel: { attribute: 'list-label', type: 'String' },
        noteLabel: { attribute: 'note-label', type: 'String' },
        noteWithTermLabel: { attribute: 'note-with-term-label', type: 'String' },
        opensSheetLabel: { attribute: 'opens-sheet-label', type: 'String' },
        sheetCloseLabel: { attribute: 'sheet-close-label', type: 'String' },
    },
    extend: (customElementConstructor) => {
        return class extends customElementConstructor {
            connectedCallback() {
                // Lire le title puis le retirer du DOM : sinon le navigateur
                // affiche une infobulle native au survol de toute la liste.
                const titleValue = this.getAttribute('title');
                if (titleValue) {
                    this.removeAttribute('title');
                    this.listTitle = titleValue;
                }
                super.connectedCallback();
            }
        };
    }
}} />

<script>
    import NoteList from "./NoteList.svelte";

    let {
        listTitle = '',
        ...props
    } = $props();
</script>

<NoteList {...props} title={listTitle} />
