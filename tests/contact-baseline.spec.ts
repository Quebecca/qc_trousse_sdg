import {expect, test} from "@playwright/test";
import path = require('path');

// Coordonnées (<qc-contact>, <qc-contact-item>). La fixture contact reprend les exemples
// de la doc (_contact.html), dans le même ordre. Elle est jouée à deux largeurs :
// - bureau : 1280 px ;
// - mobile : 414 px, pour un bloc de 382 px, la largeur du cadre mobile Figma
//   (la page garde 16 px de chaque côté), sous sm (768 px).
// La fixture contactDynamique porte les cas limites, les changements après le montage
// et les cas non pris en charge.
// Les captures sont partagées avec le test svelte auto-généré (mêmes noms). Les
// sélecteurs CSS traversent le shadow DOM : ils visent les mêmes éléments internes
// (.qc-contact, .qc-contact-item…) sur les deux pages.
const desktop = {width: 1280, height: 720};
const mobile = {width: 414, height: 720};

async function ouvrir(page, fixture: string) {
    const htmlFilePath = path.resolve(__dirname, `../public/${fixture}`);
    await page.goto(`file://${htmlFilePath}`);
    await page.evaluate(async () => {
        await (document as any).fonts?.ready;
    });
}

// Couleur d'un token, résolue dans l'arbre de l'élément visé (shadow DOM compris).
async function couleurToken(page, selector: string, token: string) {
    return page.locator(selector).first().evaluate((element, token) => {
        const sonde = document.createElement('span');
        sonde.style.color = `var(${token})`;
        element.append(sonde);
        const couleur = getComputedStyle(sonde).color;
        sonde.remove();
        return couleur;
    }, token);
}

// Texte d'un élément : celui du host pour le web component (contenu slotté), celui de
// la zone de contenu pour Svelte.
async function texte(locator) {
    return (await locator.evaluate(element => {
        const host = (element.getRootNode() as any).host;
        // Svelte : la zone de contenu seule (l'icône de fonte est aussi du texte).
        return (host?.localName === 'qc-contact-item' ? host : element.querySelector('.qc-contact-item-content')).textContent;
    })).trim();
}

async function boite(page, selector: string) {
    return (await page.locator(selector).first().boundingBox())!;
}

async function clipAround(page, selector: string) {
    const area = await boite(page, selector);
    return {x: area.x - 8, y: area.y - 8, width: area.width + 16, height: area.height + 16};
}

