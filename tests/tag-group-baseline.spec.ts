import {expect, test} from "@playwright/test";
import path = require('path');

// Groupe d’étiquettes (<qc-tag-group>). Les fixtures (tagGroupBaselineTest.html pour le web
// component, TagGroupSvelteTest.svelte pour le composant Svelte) ont les mêmes id, les
// mêmes boutons et les mêmes sections ; ce fichier est rejoué tel quel sur la page Svelte
// (tag-group-svelte.spec.ts, généré). Les tests passent par les id des groupes et par
// `#groupe button` : dans les deux pages, le bouton d’une étiquette avec suppression est
// atteint par ce sélecteur.
//
// Le groupe fait quatre choses, chacune a sa série de tests :
// 1. accessibilité : le groupe est une liste, chaque étiquette un élément de liste ;
// 2. retrait automatique : l’étiquette cliquée se retire après qc-remove, annulable ;
// 3. focus : après un retrait, suivante, sinon précédente, sinon le groupe lui-même ;
// 4. annonce : une région role="status" lit le message de retrait (par défaut ou
//    remove-status-message).
// Avec no-auto-remove, le groupe ne fait ni 2, ni 3, ni 4 : l’application s’en charge.
const desktop = {width: 1280, height: 720};

test.beforeEach(async ({page}) => {
    const htmlFilePath = path.resolve(__dirname, '../public/tagGroupBaseline.test.html');
    await page.goto(`file://${htmlFilePath}`);
    await page.evaluate(async () => {
        await (document as any).fonts?.ready;
    });
});

// Enregistre chaque qc-remove reçu, sur le groupe et sur le document (sans { once: true } :
// un doublon doit se voir). `cancelable` est relevé : l’événement doit être annulable.
async function listenQcRemove(page, group: string) {
    await page.evaluate(() => {
        const received: any[] = [];
        (window as any).qcRemoveReceived = received;
        (window as any).recordQcRemove = (where: string) => (event: any) => received.push({
            where, detail: event.detail, bubbles: event.bubbles, composed: event.composed,
            cancelable: event.cancelable
        });
    });
    await page.locator(group).evaluate(element =>
        element.addEventListener('qc-remove', (window as any).recordQcRemove('group')));
    await page.evaluate(() =>
        document.addEventListener('qc-remove', (window as any).recordQcRemove('document')));
}

async function receivedEvents(page): Promise<any[]> {
    await page.waitForTimeout(100);
    return page.evaluate(() => (window as any).qcRemoveReceived);
}

// Active le bouton au clavier : focus() puis Entrée. Plus fiable qu’un clic pour les tests
// de focus (webkit sous macOS ne donne pas le focus au bouton cliqué).
// Une étiquette tout juste ajoutée reste masquée jusqu’au chargement de sa feuille : on attend
// qu’elle soit visible, comme l’utilisateur.
async function activate(button) {
    await expect(button).toBeVisible();
    await button.focus();
    await button.press('Enter');
}

// Régions role="status" de la page qui contiennent le texte donné.
function statusMessages(page, pattern: string | RegExp) {
    return page.getByRole('status').filter({hasText: pattern});
}

// Classes de l’élément et, pour un web component, de l’élément interne qui porte le rôle
// (liste du groupe) ou le bouton ou le lien (étiquette).
async function classesOf(locator) {
    return locator.evaluate((element: Element) => {
        const inner = element.shadowRoot?.querySelector('[role="list"], button, .qc-tag');
        return `${element.className} ${inner?.className ?? ''}`.trim().split(/\s+/);
    });
}

