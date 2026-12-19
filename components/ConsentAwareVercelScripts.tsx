'use client';

import React from 'react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Analytics } from '@vercel/analytics/next';

interface CookiePreferences {
  analytics: boolean;
  marketing: boolean;
}

type ConsentStatus = 'idle' | 'accepted' | 'refused' | 'custom';

const STORAGE_KEY = 'cookie-consent';

function readConsentCookie(): { status: ConsentStatus; preferences: CookiePreferences } | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.split('; ').find((c) => c.startsWith(`${STORAGE_KEY}=`));
  if (!match) return null;
  try {
    return JSON.parse(decodeURIComponent(match.slice(STORAGE_KEY.length + 1)));
  } catch {
    return null;
  }
}

function analyticsAccepted(): boolean {
  const stored = readConsentCookie();
  if (!stored) return false;
  return stored.status === 'accepted' || (stored.status === 'custom' && stored.preferences?.analytics === true);
}

/**
 * Ne charge Vercel Analytics et Speed Insights que si le consentement
 * analytique a été donné. Le premier rendu (serveur + hydratation) est vide
 * pour éviter toute fuite de tracking avant choix explicite.
 */
export default function ConsentAwareVercelScripts(): React.JSX.Element | null {
  const [enabled, setEnabled] = React.useState(false);

  React.useEffect(() => {
    // Décalé d'un micro-task pour s'aligner sur la lecture du CookieBanner
    // et ne pas bloquer l'hydratation.
    const update = () => setEnabled(analyticsAccepted());
    const timer = window.setTimeout(update, 0);
    window.addEventListener('anti-pepins:consent-change', update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('anti-pepins:consent-change', update);
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      <SpeedInsights />
      <Analytics />
    </>
  );
}