test.describe('Coordonnées', () => {
    test.beforeEach(async ({page}) => {
        await ouvrir(page, 'contactBaseline.test.html');
    });

    test('rendu bureau des exemples', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await page.setViewportSize(desktop);
        await expect(page).toHaveScreenshot('contact-desktop.png', {fullPage: true});
    });

    test('rendu mobile des exemples', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await page.setViewportSize(mobile);
        await expect(page).toHaveScreenshot('contact-mobile.png', {fullPage: true});
    });

    test('bloc de coordonnées, bureau : dimensions de la maquette', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await page.setViewportSize(desktop);
        const bloc = await boite(page, '#cas-bloc .qc-contact');
        const titre = await boite(page, '#cas-bloc .qc-contact-title');
        const elements = page.locator('#cas-bloc .qc-contact-item');
        expect(bloc.width).toBe(825);
        expect(bloc.height).toBe(448);
        expect(titre.y - bloc.y).toBe(24);
        expect(titre.x - bloc.x).toBe(16);
        const hauts: number[] = [];
        for (let i = 0; i < await elements.count(); i++) {
            const element = (await elements.nth(i).boundingBox())!;
            const icone = (await elements.nth(i).locator('.qc-contact-item-icon').boundingBox())!;
            const contenu = (await elements.nth(i).locator('.qc-contact-item-content').boundingBox())!;
            expect(icone.x - bloc.x).toBe(16);
            expect([icone.width, icone.height]).toEqual([24, 24]);
            expect(contenu.x - (icone.x + icone.width)).toBe(8);
            hauts.push(element.y - bloc.y, element.y + element.height - bloc.y);
        }
        // Titre → premier élément : 24 px ; entre deux éléments : 16 px ; bas : 24 px.
        expect(hauts[0] - (titre.y + titre.height - bloc.y)).toBe(24);
        for (let i = 2; i < hauts.length; i += 2) {
            expect(hauts[i] - hauts[i - 1]).toBe(16);
        }
        expect(bloc.height - hauts[hauts.length - 1]).toBe(24);
    });

    test('bloc de coordonnées, mobile : dimensions de la maquette', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await page.setViewportSize(mobile);
        const bloc = await boite(page, '#cas-bloc .qc-contact');
        expect([bloc.width, bloc.height]).toEqual([382, 496]);
        const valeurs = await boite(page, '#cas-valeurs .qc-contact');
        expect(valeurs.height).toBe(296);
    });

    test('largeur au plus 825 px, marges haut et bas de 56 px', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await page.setViewportSize(desktop);
        const style = await page.locator('#cas-bloc .qc-contact').evaluate(element => {
            const s = getComputedStyle(element);
            return [s.maxWidth, s.marginTop, s.marginBottom];
        });
        expect(style).toEqual(['825px', '56px', '56px']);
    });

    test('encadré : bordure intérieure de 1 px gris pâle, fond de page', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const attendue = await couleurToken(page, '#cas-bloc .qc-contact', '--qc-color-grey-light');
        const fond = await couleurToken(page, '#cas-bloc .qc-contact', '--qc-color-background');
        const style = await page.locator('#cas-bloc .qc-contact').evaluate(element => {
            const s = getComputedStyle(element);
            return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.outlineOffset, s.backgroundColor];
        });
        expect(style).toEqual(['solid', '1px', attendue, '-1px', fond]);
    });

    test('titre, texte et icônes en couleur de texte principale', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const attendue = await couleurToken(page, '#cas-bloc .qc-contact', '--qc-color-text-primary');
        for (const selector of ['#cas-bloc .qc-contact-title', '#cas-bloc .qc-contact-item-content', '#cas-bloc .qc-icon']) {
            expect(await page.locator(selector).first().evaluate(element => getComputedStyle(element).color)).toBe(attendue);
        }
    });

    test('titre : gras, 16/24', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const style = await page.locator('#cas-bloc .qc-contact-title').evaluate(element => {
            const s = getComputedStyle(element);
            return [s.fontWeight, s.fontSize, s.lineHeight];
        });
        expect(style).toEqual(['700', '16px', '24px']);
    });

    test('liens : couleur de lien et soulignés', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const attendue = await couleurToken(page, '#cas-bloc a[href^="tel:"]', '--qc-color-link-text');
        for (const selector of ['a[href^="tel:"]', 'a[href^="mailto:"]']) {
            const style = await page.locator(`#cas-bloc ${selector}`).evaluate(element => {
                const s = getComputedStyle(element);
                return [s.color, s.textDecorationLine];
            });
            expect(style).toEqual([attendue, 'underline']);
        }
    });

    test('arbre d’accessibilité de l’exemple « Bloc de coordonnées »', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await expect(page.locator('#cas-bloc')).toMatchAriaSnapshot(`
          - heading "Joindre le ministère de l’Exemple" [level=2]
          - list:
            - listitem:
              - img "Personne responsable"
              - text: Geneviève Tremblay-Bouchard Responsable des renseignements
            - listitem:
              - img "Jours d’ouverture"
              - text: Du lundi au vendredi
            - listitem:
              - img "Heures d’ouverture"
              - text: De 8 h 30 à 16 h 30
            - listitem:
              - img "Numéros de téléphone"
              - link "418 555-0100":
                - /url: tel:+1-418-555-0100
            - listitem:
              - img "Télécopieur"
              - text: 418 555-0101
            - listitem:
              - img "Adresse"
              - text: 900, boulevard René-Lévesque Est, 2e étage Québec (Québec) G1R 2B5
            - listitem:
              - img "Courriels"
              - link "renseignements.generaux@exemple.gouv.qc.ca"
            - listitem:
              - img "Sites Web"
              - link /Site Web du ministère de l’Exemple/
        `);
    });

    // L'instantané d'arbre ci-dessus ne détecte pas, à lui seul, la perte du rôle
    // list (constaté par mutation) : le rôle se vérifie à part.
    test('le bloc est annoncé comme une liste, un élément par ligne', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        // Les éléments slottés ne sont pas des descendants DOM de la liste (web
        // component) : on compte les deux rôles dans le bloc.
        await expect(page.locator('#cas-bloc').getByRole('list')).toHaveCount(1);
        await expect(page.locator('#cas-bloc').getByRole('listitem')).toHaveCount(8);
    });

    const types = [
        ['person', 'person', 'Personne responsable'],
        ['date', 'calendar_today', 'Jours d’ouverture'],
        ['hours', 'schedule', 'Heures d’ouverture'],
        ['phone', 'call', 'Numéros de téléphone'],
        ['fax', 'fax', 'Télécopieur'],
        ['address', 'place', 'Adresse'],
        ['email', 'mail', 'Courriels'],
        ['website', 'laptop_chromebook', 'Sites Web'],
    ];
    types.forEach(([type, icone, libelle], index) => {
        test(`type ${type} : icône ${icone}, libellé « ${libelle} »`, {
            tag: ['@baseline', '@contact']
        }, async ({page}) => {
            const element = page.locator('#cas-bloc .qc-contact-item').nth(index);
            const icon = element.locator('.qc-icon');
            await expect(icon).toHaveAttribute('data-img-type', icone);
            await expect(icon).toHaveAttribute('role', 'img');
            await expect(icon).toHaveAttribute('aria-label', libelle);
        });
    });

    test('plusieurs valeurs : liste sans puces, sans retrait et sans marge', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const listes = page.locator('#cas-valeurs ul');
        await expect(listes).toHaveCount(2);
        for (let i = 0; i < 2; i++) {
            const style = await listes.nth(i).evaluate(element => {
                const s = getComputedStyle(element);
                return [s.listStyleType, s.paddingLeft, s.marginTop, s.marginBottom];
            });
            expect(style).toEqual(['none', '0px', '0px', '0px']);
        }
        const items = page.locator('#cas-valeurs li');
        for (let i = 0; i < await items.count(); i++) {
            expect(await items.nth(i).evaluate(element => {
                const s = getComputedStyle(element);
                return [s.marginTop, s.marginBottom];
            })).toEqual(['0px', '0px']);
        }
    });

    test('plusieurs valeurs : les valeurs se suivent ligne à ligne, comme des <br>', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await page.setViewportSize(desktop);
        const items = page.locator('#cas-valeurs ul').nth(1).locator('li');
        const hauts = [];
        for (let i = 0; i < 3; i++) {
            const b = (await items.nth(i).boundingBox())!;
            hauts.push([b.y, b.height]);
        }
        expect(hauts[1][0] - hauts[0][0]).toBe(24);
        expect(hauts[2][0] - hauts[1][0]).toBe(24);
    });

    test('plusieurs adresses : un paragraphe par groupe, séparés de 24 px', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const paragraphes = page.locator('#cas-adresses p');
        await expect(paragraphes).toHaveCount(2);
        const premier = (await paragraphes.nth(0).boundingBox())!;
        const second = (await paragraphes.nth(1).boundingBox())!;
        expect(second.y - (premier.y + premier.height)).toBe(24);
        expect(await paragraphes.nth(1).evaluate(element => getComputedStyle(element).marginBottom)).toBe('0px');
    });

    test('précision en <strong> : semibold', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        expect(await page.locator('#cas-adresses strong').first()
            .evaluate(element => getComputedStyle(element).fontWeight)).toBe('600');
    });

    test('contenu long, mobile : le texte passe à la ligne, sans débordement', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await page.setViewportSize(mobile);
        const contenus = page.locator('#cas-long .qc-contact-item-content');
        for (let i = 0; i < 2; i++) {
            const mesure = await contenus.nth(i).evaluate(element => [element.scrollWidth, element.clientWidth]);
            expect(mesure[0]).toBeLessThanOrEqual(mesure[1]);
            expect((await contenus.nth(i).boundingBox())!.height).toBeGreaterThan(24);
        }
    });

    for (const [cas, selector] of [['téléphone', 'a[href^="tel:"]'], ['site Web', 'a[href^="https:"]']]) {
        test(`focus sur le lien (${cas}) : contour rectangulaire`, {
            tag: ['@baseline', '@contact', '@keyboard']
        }, async ({page}) => {
            await page.setViewportSize(desktop);
            const lien = page.locator(`#cas-bloc ${selector}`);
            await lien.focus();
            expect(await lien.evaluate(element => element.getClientRects().length)).toBe(1);
            await expect(page).toHaveScreenshot(`contact-focus-${selector.includes('tel') ? 'telephone' : 'site'}.png`, {
                clip: await clipAround(page, `#cas-bloc ${selector}`)
            });
        });
    }

    test('contraste élevé : l’encadré reste visible', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await page.emulateMedia({forcedColors: 'active'});
        const style = await page.locator('#cas-bloc .qc-contact').evaluate(element => {
            const s = getComputedStyle(element);
            return [s.outlineStyle, s.outlineWidth];
        });
        expect(style).toEqual(['solid', '1px']);
    });

    // CLS : avec le bundle retardé, chaque bloc a déjà sa taille finale avant l'upgrade
    // (règles :not(:defined) de _contact.scss). Sur la page Svelte, le rendu n'existe
    // qu'après le montage : la liste est vide et le test ne mesure rien.
    for (const [largeur, taille] of [['bureau', desktop], ['mobile', mobile]] as const) {
        test(`aucun décalage à l’upgrade du web component (${largeur})`, {
            tag: ['@baseline', '@contact']
        }, async ({page}) => {
            await page.setViewportSize(taille);
            // Le bundle est d'abord servi vide (page sans upgrade), puis chargé à part.
            await page.route('**/qc-sdg.min.js', route => route.fulfill({body: '', contentType: 'text/javascript'}), {times: 1});
            await ouvrir(page, 'contactBaseline.test.html');
            // Boîte visible : le host avant l'upgrade, l'encadré du shadow DOM après (le
            // host, lui, prend toute la largeur une fois l'encadré rendu à l'intérieur).
            const boxes = () => page.evaluate(() => [...document.querySelectorAll('qc-contact, h2')].map(element => {
                const r = (element.shadowRoot?.querySelector('.qc-contact') ?? element).getBoundingClientRect();
                return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
            }));
            const before = await boxes();
            await page.evaluate(() => {
                const script = document.createElement('script');
                // Paramètre : une autre URL que la première requête, servie vide.
                script.src = '../dist/js/qc-sdg.min.js?upgrade';
                document.head.append(script);
            });
            await page.waitForFunction(() => customElements.get('qc-contact-item'));
            await page.waitForTimeout(300);
            expect(await boxes()).toEqual(before);
        });
    }
});