test.describe('Groupe d’étiquettes : accessibilité', () => {
    test('le groupe est une liste et chaque étiquette un élément de liste', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : trois étiquettes avec suppression dans un groupe.
        // DOM attendu : une liste de trois éléments de liste, chacun contenant le bouton
        // « Retirer le filtre : <libellé> » (nom accessible par défaut de l’étiquette).
        await expect(page.locator('#g-base')).toMatchAriaSnapshot(`
          - list:
            - listitem:
              - 'button "Retirer le filtre : Montréal"'
            - listitem:
              - 'button "Retirer le filtre : Capitale-Nationale"'
            - listitem:
              - 'button "Retirer le filtre : Laval"'
        `);
        await expect(page.locator('#g-base').getByRole('listitem')).toHaveCount(3);
    });

    test('étiquettes de navigation et de suppression dans un même groupe', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : un lien interne, un lien vers un autre site et une étiquette avec suppression.
        // DOM attendu : trois éléments de liste, quel que soit le contenu de l’étiquette.
        await expect(page.locator('#g-mixed')).toMatchAriaSnapshot(`
          - list:
            - listitem:
              - link "Sujet"
            - listitem:
              - link /Autre site/
            - listitem:
              - 'button "Retirer le filtre : Montréal"'
        `);
    });

    test('aria-label donne son nom à la liste', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : aria-label="Filtres actifs" sur le groupe (utile quand la page en a plusieurs).
        // Attendu : la liste s’appelle « Filtres actifs ».
        await expect(page.getByRole('list', {name: 'Filtres actifs'})).toHaveCount(1);
        await expect(page.locator('#g-named')).toMatchAriaSnapshot(`
          - list "Filtres actifs":
            - listitem:
              - 'button "Retirer le filtre : Montréal"'
        `);
    });

    test('un enfant qui n’est pas une étiquette ne reçoit pas le rôle d’élément de liste', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : un span à côté d’une étiquette. Attendu : un seul élément de liste, le span sans rôle.
        await expect(page.locator('#g-other').getByRole('listitem')).toHaveCount(1);
        await expect(page.locator('#other-child')).not.toHaveAttribute('role', /.*/);
    });

    test('groupe vide : liste sans élément ; une étiquette ajoutée reçoit le rôle d’élément de liste', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : le groupe commence vide, l’application y ajoute une étiquette après le montage.
        const group = page.locator('#g-added');
        await expect(group).toMatchAriaSnapshot(`- list`);
        await expect(group.getByRole('listitem')).toHaveCount(0);
        await page.locator('#add-tag').click();
        await expect(group).toMatchAriaSnapshot(`
          - list:
            - listitem:
              - 'button "Retirer le filtre : Lévis"'
        `);
    });

    test('étiquette ajoutée après un retrait : rôle d’élément de liste, le groupe n’est plus focusable', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : on ajoute Lévis, on la retire (le groupe vide reçoit le focus), on l’ajoute de nouveau.
        // Attendu : la nouvelle étiquette est un élément de liste et le groupe perd son tabindex.
        const group = page.locator('#g-added');
        await page.locator('#add-tag').click();
        await activate(group.locator('button'));
        await expect(group).toHaveAttribute('tabindex', '-1');
        await page.locator('#add-tag').click();
        await expect(group.getByRole('listitem')).toHaveCount(1);
        await expect(group).not.toHaveAttribute('tabindex', /.*/);
    });

    test('après un retrait, la liste ne contient plus que les étiquettes restantes', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : retrait de l’étiquette du milieu.
        await page.locator('#g-base button').nth(1).click();
        await expect(page.locator('#g-base')).toMatchAriaSnapshot(`
          - list:
            - listitem:
              - 'button "Retirer le filtre : Montréal"'
            - listitem:
              - 'button "Retirer le filtre : Laval"'
        `);
        await expect(page.locator('#g-base').getByRole('listitem')).toHaveCount(2);
    });
});

