'use client';

import React, { type CSSProperties, useCallback } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';
import { ShieldOff } from 'lucide-react';

interface CloudflareTurnstileProps {
  readonly onSuccess: (token: string) => void;
  readonly onExpire?: () => void;
  readonly onError?: (error: string) => void;
  readonly className?: string;
  readonly style?: CSSProperties;
}

export function CloudflareTurnstile({
  onSuccess,
  onExpire,
  onError,
  className,
  style,
}: CloudflareTurnstileProps): React.ReactElement {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    // Force un second rendu client-only ; c'est le seul moment o? on
    // peut lire `window` sans briser l'hydratation.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsClient(true);
  }, []);

  React.useEffect(() => {
    if (isClient && typeof window !== 'undefined' && window.location.hostname === 'localhost') {
      onSuccess('localhost-development-token');
    }
  }, [isClient, onSuccess]);

  // Déclaré avant les retours anticipés ci-dessous : un hook placé après eux
  // n'est pas appelé sur les rendus qui empruntent ces branches, et React
  // rejette le composant ("Rendered fewer hooks than expected").
  const handleError = useCallback(
    (error: string) => {
      onError?.(error);
    },
    [onError],
  );

  if (!siteKey) {
    return (
      <div className={className} style={style}>
        <p className="text-sm text-red-600">
          La clé Cloudflare Turnstile n&apos;est pas configurée. Vérifiez la variable
          d&apos;environnement `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
        </p>
      </div>
    );
  }

  if (isClient && typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    return (
      <div className={className} style={style}>
        <p className="flex items-center gap-2 rounded-lg bg-brand-50 p-2 text-sm text-brand-700">
          <ShieldOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          CAPTCHA désactivé en localhost pour faciliter le développement.
        </p>
      </div>
    );
  }

  return (
    <div className={className} style={style}>
      <Turnstile
        siteKey={siteKey}
        onSuccess={onSuccess}
        onExpire={onExpire}
        onError={handleError}
        options={{ theme: 'auto', size: 'normal' }}
        scriptOptions={{ async: true, defer: true }}
      />
    </div>
  );
}
