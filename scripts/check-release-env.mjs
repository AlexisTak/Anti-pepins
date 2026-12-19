import { pathToFileURL } from 'node:url';

const positiveInteger = (v, max) => /^[1-9]\d*$/.test(v ?? '') && Number(v) <= max;

export function productionConfigErrors(env, profile) {
  const issues = [];
  if (!['rules', 'ollama'].includes(profile)) return ['Choisir explicitement rules ou ollama.'];
  try {
    const site = new URL(env.NEXT_PUBLIC_SITE_URL);
    if (site.protocol !== 'https:' || site.username || site.password || site.pathname !== '/' ||
        site.search || site.hash || site.port || !site.hostname.includes('.') ||
        /(?:\.localhost|\.example|\.test|\.invalid)$/.test(site.hostname) ||
        /^[\d.]+$/.test(site.hostname)) throw new Error();
  } catch {
    issues.push('NEXT_PUBLIC_SITE_URL : origine HTTPS publique requise.');
  }
  if (env.SDK_GATEWAY_LIMITS_CONFIRMED === 'true') issues.push('SDK_GATEWAY_LIMITS_CONFIRMED : laisser inactif pour le lancement public.');
  if (Object.keys(env).some(name => /^NEXT_PUBLIC_OLLAMA_API_KEY$/.test(name) && env[name]?.trim())) {
    issues.push('Une variable publique contient un secret : ne pas déployer ; retirer et faire tourner la clé.');
  }
  if (profile === 'rules') {
    if (env.AI_PROVIDER?.trim()) issues.push('AI_PROVIDER : laisser vide pour le profil rules.');
    if (env.OLLAMA_VISION_ENABLED === 'true') issues.push('OLLAMA_VISION_ENABLED : laisser désactivé pour le profil rules.');
  }
  if (profile === 'ollama') {
    if (env.AI_PROVIDER !== 'ollama') issues.push('AI_PROVIDER : utiliser ollama.');
    if (!env.OLLAMA_API_KEY?.trim()) issues.push('OLLAMA_API_KEY : clé serveur manquante.');
    if (env.AI_PROVIDER_LIMITS_CONFIRMED !== 'true') issues.push('AI_PROVIDER_LIMITS_CONFIRMED : vérifier un vrai plafond global avant activation.');
    if (env.AI_PUBLIC_RATE_LIMIT_CONFIRMED !== 'true') issues.push('AI_PUBLIC_RATE_LIMIT_CONFIRMED : vérifier le quota par client à la passerelle.');
    if (!positiveInteger(env.AI_DAILY_CALL_LIMIT, 100000)) issues.push('AI_DAILY_CALL_LIMIT : entier positif dans la limite applicative.');
    if (!positiveInteger(env.AI_MAX_CONCURRENT_CALLS, 100)) issues.push('AI_MAX_CONCURRENT_CALLS : entier positif dans la limite applicative.');
  }
  return issues;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const issues = productionConfigErrors(process.env, process.argv[2]);
  if (issues.length) {
    for (const issue of issues) console.error(issue);
    process.exitCode = 1;
  } else console.log('Configuration cohérente. DNS, clés actives et plafonds réels restent à vérifier en recette.');
}