test.describe('Groupe d’étiquettes : étiquette ajoutée', () => {
    test('bordure transparente dès l’apparition, sans fondu', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : l’application ajoute une étiquette avec suppression (bouton « Ajouter Lévis »),
        // page au repos depuis une seconde. Trois fois, en retirant l’étiquette entre deux ajouts :
        // le défaut dépend du moment où le navigateur applique la feuille du shadow DOM.
        // Attendu : à chaque image où le bouton est visible, sa bordure est transparente
        // (couleur finale au repos) : ni bordure noire du bouton par défaut, ni fondu.
        const colors: string[] = [];
        for (let attempt = 0; attempt < 3; attempt++) {
            await page.waitForTimeout(1000);
            colors.push(...await page.locator('#add-tag').evaluate((addButton: HTMLElement) => new Promise<string[]>(resolve => {
                const group = (addButton.getRootNode() as Document | ShadowRoot).querySelector('#g-added')!;
                const samples: string[] = [];
                const start = performance.now();
                addButton.click();
                const frame = () => {
                    // Bouton de l’étiquette ajoutée : dans le shadow DOM (web component) ou non (Svelte).
                    const tag = group.querySelector('qc-tag');
                    const button = tag ? tag.shadowRoot?.querySelector('button') : group.querySelector('button');
                    if (button) {
                        const style = getComputedStyle(button);
                        if (style.visibility === 'visible') samples.push(style.borderTopColor);
                    }
                    if (performance.now() - start < 400) requestAnimationFrame(frame);
                    else resolve(samples);
                };
                frame();
            })));
            // Retrait au clavier : la souris ne survole pas la prochaine étiquette.
            await activate(page.locator('#g-added button'));
            await expect(page.locator('#g-added button')).toHaveCount(0);
        }
        expect(colors.length).toBeGreaterThan(0);
        expect(new Set(colors)).toEqual(new Set(['rgba(0, 0, 0, 0)']));
    });
});

test.describe('Groupe d’étiquettes : survol', () => {
    test('sortie du survol : la bordure disparaît en fondu', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : la souris survole une étiquette avec suppression, puis la quitte.
        // Attendu : la bordure passe par au moins une couleur intermédiaire avant d’être
        // transparente (fondu de 0,25 s, comme à l’entrée), puis finit transparente.
        const button = page.locator('#g-base button').nth(0);
        await button.hover();
        await page.waitForTimeout(400);
        const hovered = await button.evaluate(element => getComputedStyle(element).borderTopColor);
        await page.mouse.move(0, 0);
        const colors = await button.evaluate((element: Element) => new Promise<string[]>(resolve => {
            const samples: string[] = [];
            const start = performance.now();
            const frame = () => {
                samples.push(getComputedStyle(element).borderTopColor);
                if (performance.now() - start < 500) requestAnimationFrame(frame);
                else resolve(samples);
            };
            frame();
        }));
        const transparent = 'rgba(0, 0, 0, 0)';
        expect(hovered).not.toBe(transparent);
        expect(colors.at(-1)).toBe(transparent);
        expect(colors.some(color => color !== hovered && color !== transparent)).toBe(true);
    });
});

test.describe('Groupe d’étiquettes : classes de l’intégrateur', () => {
    test('la classe de l’intégrateur s’ajoute à celle du groupe', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : class="ma-classe-groupe" sur le groupe. Attendu : les deux classes sont présentes.
        const classes = await classesOf(page.locator('#g-class'));
        expect(classes).toEqual(expect.arrayContaining(['ma-classe-groupe', 'qc-tag-group']));
    });

    test('la classe de l’intégrateur s’ajoute à celle de l’étiquette, lien et bouton', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : class sur une étiquette de navigation et sur une étiquette avec suppression.
        const lien = page.locator('#g-class .ma-classe-lien');
        const bouton = page.locator('#g-class .ma-classe-bouton');
        expect(await classesOf(lien)).toEqual(expect.arrayContaining(['ma-classe-lien', 'qc-tag']));
        expect(await classesOf(bouton)).toEqual(expect.arrayContaining(['ma-classe-bouton', 'qc-tag', 'qc-tag-removable']));
    });
});

