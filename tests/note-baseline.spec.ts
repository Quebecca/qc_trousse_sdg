import { test, expect } from '@playwright/test';
import { expectStableScreenshot } from './stable-screenshot';
import path = require('path');

test.beforeEach(async ({ page }) => {
    const htmlFilePath = path.resolve(__dirname, '../public/noteBaseline.test.html');
    await page.goto(`file://${htmlFilePath}`);
});

test('Note baseline — rendu visuel complet', {
    tag: ['@note', '@baseline']
}, async ({ page }) => {
    await expect(page).toHaveScreenshot('note-baseline.png', { fullPage: true });
});

test('Note — variante avec terme : soulignement pointillé visible', {
    tag: ['@note', '@baseline']
}, async ({ page }) => {
    const termLink = page.locator('qc-note-ref[note-id="t1"] a');
    await expect(termLink).toHaveClass(/qc-note-has-term/);
    await expect(termLink).toBeVisible();
});

test('Note — variante sans terme : seul le numéro est affiché', {
    tag: ['@note', '@baseline']
}, async ({ page }) => {
    const ref = page.locator('qc-note-ref[note-id="t2"] a');
    await expect(ref).toBeVisible();
    // Pas de classe has-term
    await expect(ref).not.toHaveClass(/qc-note-has-term/);
});

test('Note — notes partagées : même définition, deux numéros distincts', {
    tag: ['@note', '@baseline']
}, async ({ page }) => {
    const backlinks = page.locator('qc-note-list[scope="test-partage"] .qc-note-backlink');
    await expect(backlinks).toHaveCount(2);
    // Les deux backlinks doivent avoir des numéros différents
    const n1 = await backlinks.nth(0).locator('.qc-note-backlink-number').textContent();
    const n2 = await backlinks.nth(1).locator('.qc-note-backlink-number').textContent();
    expect(n1).not.toEqual(n2);
});

test('Note — trait de séparation visible quand titre présent', {
    tag: ['@note', '@baseline']
}, async ({ page }) => {
    const title = page.locator('qc-note-list[scope="test-terme"] .qc-note-list-title');
    await expect(title).toBeVisible();
    await expect(title).toHaveText('Notes et références');
    // border-top présent
    const borderTop = await title.evaluate(el => getComputedStyle(el).borderTopStyle);
    expect(borderTop).toBe('solid');
});

test('Note — pas de titre ni trait pour les notes de données', {
    tag: ['@note', '@baseline']
}, async ({ page }) => {
    const titles = page.locator('qc-note-list[scope="test-data"] .qc-note-list-title');
    await expect(titles).toHaveCount(0);
});

test('Note — rôles ARIA corrects', {
    tag: ['@note', '@baseline', '@a11y']
}, async ({ page }) => {
    // doc-noteref sur l'appel (mode inline = lien d'ancrage)
    const noteRef = page.locator('qc-note-ref[note-id="t1"] a');
    await expect(noteRef).toHaveAttribute('role', 'doc-noteref');

    // Une seule définition dans ce scope → rendue en <p role="doc-footnote">
    // (et non en <ol><li>, pour éviter une liste à un seul élément).
    const footnote = page.locator('qc-note-list[scope="test-terme"] .qc-note-list-single');
    await expect(footnote).toHaveAttribute('role', 'doc-footnote');
});

test('Note — navigation clavier : clic Entrée sur appel mène au backlink', {
    tag: ['@note', '@baseline', '@a11y']
}, async ({ page }) => {
    const noteRef = page.locator('qc-note-ref[note-id="t1"] a');
    await noteRef.focus();
    await noteRef.press('Enter');
    // Le focus doit être sur le backlink de la définition
    const backlink = page.locator('qc-note-list[scope="test-terme"] .qc-note-backlink').first();
    await expect(backlink).toBeFocused();
});

test('Note — numéro masqué au lecteur d\'écran, étiquette portée par le lien', {
    tag: ['@note', '@baseline', '@a11y']
}, async ({ page }) => {
    // Le numéro visible est purement décoratif : masqué au lecteur d'écran
    // pour éviter une double annonce.
    const number = page.locator('qc-note-ref[note-id="t1"] .qc-note-number');
    await expect(number).toHaveAttribute('aria-hidden', 'true');

    // L'étiquette accessible est portée par le lien lui-même et contient le
    // terme (s'il existe) suivi de « note numéro N ».
    const link = page.locator('qc-note-ref[note-id="t1"] a');
    const label = await link.getAttribute('aria-label');
    expect(label).toMatch(/note num\u00e9ro \d+/i);
});

