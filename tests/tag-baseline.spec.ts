import {expect, test} from "@playwright/test";
import path = require('path');

// Étiquette (<qc-tag>). La fixture reprend les exemples de la doc (_tag.html), dans le
// même ordre. Elle est jouée à deux largeurs :
// - bureau : 1280 px ;
// - mobile : 375 px (Figma n'a pas de cadre mobile pour ce composant), sous sm (768 px).
// Les captures sont partagées avec le test svelte auto-généré (mêmes noms).
// Les cas créés dynamiquement (langue, aria-label modifié) utilisent la balise qc-tag,
// définie sur les deux pages de test.
const desktop = {width: 1280, height: 720};
const mobile = {width: 375, height: 720};

test.beforeEach(async ({page}) => {
    const htmlFilePath = path.resolve(__dirname, '../public/tagBaseline.test.html');
    await page.goto(`file://${htmlFilePath}`);
    await page.evaluate(async () => {
        await (document as any).fonts?.ready;
    });
});

async function clipAround(page, selector: string) {
    const area = (await page.locator(selector).boundingBox())!;
    return {x: area.x - 8, y: area.y - 8, width: area.width + 16, height: area.height + 16};
}

// Enregistre chaque qc-remove reçu (sans { once: true } : un doublon doit se voir).
async function ecouterQcRemove(page, ancestorSelector?: string) {
    await page.evaluate(() => {
        const recues: any[] = [];
        (window as any).qcRemoveRecues = recues;
        (window as any).enregistrerQcRemove = (ou: string) => (event: any) => recues.push({
            ou, detail: event.detail, bubbles: event.bubbles, composed: event.composed
        });
    });
    // L'ancêtre peut être dans le shadow DOM de la fixture Svelte : le locator le traverse.
    if (ancestorSelector) {
        await page.locator(ancestorSelector).evaluate(element =>
            element.addEventListener('qc-remove', (window as any).enregistrerQcRemove('ancetre')));
    }
    await page.evaluate(() =>
        document.addEventListener('qc-remove', (window as any).enregistrerQcRemove('document')));
}

async function emissions(page): Promise<any[]> {
    await page.waitForTimeout(100);
    return page.evaluate(() => (window as any).qcRemoveRecues);
}

