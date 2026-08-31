/**
 * Registre central des notes.
 *
 * Chaque appel de note (qc-note-ref) s'y enregistre ; chaque liste de notes
 * (qc-note-list) s'y abonne et affiche les définitions avec leurs liens de retour.
 *
 * Structure :
 *   registry = {
 *     [scope]: {
 *       counter: 1,
 *       notes: {
 *         [noteId]: {
 *           definition: "...",
 *           refs: [ { number: 1, refElementId: "qc-note-ref-page-1", defElementId: "qc-note-def-page-1" }, ... ]
 *         }
 *       },
 *       order: ["n1", "n2", ...], // ordre de première apparition
 *       display: 'inline'
 *     }
 *   }
 *
 * Les scopes permettent une numérotation indépendante (ex. un tableau et le
 * contenu de la page). Scope par défaut : « page ».
 *
 * Numérotation : chaque appel reçoit le numéro suivant du compteur de son scope.
 * Le compteur ne recule jamais : un appel retiré dynamiquement du DOM laisse un
 * trou dans la numérotation (les numéros déjà affichés ne changent pas).
 *
 * Identifiants HTML : construits à partir du scope et du numéro, qui forment à
 * eux deux une clé unique dans la page (le numéro est unique dans son scope).
 * Le scope est indispensable : chaque scope numérote à partir de 1, et sans lui
 * deux scopes produiraient les mêmes id. Le note-id n'est pas nécessaire.
 */

import { Utils } from "../utils";

const DEFAULT_SCOPE = 'page';
const registry = {};
const listeners = new Set();

/**
 * Textes d'accessibilité par défaut, selon la langue de base de la page
 * (français pour « fr » et « fr-CA », anglais sinon). {number} et {term} sont
 * remplacés au rendu.
 */
const DEFAULT_TEXTS = {
    fr: {
        returnLabel: 'Retour à l\u2019appel de note num\u00e9ro {number}',
        listLabel: 'Notes et r\u00e9f\u00e9rences',
        noteLabel: 'Note num\u00e9ro {number}',
        noteWithTermLabel: '{term} {number}, note num\u00e9ro {number}',
        opensSheetLabel: 'ouvre un panneau',
        sheetCloseLabel: 'Fermer la feuille',
    },
    en: {
        returnLabel: 'Return to note reference number {number}',
        listLabel: 'Notes and references',
        noteLabel: 'Note number {number}',
        noteWithTermLabel: '{term} {number}, note number {number}',
        opensSheetLabel: 'opens in a panel',
        sheetCloseLabel: 'Close sheet',
    },
};

/**
 * Textes définis par l'intégrateur, pour toute la page (tous les scopes).
 * Ils restent en place si l'élément qui les a définis quitte le DOM : c'est une
 * configuration de page, pas un état d'appel.
 */
const customTexts = {};

// Scope rendu sûr pour un id HTML (pas d'espace ni de caractère spécial)
function idPart(scope) {
    return String(scope).trim().replace(/[^A-Za-z0-9_-]+/g, '-');
}

function getScope(scope) {
    if (!registry[scope]) {
        registry[scope] = { counter: 1, notes: {}, order: [], display: 'inline' };
    }
    return registry[scope];
}

/**
 * Définit le mode d'affichage d'un scope.
 * @param {string} scope
 * @param {'inline'|'sheet'} mode - 'inline' : défilement vers la définition,
 *   'sheet' : ouverture dans une feuille
 */
export function setDisplayMode(scope, mode) {
    const s = getScope(scope);
    s.display = mode;
    notify();
}

/**
 * Retourne le mode d'affichage d'un scope.
 * @param {string} scope
 * @returns {'inline'|'sheet'}
 */
export function getDisplayMode(scope = DEFAULT_SCOPE) {
    const s = registry[scope];
    return s ? s.display : 'inline';
}

/**
 * Retourne la définition d'une note dans un scope.
 * @param {string} noteId
 * @param {string} scope
 * @returns {string}
 */
export function getDefinition(noteId, scope = DEFAULT_SCOPE) {
    const s = registry[scope];
    if (!s || !s.notes[noteId]) return '';
    return s.notes[noteId].definition;
}

/**
 * Enregistre un appel de note.
 * @param {string} noteId - Identifiant de la note (partagé par les appels
 *   d'une même définition)
 * @param {string} definition - Texte de la définition (HTML permis)
 * @param {string} scope - Scope de numérotation (défaut : 'page')
 * @returns {{ number: number, refElementId: string, defElementId: string }}
 *   Numéro attribué, id de l'appel et id du lien de retour de sa définition.
 *   Retourne { number: 0, refElementId: '', defElementId: '' } si la note n'a
 *   pas de définition : aucune entrée de liste n'est créée et aucun numéro
 *   n'est consommé. L'appel affiche alors son terme en texte simple (voir NoteRef).
 */