// Cas limites, changements après le montage et cas non pris en charge : fixture
// contactDynamique. Les deux suites (web component et Svelte) passent par les mêmes
// boutons.
test.describe('Coordonnées : cas limites et changements', () => {
    test.beforeEach(async ({page}) => {
        await ouvrir(page, 'contactDynamiqueBaseline.test.html');
    });

    async function niveau(page, selector: string) {
        return page.locator(`${selector} .qc-contact-title`).evaluate(element => element.tagName);
    }

    test('header="h3" : titre de niveau 3', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        expect(await niveau(page, '#cas-header-h3')).toBe('H3');
    });

    for (const cas of ['invalide', 'vide']) {
        test(`header ${cas} : titre de niveau 2`, {
            tag: ['@baseline', '@contact']
        }, async ({page}) => {
            expect(await niveau(page, `#cas-header-${cas}`)).toBe('H2');
        });
    }

    test('le niveau du titre ne change pas son apparence', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const style = selector => page.locator(`${selector} .qc-contact-title`).evaluate(element => {
            const s = getComputedStyle(element);
            return [s.fontSize, s.lineHeight, s.fontWeight, s.marginTop, s.marginBottom];
        });
        expect(await style('#cas-header-h3')).toEqual(await style('#cas-header-vide'));
    });

    test('sans titre : rien n’est affiché à sa place', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await expect(page.locator('#cas-sans-titre .qc-contact-title')).toHaveCount(0);
        await expect(page.locator('#cas-sans-titre').getByRole('heading')).toHaveCount(0);
    });

    test('titre en texte brut : le HTML s’affiche tel quel', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const titre = page.locator('#cas-titre-html .qc-contact-title');
        await expect(titre).toHaveText('Titre <em>brut</em>');
        await expect(titre.locator('em')).toHaveCount(0);
    });

    for (const cas of ['inconnu', 'absent', 'vide']) {
        test(`type ${cas} : pas d’icône ni de libellé`, {
            tag: ['@baseline', '@contact']
        }, async ({page}) => {
            const element = page.locator(`#type-${cas}`);
            await expect(element.locator('.qc-icon')).toHaveCount(0);
            await expect(element.getByRole('img')).toHaveCount(0);
        });
    }

    test('label remplace le libellé du type', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await expect(page.locator('#label .qc-icon')).toHaveAttribute('aria-label', 'Téléphone du bureau');
    });

    test('label sans type : pas d’icône ni de libellé', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await expect(page.locator('#label-sans-type').getByRole('img')).toHaveCount(0);
    });

    test('élément vide ou fait d’espaces : rien n’est affiché, pas même l’icône', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const elements = page.locator('#cas-element-vide .qc-contact-item');
        await expect(elements).toHaveCount(4);
        await expect(elements.nth(1)).toBeHidden();
        await expect(elements.nth(2)).toBeHidden();
        await expect(page.locator('#cas-element-vide').getByRole('listitem')).toHaveCount(2);
    });

    test('élément vide : aucun espace en plus entre ses voisins', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const elements = page.locator('#cas-element-vide .qc-contact-item');
        const premier = (await elements.nth(0).boundingBox())!;
        const dernier = (await elements.nth(3).boundingBox())!;
        expect(dernier.y - (premier.y + premier.height)).toBe(16);
    });

    test('bloc vide : seul le titre est affiché', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await expect(page.locator('#cas-bloc-vide .qc-contact-title')).toHaveText('Bloc vide');
        await expect(page.locator('#cas-bloc-vide').getByRole('listitem')).toHaveCount(0);
    });

    test('titre et niveau modifiés après le montage', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await page.locator('#changer-titre').click();
        await expect(page.locator('#dyn .qc-contact-title')).toHaveText('Titre modifié');
        expect(await niveau(page, '#dyn')).toBe('H3');
    });

    test('titre retiré après le montage : plus de titre', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await page.locator('#retirer-titre').click();
        await expect(page.locator('#dyn .qc-contact-title')).toHaveCount(0);
    });

    test('type modifié ou ajouté après le montage : l’icône et le libellé suivent', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const elements = page.locator('#dyn .qc-contact-item');
        await expect(elements.nth(1).locator('.qc-icon')).toHaveCount(0);
        await page.locator('#changer-type').click();
        await expect(elements.nth(0).locator('.qc-icon')).toHaveAttribute('aria-label', 'Télécopieur');
        await expect(elements.nth(0).locator('.qc-icon')).toHaveAttribute('data-img-type', 'fax');
        await expect(elements.nth(1).locator('.qc-icon')).toHaveAttribute('aria-label', 'Adresse');
    });

    test('label modifié après le montage : le libellé suit', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const icone = page.locator('#dyn .qc-contact-item').nth(2).locator('.qc-icon');
        await expect(icone).toHaveAttribute('aria-label', 'Courriel initial');
        await page.locator('#changer-aria').click();
        await expect(icone).toHaveAttribute('aria-label', 'Courriel modifié');
    });

    test('contenu vidé ou rempli après le montage : l’élément disparaît ou apparaît', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const elements = page.locator('#dyn .qc-contact-item');
        await expect(elements.nth(3)).toBeVisible();
        await expect(elements.nth(4)).toBeHidden();
        await page.locator('#changer-contenu').click();
        await expect(elements.nth(3)).toBeHidden();
        await expect(elements.nth(4)).toBeVisible();
        expect(await texte(elements.nth(4))).toBe('Du lundi au vendredi');
    });

    test('élément ajouté puis retiré après le montage', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        const elements = page.locator('#dyn .qc-contact-item');
        await expect(elements).toHaveCount(5);
        await page.locator('#ajouter-element').click();
        await expect(elements).toHaveCount(6);
        await expect(elements.nth(5).locator('.qc-icon')).toHaveAttribute('aria-label', 'Sites Web');
        await page.locator('#retirer-element').click();
        await expect(elements).toHaveCount(5);
        expect(await texte(elements.nth(0))).toBe('Sans type au montage');
    });

    test('libellé en anglais pour une page en anglais', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await page.locator('#ajouter-anglais').click();
        await expect(page.locator('#dyn-langue .qc-icon')).toHaveAttribute('aria-label', 'Phone numbers');
    });

    test('libellé en français sans langue de page', {
        tag: ['@baseline', '@contact']
    }, async ({page}) => {
        await page.locator('#ajouter-sans-langue').click();
        await expect(page.locator('#dyn-langue .qc-icon')).toHaveAttribute('aria-label', 'Numéros de téléphone');
    });

    test.describe('Cas non pris en charge : comportement réel', () => {
        test('autre contenu dans qc-contact : affiché dans la liste, sans rôle d’élément', {
            tag: ['@baseline', '@contact']
        }, async ({page}) => {
            await expect(page.locator('#cas-autre-contenu p')).toBeVisible();
            await expect(page.locator('#cas-autre-contenu').getByRole('listitem')).toHaveCount(1);
        });

        test('qc-contact-item hors de qc-contact : élément de liste sans liste', {
            tag: ['@baseline', '@contact']
        }, async ({page}) => {
            await expect(page.locator('#cas-hors-bloc').getByRole('listitem')).toHaveCount(1);
            await expect(page.locator('#cas-hors-bloc').getByRole('list')).toHaveCount(0);
        });

        test('liste numérotée dans qc-contact-item : affichée sans numéros', {
            tag: ['@baseline', '@contact']
        }, async ({page}) => {
            const style = await page.locator('#cas-liste-numerotee ol').evaluate(element => {
                const s = getComputedStyle(element);
                return [s.listStyleType, s.paddingLeft];
            });
            expect(style).toEqual(['none', '0px']);
        });

        test('qc-contact imbriqué : affiché comme un second bloc dans la liste', {
            tag: ['@baseline', '@contact']
        }, async ({page}) => {
            await expect(page.locator('#cas-imbrique').getByRole('heading')).toHaveCount(2);
            await expect(page.locator('#cas-imbrique .qc-contact')).toHaveCount(2);
        });
    });
});