test.describe('Étiquette', () => {
    test('rendu bureau des exemples', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await page.setViewportSize(desktop);
        await expect(page).toHaveScreenshot('tag-desktop.png', {fullPage: true});
    });

    test('rendu mobile des exemples', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await page.setViewportSize(mobile);
        await expect(page).toHaveScreenshot('tag-mobile.png', {fullPage: true});
    });

    test('survol d’une étiquette de navigation : bordure de 1 px', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await page.setViewportSize(desktop);
        await page.locator('#cas-navigation a').hover();
        await expect(page).toHaveScreenshot('tag-hover-navigation.png', {
            clip: await clipAround(page, '#cas-navigation a')
        });
    });

    test('survol d’une étiquette avec suppression : bordure de 1 px', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await page.setViewportSize(desktop);
        await page.locator('#cas-suppression button').hover();
        await expect(page).toHaveScreenshot('tag-hover-suppression.png', {
            clip: await clipAround(page, '#cas-suppression button')
        });
    });

    for (const cas of ['navigation', 'externe', 'suppression']) {
        test(`focus sur l’étiquette (${cas}) : contour rectangulaire`, {
            tag: ['@baseline', '@tag', '@keyboard']
        }, async ({page}) => {
            await page.setViewportSize(desktop);
            const target = page.locator(`#cas-${cas} a, #cas-${cas} button`).first();
            await target.focus();
            expect(await target.evaluate(element => element.getClientRects().length)).toBe(1);
            await expect(page).toHaveScreenshot(`tag-focus-${cas}.png`, {
                clip: await clipAround(page, `#cas-${cas} a, #cas-${cas} button`)
            });
        });
    }

    // États par largeur et en contraste élevé : styles calculés, comparés à une couleur
    // résolue dans le même arbre (shadow DOM compris), sans capture.
    async function etat(page, selecteur: string, action: 'repos' | 'survol' | 'focus', couleur: string) {
        const cible = page.locator(selecteur);
        if (action === 'survol') await cible.hover();
        if (action === 'focus') await cible.focus();
        await page.waitForTimeout(300); // fin des transitions
        return cible.evaluate((element, couleur) => {
            const style = getComputedStyle(element);
            const lu = {
                contour: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor} ${style.outlineOffset}`,
                bordure: `${style.borderTopStyle} ${style.borderTopWidth} ${style.borderTopColor}`,
                couleurBordure: style.borderTopColor,
                couleurContour: style.outlineColor,
                fond: style.backgroundColor,
                focusVisible: element.matches(':focus-visible'),
            };
            // Sonde hors de l'étiquette (un ajout dans le contenu slotté ferait perdre le
            // survol), dans le même arbre pour hériter des variables CSS.
            const conteneur = element.closest('[id^="cas-"]')
                ?? (element.getRootNode() as ShadowRoot).host.closest('[id^="cas-"]')!;
            const sonde = document.createElement('span');
            sonde.style.color = couleur;
            conteneur.after(sonde);
            const attendue = getComputedStyle(sonde).color;
            sonde.remove();
            return {...lu, attendue};
        }, couleur);
    }

    for (const [largeur, taille] of [['bureau', desktop], ['mobile', mobile]] as const) {
        test(`survol (${largeur}) : bordure de 1 px bleu clair`, {
            tag: ['@baseline', '@tag']
        }, async ({page}) => {
            await page.setViewportSize(taille);
            const lien = await etat(page, '#cas-navigation a', 'survol', 'var(--qc-color-blue-light)');
            expect(lien.contour).toBe(`solid 1px ${lien.attendue} -1px`);
            await page.mouse.move(0, 0);
            const bouton = await etat(page, '#cas-suppression button', 'survol', 'var(--qc-color-blue-light)');
            expect(bouton.bordure).toBe(`solid 1px ${bouton.attendue}`);
        });

        test(`focus (${largeur}) : contour de 2 px bleu clair, décalé de 2 px`, {
            tag: ['@baseline', '@tag', '@keyboard']
        }, async ({page}) => {
            await page.setViewportSize(taille);
            for (const selecteur of ['#cas-navigation a', '#cas-suppression button']) {
                const focus = await etat(page, selecteur, 'focus', 'var(--qc-color-blue-light)');
                expect(focus.focusVisible).toBe(true);
                expect(focus.contour).toBe(`solid 2px ${focus.attendue} 2px`);
            }
        });
    }

    // Contraste élevé : lien et bouton en couleurs système fixées (forced-color-adjust:
    // none), les mêmes dans tous les navigateurs.
    test('contraste élevé, repos : contour du lien en LinkText, bordure du bouton en ButtonText', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await page.emulateMedia({forcedColors: 'active'});
        const lien = await etat(page, '#cas-navigation a', 'repos', 'LinkText');
        expect(lien.contour).toBe(`solid 1px ${lien.attendue} -1px`);
        const bouton = await etat(page, '#cas-suppression button', 'repos', 'ButtonText');
        expect(bouton.bordure).toBe(`solid 1px ${bouton.attendue}`);
        expect(bouton.fond).toBe((await etat(page, '#cas-suppression button', 'repos', 'Canvas')).attendue);
    });

    test('contraste élevé, survol : limite en Highlight', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await page.emulateMedia({forcedColors: 'active'});
        const lien = await etat(page, '#cas-navigation a', 'survol', 'Highlight');
        expect(lien.contour).toBe(`solid 1px ${lien.attendue} -1px`);
        await page.mouse.move(0, 0);
        const bouton = await etat(page, '#cas-suppression button', 'survol', 'Highlight');
        expect(bouton.bordure).toBe(`solid 1px ${bouton.attendue}`);
    });

    test('contraste élevé, focus : contour de 2 px en Highlight', {
        tag: ['@baseline', '@tag', '@keyboard']
    }, async ({page}) => {
        await page.emulateMedia({forcedColors: 'active'});
        for (const selecteur of ['#cas-navigation a', '#cas-suppression button']) {
            const focus = await etat(page, selecteur, 'focus', 'Highlight');
            expect(focus.contour).toBe(`solid 2px ${focus.attendue} 2px`);
        }
    });

    test('le lien occupe toute l’étiquette', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        const link = (await page.locator('#cas-navigation a').boundingBox())!;
        const tag = (await page.locator('#cas-navigation > *').first().boundingBox())!;
        expect(Math.round(link.width)).toBe(Math.round(tag.width));
        expect(Math.round(link.height)).toBe(Math.round(tag.height));
        expect(Math.round(link.height)).toBe(40);
    });

    for (const [largeur, taille] of [['bureau', desktop], ['mobile', mobile]] as const) {
        test(`groupe d’étiquettes (${largeur}) : 8 px entre les étiquettes, à l’horizontale et à la verticale`, {
            tag: ['@baseline', '@tag']
        }, async ({page}) => {
            await page.setViewportSize(taille);
            const boites = await page.locator('#cas-groupe > *').evaluateAll(elements =>
                elements.map(element => element.getBoundingClientRect().toJSON()));
            expect(boites).toHaveLength(10);
            const horizontaux: number[] = [];
            const verticaux: number[] = [];
            boites.slice(1).forEach((boite, i) => {
                const precedente = boites[i];
                if (Math.abs(boite.top - precedente.top) < 1) horizontaux.push(Math.round(boite.left - precedente.right));
                else verticaux.push(Math.round(boite.top - precedente.bottom));
            });
            expect(verticaux.length).toBeGreaterThan(0); // au moins deux lignes
            expect(new Set([...horizontaux, ...verticaux])).toEqual(new Set([8]));
        });
    }

    test('libellé long : deux lignes au plus', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await page.setViewportSize(desktop);
        for (const selector of ['#cas-long a', '#cas-long button']) {
            const box = (await page.locator(selector).boundingBox())!;
            expect(Math.round(box.height)).toBe(60);
        }
    });

    test('étiquette de navigation : transition au survol, aucune sur l’anneau de focus', {
        tag: ['@baseline', '@tag', '@keyboard']
    }, async ({page}) => {
        await page.setViewportSize(desktop);
        const link = page.locator('#cas-navigation a');
        await link.hover();
        expect(await link.evaluate(element => getComputedStyle(element).transitionDuration)).toBe('0.25s');
        await page.mouse.move(0, 0);
        await link.focus();
        const focused = await link.evaluate(element => {
            const style = getComputedStyle(element);
            return {
                focusVisible: element.matches(':focus-visible'),
                duration: style.transitionDuration,
                width: style.outlineWidth
            };
        });
        expect(focused).toEqual({focusVisible: true, duration: '0s', width: '2px'});
    });

    test('contraste élevé : libellé long coupé après deux lignes, limite visible', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await page.setViewportSize(desktop);
        await page.emulateMedia({forcedColors: 'active'});
        for (const selector of ['#cas-long a', '#cas-long button']) {
            const measures = await page.locator(selector).evaluate(element => {
                const style = getComputedStyle(element);
                const clamped = element.querySelector('.qc-tag-label') ?? element;
                return {
                    forced: matchMedia('(forced-colors: active)').matches,
                    height: Math.round(element.getBoundingClientRect().height),
                    // Zone visible du libellé (overflow) : deux lignes, rien de plus.
                    visibleLines: Math.round(clamped.clientHeight / parseFloat(getComputedStyle(clamped).lineHeight)),
                    boundary: style.outlineColor !== 'rgba(0, 0, 0, 0)'
                        || style.borderTopColor !== 'rgba(0, 0, 0, 0)'
                };
            });
            expect(measures).toEqual({forced: true, height: 60, visibleLines: 2, boundary: true});
        }
    });

    test('clic sur l’étiquette avec suppression : qc-remove émis une seule fois, l’étiquette reste', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await ecouterQcRemove(page, '#cas-suppression');
        await page.locator('#cas-suppression button').click();
        const recues = await emissions(page);
        // Un écouteur sur un ancêtre, un sur document : chacun reçoit l'événement une fois.
        expect(recues).toEqual([
            {ou: 'ancetre', detail: {value: 'etiquette', label: 'Étiquette'}, bubbles: true, composed: true},
            {ou: 'document', detail: {value: 'etiquette', label: 'Étiquette'}, bubbles: true, composed: true},
        ]);
        await expect(page.locator('#cas-suppression button')).toHaveCount(1);
    });

    for (const key of ['Enter', ' ']) {
        test(`touche ${key === ' ' ? 'Espace' : key} sur l’étiquette avec suppression : qc-remove émis une seule fois`, {
            tag: ['@baseline', '@tag', '@keyboard']
        }, async ({page}) => {
            await ecouterQcRemove(page);
            await page.locator('#cas-suppression button').focus();
            await page.keyboard.press(key);
            const recues = await emissions(page);
            expect(recues.map(recue => recue.detail)).toEqual([{value: 'etiquette', label: 'Étiquette'}]);
        });
    }

    for (const cas of ['navigation', 'externe', 'long']) {
        test(`clic sur le lien d’une étiquette de navigation (${cas}) : aucun qc-remove`, {
            tag: ['@baseline', '@tag']
        }, async ({page}) => {
            await ecouterQcRemove(page);
            // Le test ne quitte pas la page : seul l'événement compte.
            await page.evaluate(() => document.addEventListener('click', event => event.preventDefault()));
            await page.locator(`#cas-${cas} a`).first().click();
            expect(await emissions(page)).toEqual([]);
        });
    }

    test('sans value, qc-remove transmet le libellé comme valeur', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await ecouterQcRemove(page);
        await page.locator('#cas-long button').click();
        const label = 'Étiquette avec un très long libellé qui dépasse deux lignes : la fin est coupée et remplacée par des points de suspension';
        expect((await emissions(page)).map(recue => recue.detail)).toEqual([{value: label, label}]);
    });

    test('Tab parcourt les étiquettes dans l’ordre de la page, Maj+Tab revient', {
        tag: ['@baseline', '@tag', '@keyboard']
    }, async ({page, browserName}) => {
        await page.setViewportSize(desktop);
        // WebKit (comme Safari) n'atteint les liens qu'avec Option+Tab.
        const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
        const focusActuel = () => page.evaluate(() => {
            let element: any = document.activeElement;
            while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
            const cas = element?.closest('[id^="cas-"]')
                ?? (element?.getRootNode() as any)?.host?.closest('[id^="cas-"]');
            return `${cas?.id} ${element?.tagName.toLowerCase()}`;
        });
        const ordre: string[] = [];
        for (let i = 0; i < 15; i++) {
            await page.keyboard.press(tab);
            ordre.push(await focusActuel());
        }
        expect(ordre).toEqual([
            'cas-navigation a', 'cas-externe a', 'cas-suppression button',
            ...Array(10).fill('cas-groupe button'),
            'cas-long a', 'cas-long button',
        ]);
        await page.keyboard.press(browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab');
        expect(await focusActuel()).toBe('cas-long a');
    });

    test('le bouton ne soumet pas un formulaire', {
        tag: ['@baseline', '@tag', '@form']
    }, async ({page}) => {
        await expect(page.locator('#cas-suppression button')).toHaveAttribute('type', 'button');
    });

    test('nom accessible par défaut, en français', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await expect(page.locator('#cas-suppression button'))
            .toHaveAccessibleName('Retirer le filtre : Étiquette');
    });

    // CLS : avec le bundle retardé, chaque étiquette a déjà sa taille finale avant
    // l'upgrade (règles :not(:defined) de _tag.scss). Sur la page Svelte, le rendu
    // n'existe qu'après le montage : la liste est vide et le test ne mesure rien.
    test('aucun décalage à l’upgrade du web component', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        // Le bundle est d'abord servi vide (page sans upgrade), puis chargé à part.
        await page.route('**/qc-sdg.min.js', route => route.fulfill({body: '', contentType: 'text/javascript'}), {times: 1});
        const htmlFilePath = path.resolve(__dirname, '../public/tagBaseline.test.html');
        await page.goto(`file://${htmlFilePath}`);
        await page.evaluate(async () => { await (document as any).fonts?.ready; });
        const boxes = () => page.evaluate(() => [...document.querySelectorAll('qc-tag')].map(tag => {
            const r = tag.getBoundingClientRect();
            return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
        }));
        const before = await boxes();
        await page.evaluate(() => {
            const script = document.createElement('script');
            // Paramètre : une autre URL que la première requête, servie vide.
            script.src = '../dist/js/qc-sdg.min.js?upgrade';
            document.head.append(script);
        });
        await page.waitForFunction(() => customElements.get('qc-tag'));
        await page.waitForTimeout(300);
        expect(await boxes()).toEqual(before);
    });
});