test.describe('Groupe d’étiquettes : retrait automatique', () => {
    test('un clic émet qc-remove une seule fois, annulable, puis retire l’étiquette', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : clic sur « Capitale-Nationale ».
        // Attendu : un seul qc-remove, qui remonte (bubbles) hors du shadow DOM (composed),
        // annulable (cancelable), avec detail { value, label } ; l’étiquette disparaît.
        await listenQcRemove(page, '#g-base');
        await page.locator('#g-base button').nth(1).click();
        const received = await receivedEvents(page);
        expect(received.map(entry => entry.where).sort()).toEqual(['document', 'group']);
        for (const entry of received) {
            expect(entry.detail).toEqual({value: '03', label: 'Capitale-Nationale'});
            expect(entry.bubbles).toBe(true);
            expect(entry.composed).toBe(true);
            expect(entry.cancelable).toBe(true);
        }
        await expect(page.locator('#g-base button')).toHaveCount(2);
    });

    test('l’étiquette cliquée est retirée, les autres gardent leur ordre', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        const buttons = page.locator('#g-base button');
        await buttons.nth(0).click();
        await expect(buttons).toHaveCount(2);
        await expect(buttons.nth(0)).toHaveAccessibleName('Retirer le filtre : Capitale-Nationale');
        await expect(buttons.nth(1)).toHaveAccessibleName('Retirer le filtre : Laval');
    });

    for (const key of ['Enter', ' ']) {
        test(`touche ${key === ' ' ? 'Espace' : 'Entrée'} : l’étiquette est retirée`, {
            tag: ['@baseline', '@tag-group']
        }, async ({page}) => {
            const button = page.locator('#g-base button').nth(1);
            await button.focus();
            await button.press(key);
            await expect(page.locator('#g-base button')).toHaveCount(2);
        });
    }

    test('les étiquettes de navigation restent quand une étiquette avec suppression est retirée', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#g-mixed button').click();
        await expect(page.locator('#g-mixed button')).toHaveCount(0);
        await expect(page.locator('#g-mixed a')).toHaveCount(2);
        await expect(page.locator('#g-mixed').getByRole('listitem')).toHaveCount(2);
    });

    test('preventDefault() sur qc-remove empêche le retrait', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : l’application écoute qc-remove sur le groupe et appelle preventDefault().
        // Attendu : qc-remove est émis, l’étiquette reste, le focus ne bouge pas, aucune annonce.
        await listenQcRemove(page, '#g-cancelled');
        await page.locator('#g-cancelled').evaluate(group =>
            group.addEventListener('qc-remove', event => event.preventDefault()));
        const button = page.locator('#g-cancelled button').nth(1);
        await activate(button);
        expect((await receivedEvents(page)).filter(entry => entry.where === 'group')).toHaveLength(1);
        await expect(page.locator('#g-cancelled button')).toHaveCount(3);
        await expect(button).toBeFocused();
        await page.waitForTimeout(300);
        await expect(statusMessages(page, /retiré/)).toHaveCount(0);
    });

    test('preventDefault() sur le document, après le groupe, empêche aussi le retrait', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : l’écouteur est plus haut dans l’arbre que le groupe.
        await page.evaluate(() =>
            document.addEventListener('qc-remove', event => event.preventDefault()));
        await page.locator('#g-cancelled button').nth(0).click();
        await page.waitForTimeout(100);
        await expect(page.locator('#g-cancelled button')).toHaveCount(3);
    });

    test('no-auto-remove : sans application, l’étiquette reste et le focus ne bouge pas', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : no-auto-remove, personne ne retire l’étiquette. Attendu : rien ne change,
        // qc-remove est émis, rien n’est annoncé.
        await listenQcRemove(page, '#g-no-auto');
        const button = page.locator('#g-no-auto button').nth(1);
        await activate(button);
        expect((await receivedEvents(page)).filter(entry => entry.where === 'group')).toHaveLength(1);
        await expect(page.locator('#g-no-auto button')).toHaveCount(3);
        await expect(button).toBeFocused();
        await page.waitForTimeout(300);
        await expect(statusMessages(page, /retiré/)).toHaveCount(0);
    });

    test('no-auto-remove="false" l’active aussi (seule la présence compte)', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#g-no-auto-false button').nth(0).click();
        await page.waitForTimeout(100);
        await expect(page.locator('#g-no-auto-false button')).toHaveCount(2);
    });

    test('no-auto-remove posé après le montage : le retrait automatique s’arrête', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#set-no-auto').click();
        await page.locator('#g-toggle button').nth(0).click();
        await page.waitForTimeout(100);
        await expect(page.locator('#g-toggle button')).toHaveCount(3);
    });

    test('no-auto-remove retiré après le montage : le retrait automatique reprend', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#set-no-auto').click();
        await page.locator('#unset-no-auto').click();
        await page.locator('#g-toggle button').nth(0).click();
        await expect(page.locator('#g-toggle button')).toHaveCount(2);
    });
});

