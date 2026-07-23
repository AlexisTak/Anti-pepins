import { BASE_URL } from './jsonld';

export function blogOgImageUrl(slug: string): string {
  const base = BASE_URL.replace(/\/$/, '');
  return `${base}/api/og/${slug}`;
}

export function blogListingOgImageUrl(params: {
  title: string;
  subtitle?: string;
}): string {
  const base = BASE_URL.replace(/\/$/, '');
  const searchParams = new URLSearchParams();
  searchParams.set('title', params.title);
  if (params.subtitle) searchParams.set('subtitle', params.subtitle);
  return `${base}/api/og?${searchParams.toString()}`;
}
