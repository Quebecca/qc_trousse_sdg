import { test, expect, Page } from '@playwright/test';
import path = require('path');
import fs = require('fs');

/*
 * Chemin des images et des feuilles de style de la trousse, construit à partir de
 * l'attribut sdg-assets-base-path du script (ou, sans lui, du chemin du script).
 * La base peut être une URL absolue (assets servis par un CDN) : seules les doubles
 * barres du chemin sont à éviter, jamais celles du protocole.
 *
 * La page est servie sous une origine fictive (https://site.test) pour que les
 * chemins absolus (/…) se résolvent comme sur un vrai site.
 */
const SCRIPT = fs.readFileSync(path.resolve(__dirname, '../dist/js/qc-sdg.min.js'));

async function logoDeLEnTete(page: Page, attribut: string | null): Promise<string> {
    const base = attribut === null ? '' : ` sdg-assets-base-path="${attribut}"`;
    await page.route('**/*', route => {
        const url = route.request().url();
        if (url === 'https://site.test/page.html') {
            return route.fulfill({
                contentType: 'text/html; charset=utf-8',
                body: `<!doctype html><html lang="fr"><head>
                    <script src="/dist/js/qc-sdg.min.js"${base}></script>
                    </head><body><qc-piv-header></qc-piv-header></body></html>`,
            });
        }
        if (url.endsWith('/dist/js/qc-sdg.min.js')) {
            return route.fulfill({ contentType: 'text/javascript', body: SCRIPT });
        }
        return route.fulfill({ status: 200, body: '' });
    });
    await page.goto('https://site.test/page.html');
    const logo = page.locator('qc-piv-header img').first();
    await expect(logo).toBeAttached();

    return logo.evaluate((img: HTMLImageElement) => img.src);
}

const CAS: [string, string | null, string][] = [
    ['une URL absolue (CDN)',
        'https://cdn.test/pgu-local/pgu-dev/assets/trousse-sdg/dist',
        'https://cdn.test/pgu-local/pgu-dev/assets/trousse-sdg/dist/img/QUEBEC_blanc.svg'],
    ['une URL absolue terminée par une barre',
        'https://cdn.test/assets/trousse-sdg/dist/',
        'https://cdn.test/assets/trousse-sdg/dist/img/QUEBEC_blanc.svg'],
    ['un chemin absolu',
        '/assets/trousse-sdg/dist',
        'https://site.test/assets/trousse-sdg/dist/img/QUEBEC_blanc.svg'],
    ['la racine du site',
        '/',
        'https://site.test/img/QUEBEC_blanc.svg'],
    ['aucun attribut (chemin du script)',
        null,
        'https://site.test/dist/img/QUEBEC_blanc.svg'],
];

for (const [nom, attribut, attendu] of CAS) {
    test(`Chemin des images de la trousse avec ${nom}`, {
        tag: ['@utils']
    }, async ({ page }) => {
        expect(await logoDeLEnTete(page, attribut)).toBe(attendu);
    });
}