test.describe('Groupe d’étiquettes : focus après un retrait', () => {
    test('étiquette du milieu : le focus passe à la suivante', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await activate(page.locator('#g-base button').nth(1));
        await expect(page.locator('#g-base button')).toHaveCount(2);
        await expect(page.locator('#g-base button').nth(1)).toBeFocused();
        await expect(page.locator('#g-base button').nth(1)).toHaveAccessibleName('Retirer le filtre : Laval');
    });

    test('première étiquette : le focus passe à la suivante', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await activate(page.locator('#g-base button').nth(0));
        await expect(page.locator('#g-base button').nth(0)).toBeFocused();
        await expect(page.locator('#g-base button').nth(0)).toHaveAccessibleName('Retirer le filtre : Capitale-Nationale');
    });

    test('dernière étiquette : le focus passe à la précédente', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await activate(page.locator('#g-base button').nth(2));
        await expect(page.locator('#g-base button')).toHaveCount(2);
        await expect(page.locator('#g-base button').nth(1)).toBeFocused();
        await expect(page.locator('#g-base button').nth(1)).toHaveAccessibleName('Retirer le filtre : Capitale-Nationale');
    });

    test('dernière étiquette restante : le focus passe au groupe, hors de l’ordre de tabulation', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Attendu : le focus est sur le groupe (focusable par programme, jamais un arrêt de Tab).
        await activate(page.locator('#g-single button'));
        await expect(page.locator('#g-single button')).toHaveCount(0);
        await expect(page.locator('#g-single')).toBeFocused();
        await expect(page.locator('#g-single')).toHaveAttribute('tabindex', '-1');
        await page.keyboard.press('Tab');
        await expect(page.locator('#g-single')).not.toBeFocused();
    });

    test('retraits successifs au clavier : le focus suit jusqu’au groupe vide', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#g-base button').nth(0).focus();
        for (const remaining of [2, 1, 0]) {
            await page.keyboard.press('Enter');
            await expect(page.locator('#g-base button')).toHaveCount(remaining);
        }
        await expect(page.locator('#g-base')).toBeFocused();
    });
});

