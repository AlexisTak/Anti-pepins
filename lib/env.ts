export function getRequiredEnv(key: string): string {
  const value = process.env[key]?.trim();
  if (!value) {
    throw new Error(`[Config] Variable d'environnement manquante : ${key}`);
  }

  return value;
}

export function hasRequiredEnv(...keys: string[]): boolean {
  return keys.every((key) => Boolean(process.env[key]?.trim()));
}