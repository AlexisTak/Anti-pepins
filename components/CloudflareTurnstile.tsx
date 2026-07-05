'use client';

import React, { type CSSProperties, useCallback } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';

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
    setIsClient(true);
  }, []);

  React.useEffect(() => {
    if (isClient && typeof window !== 'undefined' && window.location.hostname === 'localhost') {
      onSuccess('localhost-development-token');
    }
  }, [isClient, onSuccess]);

  if (!siteKey) {
    return (
      <div className={className} style={style}>
        <p className="text-sm text-red-600">
          La clé Cloudflare Turnstile n'est pas configurée. Vérifiez la variable
          d'environnement `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
        </p>
      </div>
    );
  }

  if (isClient && typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    return (
      <div className={className} style={style}>
        <p className="text-sm text-blue-600 bg-blue-50 p-2 rounded">
          🔓 CAPTCHA désactivé en localhost pour faciliter le développement.
        </p>
      </div>
    );
  }

  const handleError = useCallback(
    (error: string) => {
      onError?.(error);
    },
    [onError],
  );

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