test.describe('Groupe d’étiquettes : annonce du retrait', () => {
    test('remove-status-message : le message annoncé reprend le libellé', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#g-base button').nth(1).click();
        await expect(statusMessages(page, 'Filtre Capitale-Nationale retiré')).toHaveCount(1);
    });

    test('le message est écrit après le déplacement du focus, pas en même temps', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : retrait de « Capitale-Nationale ». Écrit en même temps que le déplacement du
        // focus, le message n’est pas lu par VoiceOver sous Safari ; écrit 300 ms plus tard, il
        // est lu après l’étiquette qui reçoit le focus.
        // Attendu : quand le focus est sur « Laval », la région est encore vide ; le message y
        // est ensuite.
        await expect(page.locator('#g-base button').nth(1)).toBeVisible();
        const atFocus = await page.locator('#g-base').evaluate(async (group: Element) => {
            const region = group.shadowRoot?.querySelector('[role="status"]') ?? group.nextElementSibling!;
            const root = group.getRootNode() as Document | ShadowRoot;
            const buttons = () => [...group.querySelectorAll('qc-tag, button')]
                .map(element => element.localName === 'qc-tag' ? element.shadowRoot!.querySelector('button')! : element as HTMLElement);
            buttons()[1].click();
            // Le groupe agit une fois qc-remove traité (microtâche).
            await Promise.resolve();
            await Promise.resolve();
            let active: any = root.activeElement ?? document.activeElement;
            while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
            // Libellé de l’étiquette focalisée : texte de l’hôte qc-tag, ou du bouton (Svelte).
            const host = (active?.getRootNode() as ShadowRoot)?.host;
            const focused = (host?.localName === 'qc-tag' ? host : active)?.textContent?.trim() ?? '';
            return {focused, region: region.textContent?.trim() ?? ''};
        });
        expect(atFocus.focused).toContain('Laval');
        expect(atFocus.region).toBe('');
        await expect(statusMessages(page, 'Filtre Capitale-Nationale retiré')).toHaveCount(1);
    });

    test('le marqueur {value} est remplacé par la valeur de l’étiquette', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#g-value button').nth(1).click();
        await expect(statusMessages(page, 'Région 03 (Capitale-Nationale) retirée')).toHaveCount(1);
    });

    test('sans remove-status-message : message par défaut en français', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#g-default button').nth(0).click();
        await expect(statusMessages(page, 'Filtre Montréal retiré')).toHaveCount(1);
    });

    test('sans remove-status-message, page dans une autre langue : message par défaut en anglais', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#lang-en').click();
        await page.locator('#g-default button').nth(0).click();
        await expect(statusMessages(page, 'Filter Montréal removed')).toHaveCount(1);
    });

    test('sans remove-status-message ni langue de page : message par défaut en français', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#lang-none').click();
        expect(await page.evaluate(() => document.documentElement.hasAttribute('lang'))).toBe(false);
        await page.locator('#g-default button').nth(0).click();
        await expect(statusMessages(page, 'Filtre Montréal retiré')).toHaveCount(1);
    });

    test('remove-status-message vide : le message par défaut reste', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#g-empty-message button').click();
        await expect(statusMessages(page, 'Filtre Montréal retiré')).toHaveCount(1);
    });

    test('remove-status-message modifié après le montage : le nouveau message est annoncé', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#change-message').click();
        await page.locator('#g-toggle button').nth(0).click();
        await expect(statusMessages(page, 'Région Montréal retirée')).toHaveCount(1);
    });

    test('caractères spéciaux et balises : lus comme du texte', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : libellé « L’Île-<strong>Perrot</strong> &amp; Vaudreuil », message avec <em>.
        // Attendu : le texte exact du libellé, la balise du message lue telle quelle, aucun
        // élément créé dans la région.
        await page.locator('#g-special button').click();
        const region = statusMessages(page, /Vaudreuil/);
        await expect(region).toHaveText('<em>Filtre</em> « L’Île-Perrot & Vaudreuil » retiré');
        await expect(region.locator('em, strong')).toHaveCount(0);
    });

    test('deux retraits successifs : le second message est annoncé à son tour', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#g-base button').nth(0).click();
        await expect(statusMessages(page, 'Filtre Montréal retiré')).toHaveCount(1);
        await page.locator('#g-base button').nth(0).click();
        await expect(statusMessages(page, 'Filtre Capitale-Nationale retiré')).toHaveCount(1);
        await expect(statusMessages(page, 'Filtre Montréal retiré')).toHaveCount(0);
    });

    test('plusieurs groupes sur la page : une seule annonce', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : la page compte une vingtaine de groupes. Attendu : seule la région du groupe
        // qui a retiré l’étiquette contient un message.
        await page.locator('#g-base button').nth(0).click();
        await expect(statusMessages(page, /retiré/)).toHaveCount(1);
    });

    test('retrait empêché par preventDefault() : rien n’est annoncé', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        await page.locator('#g-cancelled').evaluate(group =>
            group.addEventListener('qc-remove', event => event.preventDefault()));
        await page.locator('#g-cancelled button').nth(0).click();
        await page.waitForTimeout(300);
        await expect(statusMessages(page, /retiré/)).toHaveCount(0);
    });
});