export function registerRef(noteId, definition = '', scope = DEFAULT_SCOPE) {
    const s = getScope(scope);

    // Une note sans définition n'a aucune raison d'exister
    const hasDefinition = !!definition || (s.notes[noteId] && !!s.notes[noteId].definition);
    if (!hasDefinition) {
        return { number: 0, refElementId: '', defElementId: '' };
    }

    // Première apparition de cette note dans le scope
    if (!s.notes[noteId]) {
        s.notes[noteId] = { definition: definition || '', refs: [] };
        s.order.push(noteId);
    }

    // Définition fournie par un appel suivant si le premier n'en avait pas
    if (definition && !s.notes[noteId].definition) {
        s.notes[noteId].definition = definition;
    }

    const number = s.counter++;
    const refElementId = `qc-note-ref-${idPart(scope)}-${number}`;
    const defElementId = `qc-note-def-${idPart(scope)}-${number}`;

    s.notes[noteId].refs.push({ number, refElementId, defElementId });

    notify();

    return { number, refElementId, defElementId };
}

/**
 * Désenregistre un appel de note (retrait du DOM).
 * @param {string} noteId
 * @param {number} number
 * @param {string} scope
 */
export function unregisterRef(noteId, number, scope = DEFAULT_SCOPE) {
    const s = registry[scope];
    if (!s || !s.notes[noteId]) return;

    s.notes[noteId].refs = s.notes[noteId].refs.filter(r => r.number !== number);

    // Plus aucun appel vers cette note : on la retire de la liste
    if (s.notes[noteId].refs.length === 0) {
        delete s.notes[noteId];
        s.order = s.order.filter(id => id !== noteId);
    }

    notify();
}

/**
 * Retourne les notes d'un scope, dans l'ordre de première apparition.
 * @param {string} scope
 * @returns {Array<{ noteId: string, definition: string, refs: Array<{ number: number, refElementId: string, defElementId: string }> }>}
 */
export function getNotes(scope = DEFAULT_SCOPE) {
    const s = registry[scope];
    if (!s) return [];

    return s.order.map(noteId => ({
        noteId,
        definition: s.notes[noteId].definition,
        refs: s.notes[noteId].refs,
    }));
}

/**
 * Définit des textes d'accessibilité pour toute la page. Les valeurs vides sont
 * ignorées. Pour un même texte, la première valeur définie gagne : une valeur
 * différente définie ensuite est ignorée et signalée par un avertissement.
 * @param {Object<string, string>} texts - clés de DEFAULT_TEXTS (ex. returnLabel)
 */
export function setTexts(texts) {
    let changed = false;
    for (const [key, value] of Object.entries(texts)) {
        if (!value || !(key in DEFAULT_TEXTS.fr)) continue;
        if (customTexts[key] === undefined) {
            customTexts[key] = value;
            changed = true;
        } else if (customTexts[key] !== value) {
            console.warn(`[qc-note] Texte « ${key} » déjà défini (« ${customTexts[key]} ») : « ${value} » est ignoré.`);
        }
    }
    if (changed) notify();
}

/**
 * Retourne un texte d'accessibilité : celui de l'intégrateur, sinon le texte
 * par défaut de la langue de la page. {number} et {term} sont remplacés. Un
 * texte sans {number} reçoit le numéro à la fin (ex. « Nota número » donne
 * « Nota número 3 »).
 * @param {string} key - clé de DEFAULT_TEXTS
 * @param {{ number?: number, term?: string }} values
 * @returns {string}
 */
export function getText(key, values = {}) {
    const defaults = DEFAULT_TEXTS[Utils.getPageBaseLanguage() === 'fr' ? 'fr' : 'en'];
    let text = customTexts[key] ?? defaults[key];
    if (values.number !== undefined && !text.includes('{number}')) {
        text = `${text} {number}`;
    }
    return text
        .replace(/\{term\}/g, values.term ?? '')
        .replace(/\{number\}/g, values.number ?? '');
}

/**
 * S'abonne aux changements du registre.
 * @param {Function} callback
 * @returns {Function} Fonction de désabonnement
 */
export function subscribe(callback) {
    listeners.add(callback);
    return () => listeners.delete(callback);
}

function notify() {
    listeners.forEach(fn => fn());
}
