// scripts/indexnow-submit.mjs
// Soumet toutes les URLs du sitemap de production à IndexNow (Bing, Yandex, Seznam…).
// Usage : npm run indexnow
// La clé est publique par conception (elle est servie à la racine du site) :
// IndexNow vérifie la propriété du domaine en comparant la clé soumise au
// contenu de https://<host>/<key>.txt.

const HOST = 'anti-pepins.biscuits-ia.com';
const KEY = '242649b4093a0564c062cf25172424f8';
const SITEMAP_URL = `https://${HOST}/sitemap.xml`;

async function main() {
  const res = await fetch(SITEMAP_URL);
  if (!res.ok) {
    throw new Error(`sitemap fetch failed: ${res.status} ${SITEMAP_URL}`);
  }
  const xml = await res.text();
  const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (urlList.length === 0) {
    throw new Error('no <loc> entries found in sitemap');
  }

  const submit = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: `https://${HOST}/${KEY}.txt`,
      urlList,
    }),
  });

  // 200 = OK, 202 = accepté (clé pas encore vérifiée) — les deux sont des succès.
  if (submit.status !== 200 && submit.status !== 202) {
    const body = await submit.text();
    throw new Error(`IndexNow submission failed: ${submit.status} ${body}`);
  }
  console.log(`IndexNow: ${urlList.length} URLs soumises (HTTP ${submit.status})`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