test.describe('Groupe d’étiquettes : disposition', () => {
    async function gaps(page) {
        const boxes = await page.locator('#g-long > :is(qc-tag, .qc-tag-item)').evaluateAll(elements =>
            elements.map(element => element.getBoundingClientRect().toJSON()));
        expect(boxes).toHaveLength(10);
        const horizontalGaps: number[] = [];
        const verticalGaps: number[] = [];
        boxes.slice(1).forEach((box, i) => {
            const previous = boxes[i];
            if (Math.abs(box.top - previous.top) < 1) horizontalGaps.push(Math.round(box.left - previous.right));
            else verticalGaps.push(Math.round(box.top - previous.bottom));
        });
        expect(verticalGaps.length).toBeGreaterThan(0); // au moins deux lignes
        return new Set([...horizontalGaps, ...verticalGaps]);
    }

    test('bureau : 8 px entre les étiquettes, à l’horizontale et à la verticale', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : dix étiquettes, qui passent à la ligne au besoin.
        await page.setViewportSize(desktop);
        expect(await gaps(page)).toEqual(new Set([8]));
    });

    // Surface visible d’une étiquette (celle qui porte le fond) : le bouton ou le lien, pas
    // l’hôte qc-tag ni son enveloppe, qui peuvent être plus hauts que ce qu’on voit.
    async function surfaces(page, group: string) {
        return page.locator(`${group} > :is(qc-tag, .qc-tag-item)`).evaluateAll(elements =>
            elements.map(element => {
                // Le lien est dans le DOM de la page (slotté) ; le bouton, dans le shadow DOM
                // du web component ou dans le DOM de l’application (Svelte).
                const surface = element.querySelector('a')
                    ?? (element.shadowRoot ?? element).querySelector('button')!;
                return surface.getBoundingClientRect().toJSON();
            }));
    }

    // Quatre étiquettes de hauteurs naturelles différentes (deux lignes, une ligne, une ligne,
    // deux lignes) dans un groupe assez étroit pour passer à la ligne : deux rangées de deux
    // étiquettes. Dans une rangée, les deux étiquettes ont la même hauteur, celle de la plus
    // haute : le fond de l’étiquette courte s’étire, son contenu reste centré.
    test('bureau : quatre étiquettes sur deux rangées, de même hauteur dans chaque rangée', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : deux lignes, une ligne, une ligne, deux lignes ; étiquettes avec suppression,
        // groupe de 700 px.
        // Attendu : rangée 1 = étiquettes 1 et 2, rangée 2 = étiquettes 3 et 4 ; dans chaque
        // rangée, les surfaces ont la même hauteur (celle de l’étiquette de deux lignes) et le
        // même bord supérieur ; 8 px entre les rangées.
        await page.setViewportSize(desktop);
        const boxes = await surfaces(page, '#g-align');
        expect(boxes).toHaveLength(4);
        const [a, b, c, d] = boxes;
        // Deux rangées de deux étiquettes.
        expect(b.left).toBeGreaterThan(a.right);
        expect(d.left).toBeGreaterThan(c.right);
        expect(c.top).toBeGreaterThan(a.bottom);
        expect(Math.abs(c.left - a.left)).toBeLessThan(1);
        // Deux lignes de libellé : plus hautes qu’une étiquette d’une ligne (40 px).
        expect(a.height).toBeGreaterThan(50);
        expect(d.height).toBeGreaterThan(50);
        // Même hauteur et même bord supérieur dans chaque rangée.
        expect(Math.abs(a.height - b.height)).toBeLessThan(1);
        expect(Math.abs(c.height - d.height)).toBeLessThan(1);
        expect(Math.abs(a.top - b.top)).toBeLessThan(1);
        expect(Math.abs(c.top - d.top)).toBeLessThan(1);
        // 8 px entre les rangées.
        expect(Math.round(c.top - a.bottom)).toBe(8);
    });

    test('bureau : étiquette de navigation et étiquette avec suppression de même hauteur', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : un lien de deux lignes et une étiquette avec suppression d’une ligne.
        // Attendu : le lien et le bouton ont la même hauteur et le même bord supérieur.
        await page.setViewportSize(desktop);
        const [link, button] = await surfaces(page, '#g-align-nav');
        expect(link.height).toBeGreaterThan(50);
        expect(Math.abs(link.height - button.height)).toBeLessThan(1);
        expect(Math.abs(link.top - button.top)).toBeLessThan(1);
    });

    test('bureau : deux étiquettes de navigation, deux lignes puis une ligne, de même hauteur', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas de production : deux liens, le premier sur deux lignes, le second sur une ligne.
        // Attendu : les deux liens ont la même hauteur et le même bord supérieur.
        await page.setViewportSize(desktop);
        const [first, second] = await surfaces(page, '#g-align-links');
        expect(first.height).toBeGreaterThan(50);
        expect(Math.abs(first.height - second.height)).toBeLessThan(1);
        expect(Math.abs(first.top - second.top)).toBeLessThan(1);
    });

    test('bureau : le libellé d’une étiquette de navigation étirée est centré verticalement', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : « Société d’habitation du Québec » est un lien d’une ligne, étiré à la hauteur
        // du lien de deux lignes qui le précède (étiquettes de navigation seulement, sans X).
        // Attendu : son libellé est centré verticalement dans le lien (marges égales en haut
        // et en bas, à 1 px près), comme celui d’une étiquette avec suppression.
        await page.setViewportSize(desktop);
        const margins = await page.locator('#g-align-links a').nth(1).evaluate((link: Element) => {
            const range = document.createRange();
            range.selectNodeContents(link);
            const text = range.getBoundingClientRect();
            const box = link.getBoundingClientRect();
            return {height: box.height, top: text.top - box.top, bottom: box.bottom - text.bottom};
        });
        expect(margins.height).toBeGreaterThan(50); // étiré à deux lignes
        expect(Math.abs(margins.top - margins.bottom)).toBeLessThan(1.5);
    });

    test('bureau : le contenu de l’étiquette la plus courte reste centré', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Cas : « Société d’habitation du Québec », une ligne, étirée à la hauteur de sa voisine.
        // Attendu : son libellé est centré verticalement dans le bouton (marges égales en haut
        // et en bas, à 1 px près).
        await page.setViewportSize(desktop);
        const margins = await page.locator('#g-align-nav > :is(qc-tag, .qc-tag-item)').nth(1).evaluate(element => {
            const button = (element.shadowRoot ?? element).querySelector('button')!;
            const label = button.querySelector('.qc-tag-label')!.getBoundingClientRect();
            const box = button.getBoundingClientRect();
            return {top: label.top - box.top, bottom: box.bottom - label.bottom};
        });
        expect(Math.abs(margins.top - margins.bottom)).toBeLessThan(1.5);
    });

    test('mobile : 8 px entre les étiquettes, à l’horizontale et à la verticale', {
        tag: ['@baseline', '@tag-group', '@mobile']
    }, async ({page}) => {
        // Joué sur les projets mobiles seulement (Pixel 5, iPhone 12).
        expect(await gaps(page)).toEqual(new Set([8]));
    });
});