test('Note — terme en en-tête de tableau foncé : texte blanc lisible', {
    tag: ['@note', '@baseline']
}, async ({ page }) => {
    // Sur un en-tête de tableau standard (fond bleu foncé), le terme et son
    // soulignement doivent passer en blanc pour rester lisibles.
    const term = page.locator('qc-note-ref[note-id="h1"] .qc-note-term');
    await expect(term).toBeVisible();
    const color = await term.evaluate(el => getComputedStyle(el).color);
    expect(color).toBe('rgb(255, 255, 255)');
});

test('Note — liste de plusieurs notes : vraie liste avec des éléments de liste', {
    tag: ['@note', '@baseline', '@a11y']
}, async ({ page }) => {
    // Les <li> gardent leur rôle natif listitem : un role sur le <li> le
    // remplacerait et rendrait la liste invalide (axe : aria-required-children).
    const list = page.locator('qc-note-list[scope="test-data"]').getByRole('list');
    await expect(list).toHaveCount(1);
    await expect(list.getByRole('listitem')).toHaveCount(2);
    // Sans titre visible, la liste a un nom par défaut
    await expect(list).toHaveAttribute('aria-label', 'Notes et références');
});

test('Note — liste avec titre : nommée par son titre', {
    tag: ['@note', '@baseline', '@a11y']
}, async ({ page }) => {
    const host = page.locator('qc-note-list[scope="test-terme"]');
    // L'attribut title est retiré du custom element (pas d'infobulle native)
    await expect(host).not.toHaveAttribute('title');
    // Titre toujours en h2
    await expect(host.getByRole('heading', { level: 2, name: 'Notes et références' })).toHaveCount(1);
});

test('Note — appel avec terme : le nom commence par le texte visible (WCAG 2.5.3)', {
    tag: ['@note', '@baseline', '@a11y']
}, async ({ page }) => {
    const link = page.locator('qc-note-ref[note-id="t1"] a');
    await expect(link).toHaveAttribute('aria-label', 'fiducie 1, note num\u00e9ro 1');
});

// Ajoute à la page, après le premier rendu, une liste de notes portant des
// textes personnalisés : ils doivent s'appliquer à toutes les notes de la page.
async function addListWithTexts(page, attributes) {
    await page.evaluate((attrs) => {
        const list = document.createElement('qc-note-list');
        list.setAttribute('scope', 'test-textes');
        for (const [name, value] of Object.entries(attrs)) list.setAttribute(name, value);
        document.body.appendChild(list);
    }, attributes);
}

test('Note — textes personnalisés : appliqués à tous les scopes, même définis plus tard', {
    tag: ['@note', '@baseline', '@a11y']
}, async ({ page }) => {
    await addListWithTexts(page, {
        'return-label': 'Volver a la llamada de nota n\u00famero',
        'list-label': 'Notas y referencias',
        'note-label': 'Nota n\u00famero',
        'note-with-term-label': '{term} {number}, nota n\u00famero {number}',
    });
    // Appels de deux scopes différents
    await expect(page.locator('qc-note-ref[note-id="t2"] a')).toHaveAttribute('aria-label', 'Nota n\u00famero 1');
    await expect(page.locator('qc-note-ref[note-id="t1"] a')).toHaveAttribute('aria-label', 'fiducie 1, nota n\u00famero 1');
    // Lien de retour et nom de liste d'un autre scope
    const dataList = page.locator('qc-note-list[scope="test-data"]');
    await expect(dataList.locator('.qc-note-backlink').first()).toHaveAttribute('aria-label', 'Volver a la llamada de nota n\u00famero 1');
    await expect(dataList.getByRole('list')).toHaveAttribute('aria-label', 'Notas y referencias');
});