// Comportement dans une application : fixture tagDynamique, où l'application garde
// l'état. Les deux suites (web component et Svelte) passent par les mêmes boutons.
test.describe('Étiquette dans une application', () => {
    test.beforeEach(async ({page}) => {
        const htmlFilePath = path.resolve(__dirname, '../public/tagDynamiqueBaseline.test.html');
        await page.goto(`file://${htmlFilePath}`);
        await page.evaluate(async () => {
            await (document as any).fonts?.ready;
        });
    });

    test('liste : l’application retire l’étiquette cliquée, l’ordre des autres reste', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await expect(page.locator('#cas-liste button')).toHaveCount(3);
        await page.locator('#cas-liste button').nth(1).click();
        await expect(page.locator('#cas-liste button')).toHaveCount(2);
        await expect(page.locator('#cas-liste button').nth(0)).toHaveAccessibleName('Retirer le filtre : Montréal');
        await expect(page.locator('#cas-liste button').nth(1)).toHaveAccessibleName('Retirer le filtre : Laval');
    });

    test('liste : une étiquette ajoutée s’affiche à la fin, puis se retire', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await page.locator('#ajouter').click();
        const boutons = page.locator('#cas-liste button');
        await expect(boutons).toHaveCount(4);
        await expect(boutons.nth(3)).toHaveAccessibleName('Retirer le filtre : Lévis');
        await boutons.nth(0).click();
        await expect(boutons).toHaveCount(3);
        await expect(boutons.nth(0)).toHaveAccessibleName('Retirer le filtre : Capitale-Nationale');
        await expect(boutons.nth(2)).toHaveAccessibleName('Retirer le filtre : Lévis');
    });

    test('le gestionnaire de clic transmis est appelé une fois par clic', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await ecouterQcRemove(page);
        await page.locator('#dyn-onclick button').click();
        expect((await emissions(page)).map(recue => recue.detail))
            .toEqual([{value: 'sherbrooke', label: 'Sherbrooke'}]);
        expect(await page.evaluate(() => (window as any).journalTag)).toEqual(['onclick']);
    });

    test('aria-label remplace le nom par défaut et suit ses modifications', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        const button = page.locator('#dyn-aria button');
        await expect(button).toHaveAccessibleName('Retirer la région : Montréal');
        await page.locator('#modifier-aria').click();
        await expect(button).toHaveAccessibleName('Retirer la ville : Montréal');
    });

    test('aria-label ajouté après le montage', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        const button = page.locator('#dyn-aria-ajout button');
        await expect(button).toHaveAccessibleName('Retirer le filtre : Laval');
        await page.locator('#modifier-aria').click();
        await expect(button).toHaveAccessibleName('Retirer la ville : Laval');
    });

    test('libellé modifié après le montage : le nom accessible suit', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        const button = page.locator('#dyn-libelle button');
        await expect(button).toHaveAccessibleName('Retirer le filtre : Québec');
        await page.locator('#modifier-libelle').click();
        await expect(button).toHaveAccessibleName('Retirer le filtre : Lévis');
    });

    test('libellé modifié après le montage : detail de qc-remove suit', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await page.locator('#modifier-libelle').click();
        await expect(page.locator('#dyn-libelle button')).toHaveAccessibleName('Retirer le filtre : Lévis');
        await ecouterQcRemove(page);
        await page.locator('#dyn-libelle button').click();
        expect((await emissions(page)).map(recue => recue.detail)).toEqual([{value: 'Lévis', label: 'Lévis'}]);
    });

    test('value vide : qc-remove transmet le libellé comme valeur', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await ecouterQcRemove(page);
        await page.locator('#dyn-value-vide button').click();
        expect((await emissions(page)).map(recue => recue.detail)).toEqual([{value: 'Alma', label: 'Alma'}]);
    });

    test('value modifiée après le montage : detail de qc-remove suit', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await page.locator('#modifier-value').click();
        await ecouterQcRemove(page);
        await page.locator('#dyn-value-modifiee button').click();
        expect((await emissions(page)).map(recue => recue.detail))
            .toEqual([{value: 'baie-comeau-apres', label: 'Baie-Comeau'}]);
    });

    test('aria-label retiré après le montage : le nom accessible par défaut revient', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        const bouton = page.locator('#dyn-aria-retrait button');
        await expect(bouton).toHaveAccessibleName('Retirer la ville : Gaspé');
        await page.locator('#retirer-aria').click();
        await expect(bouton).toHaveAccessibleName('Retirer le filtre : Gaspé');
    });

    test('libellé avec balise HTML : seul le texte est lu et transmis', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        const bouton = page.locator('#dyn-html button');
        await expect(bouton).toHaveAccessibleName('Retirer le filtre : Sept-Îles');
        await ecouterQcRemove(page);
        // Clic sur le texte en gras, dans le bouton (Playwright refuse de viser le bouton
        // sous un élément slotté).
        await page.locator('#dyn-html strong').click();
        expect((await emissions(page)).map(recue => recue.detail)).toEqual([{value: 'Sept-Îles', label: 'Sept-Îles'}]);
    });

    test('libellé avec caractères spéciaux : nom accessible et detail exacts', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        const libelle = 'Rivière-du-Loup & « Bas » <Saint-Laurent>';
        const bouton = page.locator('#dyn-caracteres button');
        await expect(bouton).toHaveAccessibleName(`Retirer le filtre : ${libelle}`);
        await ecouterQcRemove(page);
        await bouton.click();
        expect((await emissions(page)).map(recue => recue.detail)).toEqual([{value: libelle, label: libelle}]);
    });

    test('removable posé après le montage : aucun effet (lu au montage seulement)', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await expect(page.locator('#dyn-removable button')).toHaveCount(0);
        await page.locator('#poser-removable').click();
        await page.waitForTimeout(100);
        await expect(page.locator('#dyn-removable button')).toHaveCount(0);
    });

    test('removable="false" active aussi la suppression (seule la présence compte)', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await expect(page.locator('#dyn-removable-false button')).toHaveAccessibleName('Retirer le filtre : Lévis');
    });

    test('aria-label vide : le nom accessible par défaut reste', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await expect(page.locator('#dyn-aria-vide button')).toHaveAccessibleName('Retirer le filtre : Rimouski');
    });

    test('nom accessible par défaut, en français sans langue de page', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await page.locator('#ajouter-sans-langue').click();
        expect(await page.evaluate(() => document.documentElement.hasAttribute('lang'))).toBe(false);
        await expect(page.locator('#cas-langue-absente button')).toHaveAccessibleName('Retirer le filtre : Montréal');
    });

    test('nom accessible par défaut, en anglais pour une autre langue de page', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        await page.locator('#ajouter-en').click();
        await expect(page.locator('#cas-langue button')).toHaveAccessibleName('Remove filter: Montreal');
    });

    for (const cas of ['vide-navigation', 'vide-suppression', 'espaces-navigation', 'espaces-suppression']) {
        test(`contenu ${cas.replace('-', ' (')}) : rien n’est affiché`, {
            tag: ['@baseline', '@tag']
        }, async ({page}) => {
            // L'étiquette elle-même (span, lien ou bouton), dans le shadow DOM ou non.
            const etiquette = page.locator(`#dyn-${cas} .qc-tag`);
            await expect(etiquette).toHaveCount(1);
            const taille = await etiquette.evaluate(element => {
                const r = element.getBoundingClientRect();
                return {width: Math.round(r.width), height: Math.round(r.height)};
            });
            expect(taille).toEqual({width: 0, height: 0});
        });
    }

    test('libellé vidé après le montage : l’étiquette disparaît', {
        tag: ['@baseline', '@tag']
    }, async ({page}) => {
        const bouton = page.locator('#dyn-devient-vide button');
        await expect(bouton).toBeVisible();
        await page.locator('#vider-libelle').click();
        await expect(bouton).toBeHidden();
    });

    // Cas non pris en charge (doc, « Cas non pris en charge ») : les tests documentent le
    // comportement réel, sans le promettre.
    test.describe('Cas non pris en charge : comportement réel', () => {
        // Élément qui a le focus, à travers les shadow DOM.
        const focusProfond = (page) => page.evaluate(() => {
            let actif: any = document.activeElement;
            while (actif?.shadowRoot?.activeElement) actif = actif.shadowRoot.activeElement;
            return actif?.tagName;
        });

        test('suppression dans un groupe : le focus revient à la page', {
            tag: ['@baseline', '@tag']
        }, async ({page}) => {
            // La suite (Tab) dépend du rendu de l'application : liste reconstruite ou non.
            await page.locator('#cas-liste button').nth(1).focus();
            await page.keyboard.press('Enter');
            await expect(page.locator('#cas-liste button')).toHaveCount(2);
            expect(await focusProfond(page)).toBe('BODY');
        });

        test('étiquette à la fois lien et supprimable : un seul bouton, le clic suit le lien et émet qc-remove une fois', {
            tag: ['@baseline', '@tag']
        }, async ({page}) => {
            await ecouterQcRemove(page);
            await expect(page.locator('#nc-lien-supprimable button')).toHaveCount(1);
            await expect(page.locator('#nc-lien-supprimable a')).toHaveCount(1);
            await page.locator('#nc-lien-supprimable a').click();
            expect(page.url()).toMatch(/#lien-supprimable$/);
            expect((await emissions(page)).length).toBe(1);
        });

        test('attribut disabled : ignoré, le bouton reste actif et émet qc-remove', {
            tag: ['@baseline', '@tag']
        }, async ({page}) => {
            await ecouterQcRemove(page);
            const bouton = page.locator('#nc-desactive button');
            await expect(bouton).toBeEnabled();
            await bouton.click();
            expect((await emissions(page)).length).toBe(1);
        });

        test('attribut aria-pressed : ignoré, le bouton n’est pas un bouton bascule', {
            tag: ['@baseline', '@tag']
        }, async ({page}) => {
            await expect(page.locator('#nc-selectionne button')).not.toHaveAttribute('aria-pressed');
        });

        for (const [cas, selecteur] of [['suppression', '#dyn-aria button'], ['navigation', '#nc-jamais-visite a']]) {
            test(`état actif (${cas}) : même apparence qu’au survol`, {
                tag: ['@baseline', '@tag']
            }, async ({page}) => {
                const cible = page.locator(selecteur);
                const apparence = () => cible.evaluate(element => {
                    const style = getComputedStyle(element);
                    return [style.color, style.backgroundColor, style.borderColor, style.outlineColor].join(' ');
                });
                await cible.hover();
                await page.waitForTimeout(300); // fin de la transition du survol
                const survol = await apparence();
                await page.mouse.down();
                await page.waitForTimeout(300);
                const actif = await apparence();
                await page.mouse.up();
                expect(actif).toBe(survol);
            });
        }

        test('lien visité : même rendu qu’un lien non visité', {
            tag: ['@baseline', '@tag']
        }, async ({page, browserName}) => {
            // Les navigateurs cachent :visited aux scripts, et l'historique d'une page
            // file:// ne le déclenche pas de façon fiable. Chromium seul permet de forcer
            // l'état (protocole DevTools) : comparaison des pixels, même lien, même position.
            test.skip(browserName !== 'chromium', 'état :visited forçable sous Chromium seulement');
            const lien = page.locator('#nc-visite a');
            const avant = await lien.screenshot();
            const cdp = await page.context().newCDPSession(page);
            // Arbre complet, shadow DOM compris, puis recherche du lien par son href.
            const {root} = await cdp.send('DOM.getDocument', {depth: -1, pierce: true});
            const trouves: number[] = [];
            const parcourir = (noeud: any) => {
                const attributs: string[] = noeud.attributes ?? [];
                const href = attributs.indexOf('href');
                if (noeud.nodeName === 'A' && href >= 0 && attributs[href + 1] === '#lien-visite') {
                    trouves.push(noeud.nodeId);
                }
                [...(noeud.children ?? []), ...(noeud.shadowRoots ?? [])].forEach(parcourir);
            };
            parcourir(root);
            expect(trouves.length).toBe(1);
            await cdp.send('CSS.enable');
            await cdp.send('CSS.forcePseudoState', {nodeId: trouves[0], forcedPseudoClasses: ['visited']});
            await page.waitForTimeout(100);
            const apres = await lien.screenshot();
            expect(apres.equals(avant)).toBe(true);
        });
    });
});