test.describe('Groupe d’étiquettes dans une application', () => {
    test('liste gardée par l’application : le DOM et l’état restent d’accord', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Web component : no-auto-remove, l’application réaffiche toutes les étiquettes.
        // Svelte : liste liée (bind:items), le groupe retire l’entrée.
        // Attendu : l’étiquette est retirée une fois et l’état suit.
        const buttons = page.locator('#app-list button');
        await expect(buttons).toHaveCount(3);
        await expect(page.locator('#app-state')).toHaveText('3 filtres');
        await activate(buttons.nth(1));
        await expect(buttons).toHaveCount(2);
        await expect(page.locator('#app-state')).toHaveText('2 filtres');
        await expect(buttons.nth(0)).toHaveAccessibleName('Retirer le filtre : Montréal');
        await expect(buttons.nth(1)).toHaveAccessibleName('Retirer le filtre : Laval');
    });

    test('no-auto-remove : le groupe ne déplace pas le focus et n’annonce rien, même quand l’application retire l’étiquette', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Web component seulement : sur la page Svelte, cette application utilise une liste liée.
        test.skip(page.url().includes('Svelte.test.html'), 'liste liée en Svelte');
        const buttons = page.locator('#app-list button');
        await activate(buttons.nth(1));
        await expect(buttons).toHaveCount(2);
        await page.waitForTimeout(300);
        for (let i = 0; i < 2; i++) await expect(buttons.nth(i)).not.toBeFocused();
        await expect(statusMessages(page, /retiré/)).toHaveCount(0);
    });

    test('liste liée (Svelte) : le groupe retire l’entrée, déplace le focus et annonce le retrait', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        test.skip(!page.url().includes('Svelte.test.html'), 'bind:items : composant Svelte seulement');
        const buttons = page.locator('#app-list button');
        await activate(buttons.nth(1));
        await expect(buttons).toHaveCount(2);
        await expect(buttons.nth(1)).toBeFocused();
        await expect(statusMessages(page, 'Filtre Capitale-Nationale retiré')).toHaveCount(1);
    });

    test('sans no-auto-remove, le groupe retire l’étiquette de l’écran mais l’application la garde', {
        tag: ['@baseline', '@tag-group']
    }, async ({page}) => {
        // Contre-exemple qui justifie no-auto-remove (ou bind:items en Svelte) dans la doc.
        await page.locator('#app-divergence button').nth(1).click();
        await expect(page.locator('#app-divergence button')).toHaveCount(2);
        await expect(page.locator('#app-divergence-state')).toHaveText('3 filtres');
    });
});
