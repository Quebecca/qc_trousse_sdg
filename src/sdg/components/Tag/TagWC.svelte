<svelte:options customElement={{
    tag: 'qc-tag',
    props: {
        removable: { attribute: 'removable', type: 'String' },
        value: { attribute: 'value', type: 'String' },
        ariaLabel: { attribute: 'aria-label', type: 'String' }
    }
}} />

<script>
    import Tag from './Tag.svelte';
    import { Utils } from "../utils";

    // Seuls les attributs déclarés passent au composant : les autres attributs de
    // l'hôte (id, class…) restent sur qc-tag et ne sont pas dupliqués dans le shadow.
    let { removable, value, ariaLabel } = $props();

    // Étiquette avec suppression : tant que la feuille du shadow DOM n'est pas appliquée, le
    // bouton aurait le style par défaut du navigateur (bordure noire), et la transition de la
    // bordure ferait un fondu du noir au transparent. Le bouton reste donc masqué, à sa place,
    // et sans transition jusqu'au chargement ; la transition revient une image plus tard,
    // une fois le style final appliqué. L'étiquette de navigation n'est pas concernée.
    let styled = $state(false);
    let transitionReady = $state(false);
    const showTag = () => {
        styled = true;
        requestAnimationFrame(() => requestAnimationFrame(() => { transitionReady = true; }));
    };
    const isRemovable = removable !== undefined && removable !== null && removable !== false;
    const buttonStyle = $derived(
        !isRemovable || transitionReady ? undefined
            : styled ? "transition: none"
            : "visibility: hidden; transition: none"
    );
</script>

<Tag {removable} {value} {ariaLabel} style={buttonStyle}><slot /></Tag>
<link rel='stylesheet' href='{Utils.cssPath}' onload={showTag} onerror={showTag}>