test('Note — textes personnalisés : la première valeur définie gagne', {
    tag: ['@note', '@baseline']
}, async ({ page }) => {
    const warnings: string[] = [];
    page.on('console', msg => { if (msg.type() === 'warning') warnings.push(msg.text()); });
    await addListWithTexts(page, { 'note-label': 'Premier' });
    await addListWithTexts(page, { 'note-label': 'Second' });
    await expect(page.locator('qc-note-ref[note-id="t2"] a')).toHaveAttribute('aria-label', 'Premier 1');
    await expect.poll(() => warnings.some(w => w.includes('note-label') || w.includes('noteLabel'))).toBe(true);
});

test('Note — sheet-close-label : transmis au bouton de fermeture de la feuille', {
    tag: ['@note', '@baseline', '@a11y']
}, async ({ page }) => {
    await addListWithTexts(page, { 'sheet-close-label': 'Cerrar la hoja', 'opens-sheet-label': 'abre un panel' });
    // Note du scope en display="sheet" : bouton, même en bureau
    const call = page.locator('qc-note-ref[note-id="f1"] button');
    await expect(call).toHaveAttribute('aria-label', /\(abre un panel\)$/);
    await call.click();
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Cerrar la hoja' })).toBeVisible();
});

test('Note — mode feuille en bureau (display="sheet") : feuille ouverte', {
    tag: ['@note', '@baseline', '@a11y']
}, async ({ page }) => {
    const call = page.locator('qc-note-ref[note-id="f1"] button');
    await expect(call).toHaveAttribute('aria-haspopup', 'dialog');
    await call.click();
    // Feuille nommée par la note, avec sa définition
    const dialog = page.getByRole('dialog', { name: /^obligation fiduciaire \d+, note num\u00e9ro \d+$/ });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Devoir d'agir dans l'intérêt d'une autre personne.");
    await expectStableScreenshot(page, 'note-feuille.png');
    // Fermeture : le focus revient sur l'appel
    await dialog.getByRole('button', { name: 'Fermer la feuille' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(call).toBeFocused();
});

test('Note — même note-id dans deux scopes : id uniques et liens dans leur scope', {
    tag: ['@note', '@baseline', '@a11y']
}, async ({ page }) => {
    // Deux scopes numérotés à partir de 1, avec le même note-id
    await page.evaluate(() => {
        for (const scope of ['collision-texte', 'collision-tableau']) {
            const zone = document.createElement('div');
            zone.id = `zone-${scope}`;
            zone.innerHTML = `<p>Texte<qc-note-ref note-id="n1" scope="${scope}" definition="Définition ${scope}."></qc-note-ref></p>`
                + `<qc-note-list scope="${scope}"></qc-note-list>`;
            document.body.appendChild(zone);
        }
    });
    const tableau = page.locator('#zone-collision-tableau');
    await expect(tableau.locator('.qc-note-backlink')).toHaveCount(1);

    // Aucun id dupliqué dans la page
    const duplicates = await page.evaluate(() => {
        const count = {};
        document.querySelectorAll('[id]').forEach(el => { count[el.id] = (count[el.id] || 0) + 1; });
        return Object.keys(count).filter(id => count[id] > 1);
    });
    expect(duplicates).toEqual([]);

    // Dans chaque scope, l'appel et le lien de retour mènent à un élément du même scope
    for (const scope of ['collision-texte', 'collision-tableau']) {
        const zone = page.locator(`#zone-${scope}`);
        for (const link of [zone.locator('qc-note-ref a'), zone.locator('.qc-note-backlink')]) {
            const target = (await link.getAttribute('href'))!.slice(1);
            await expect(zone.locator(`[id="${target}"]`)).toHaveCount(1);
        }
    }

    // Clic réel sur l'appel du 2e scope : le focus arrive sur sa propre définition
    await tableau.locator('qc-note-ref a').click();
    await expect(tableau.locator('.qc-note-backlink')).toBeFocused();
});

test('Note — page en fr-CA : textes par défaut en français', {
    tag: ['@note', '@baseline', '@a11y']
}, async ({ page }) => {
    // Nouvel appel rendu après le passage de la page en fr-CA
    await page.evaluate(() => {
        document.documentElement.lang = 'fr-CA';
        const p = document.createElement('p');
        p.innerHTML = 'Texte<qc-note-ref note-id="ca1" scope="test-fr-ca" definition="D\u00e9finition."></qc-note-ref>';
        document.body.appendChild(p);
    });
    await expect(page.locator('qc-note-ref[note-id="ca1"] a')).toHaveAttribute('aria-label', 'Note num\u00e9ro 1');
});

// Projets mobiles (Pixel 5, iPhone 12) : la largeur vient du projet, pas d'un
// viewport forcé. Sous le point de rupture mobile, chaque appel ouvre une feuille.
test('Note — mode feuille (mobile) : bouton, et feuille nommée par la note', {
    tag: ['@note', '@baseline', '@mobile', '@a11y']
}, async ({ page }) => {
    const call = page.locator('qc-note-ref[note-id="t2"] button');
    await expect(call).toHaveAttribute('aria-haspopup', 'dialog');
    // Un unique clic réel (tactile) sur l'appel
    await call.click();
    // La feuille porte le nom de la note, et non le générique « Feuille »
    const dialog = page.getByRole('dialog', { name: 'Note num\u00e9ro 1' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Certaines exceptions peuvent s\'appliquer.');
    await expectStableScreenshot(page, 'note-feuille-mobile.png');
    // Fermeture : le focus revient sur l'appel (y compris sur Safari iOS)
    await dialog.getByRole('button', { name: 'Fermer la feuille' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(call).toBeFocused();
});

// États (survol, appuyé, focus) : styles calculés comparés aux jetons de la
// trousse résolus dans la page, sans capture (les snapshots sont pris au repos).

/** Couleur calculée d'un jeton de la trousse, ex. jeton(page, 'blue-light'). */
async function jeton(page, nom: string): Promise<string> {
    return page.evaluate((nom) => {
        const sonde = document.createElement('span');
        sonde.style.color = `var(--qc-color-${nom})`;
        document.body.appendChild(sonde);
        const couleur = getComputedStyle(sonde).color;
        sonde.remove();
        return couleur;
    }, nom);
}

/** Styles utiles d'un appel de note (terme, pointillé, carré du numéro). */
async function lireAppel(appel) {
    return appel.evaluate((element) => {
        const carre = getComputedStyle(element.querySelector('.qc-note-number'));
        const terme = element.querySelector('.qc-note-term');
        return {
            // Lien : le pointillé est le fond de l'appel ('none' quand il est retiré)
            pointille: getComputedStyle(element).backgroundImage,
            terme: terme ? getComputedStyle(terme).color : null,
            bordureCarre: carre.outlineStyle === 'none' ? 'none' : `${carre.outlineStyle} ${carre.outlineWidth} ${carre.outlineColor}`,
            contour: `${getComputedStyle(element).outlineStyle} ${getComputedStyle(element).outlineWidth}`,
        };
    });
}

/** Appui souris maintenu au centre de l'élément ; relâché par le test. */
async function appuyer(page, locator) {
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
}

test('Note — appel avec terme : états survol, appuyé et focus', {
    tag: ['@note', '@baseline', '@a11y']
}, async ({ page }) => {
    const appel = page.locator('qc-note-ref[note-id="t1"] a');
    const bordureSurvol = `solid 1px ${await jeton(page, 'blue-light')}`;

    // Repos : pointillé, pas de bordure sur le carré
    let etat = await lireAppel(appel);
    expect(etat.pointille).not.toBe('none');
    expect(etat.bordureCarre).toBe('none');
    const couleurTermeRepos = etat.terme;

    // Survol : pointillé retiré, bordure de 1 px sur le carré, terme inchangé
    await appel.hover();
    etat = await lireAppel(appel);
    expect(etat.pointille).toBe('none');
    expect(etat.bordureCarre).toBe(bordureSurvol);
    expect(etat.terme).toBe(couleurTermeRepos);

    // Appuyé : pointillé retiré, terme en Liens/Pressed, carré comme au repos
    await appuyer(page, appel);
    etat = await lireAppel(appel);
    expect(etat.pointille).toBe('none');
    expect(etat.terme).toBe(await jeton(page, 'link-active'));
    expect(etat.bordureCarre).toBe('none');
    await page.mouse.up();

    // Focus clavier : anneau de 2 px, pointillé gardé
    await page.mouse.move(0, 0);
    await page.keyboard.press('Shift');
    await appel.focus();
    etat = await lireAppel(appel);
    expect(etat.contour).toBe('solid 2px');
    expect(etat.pointille).not.toBe('none');
});

test('Note — appel sans terme : la bordure du survol reste quand on appuie', {
    tag: ['@note', '@baseline']
}, async ({ page }) => {
    const appel = page.locator('qc-note-ref[note-id="t2"] a');
    const bordureSurvol = `solid 1px ${await jeton(page, 'blue-light')}`;

    expect((await lireAppel(appel)).bordureCarre).toBe('none');

    await appel.hover();
    expect((await lireAppel(appel)).bordureCarre).toBe(bordureSurvol);

    await appuyer(page, appel);
    expect((await lireAppel(appel)).bordureCarre).toBe(bordureSurvol);
    await page.mouse.up();
});

test('Note — lien de retour : états repos, survol et appuyé', {
    tag: ['@note', '@baseline']
}, async ({ page }) => {
    const lien = page.locator('qc-note-list[scope="test-terme"] .qc-note-backlink').first();
    const lire = () => lien.evaluate((element) => ({
        numero: getComputedStyle(element.querySelector('.qc-note-backlink-number')).color,
        fleche: getComputedStyle(element.querySelector('.qc-icon')).color,
        souligne: getComputedStyle(element).textDecorationLine,
    }));

    // Repos : Liens/Défaut, numéro et flèche
    let etat = await lire();
    const couleurLien = await jeton(page, 'link-text');
    expect(etat.numero).toBe(couleurLien);
    expect(etat.fleche).toBe(couleurLien);
    expect(etat.souligne).toBe('none');

    // Survol, sur le numéro comme sur la flèche : numéro souligné
    await lien.locator('.qc-note-backlink-number').hover();
    expect((await lire()).souligne).toBe('underline');
    await lien.locator('.qc-note-backlink-icon').hover();
    expect((await lire()).souligne).toBe('underline');

    // Appuyé : numéro et flèche en Liens/Pressed
    await appuyer(page, lien);
    etat = await lire();
    const couleurAppuye = await jeton(page, 'link-active');
    expect(etat.numero).toBe(couleurAppuye);
    expect(etat.fleche).toBe(couleurAppuye);
    await page.mouse.up();
});

test('Note — terme sur deux lignes : il passe à la ligne comme le texte, souligné sous chaque ligne', {
    tag: ['@note', '@baseline']
}, async ({ page }) => {
    // Colonne étroite : le terme ne tient pas sur une ligne (cas d'une cellule
    // de tableau). Ajouté dans la page : la fixture et ses snapshots ne changent pas.
    await page.evaluate(() => {
        const p = document.createElement('p');
        p.id = 'terme-deux-lignes';
        p.style.width = '160px';
        p.innerHTML = 'Un <qc-note-ref note-id="w1" scope="test-deux-lignes" term="terme assez long sur deux lignes"'
            + ' definition="D\u00e9finition."></qc-note-ref> suite.';
        document.body.appendChild(p);
    });
    const appel = page.locator('#terme-deux-lignes .qc-note-call');
    await expect(appel).toBeVisible();

    const mesure = await appel.evaluate((element) => {
        const lignes = [...element.getClientRects()];
        const premiere = lignes[0];
        const derniere = lignes[lignes.length - 1];
        const zone = element.querySelector('.qc-note-number-wrapper').getBoundingClientRect();
        const texte = element.closest('p').getBoundingClientRect();
        return {
            lignes: lignes.length,
            // Le terme commence sur la ligne de « Un », et non sous lui (bloc)
            debutSurLaLigneDuTexte: Math.abs(premiere.top - texte.top) < 4,
            // La zone du numéro reste dans la dernière ligne du lien : pas de
            // marche dans le contour de focus
            zoneDansLeLien: zone.top >= derniere.top && zone.bottom <= derniere.bottom,
            // Le pointillé est le fond du lien, dessiné sous chaque ligne
            pointille: getComputedStyle(element).backgroundImage,
        };
    });
    expect(mesure.lignes).toBeGreaterThanOrEqual(2);
    expect(mesure.debutSurLaLigneDuTexte).toBe(true);
    expect(mesure.zoneDansLeLien).toBe(true);
    expect(mesure.pointille).not.toBe('none');
});
