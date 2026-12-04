<svelte:options customElement={{
    tag: 'qc-note-ref',
    shadow: 'none',
    props: {
        noteId: { attribute: 'note-id', type: 'String' },
        definition: { attribute: 'definition', type: 'String' },
        scope: { attribute: 'scope', type: 'String' },
        term: { attribute: 'term', type: 'String' },
        returnLabel: { attribute: 'return-label', type: 'String' },
        listLabel: { attribute: 'list-label', type: 'String' },
        noteLabel: { attribute: 'note-label', type: 'String' },
        noteWithTermLabel: { attribute: 'note-with-term-label', type: 'String' },
        opensSheetLabel: { attribute: 'opens-sheet-label', type: 'String' },
        sheetCloseLabel: { attribute: 'sheet-close-label', type: 'String' },
    }
}} />

<script>
    import NoteRef from "./NoteRef.svelte";
    let props = $props();
</script>

<NoteRef {...props} />
