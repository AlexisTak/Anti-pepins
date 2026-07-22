import React from 'react';

export type ScamExampleProps = {
  title?: string;
  sender?: string;
  channel?: string;
  hook?: string;
  request?: string;
  children?: React.ReactNode;
};

export function ScamExample({
  title,
  sender,
  channel,
  hook,
  request,
  children,
}: ScamExampleProps) {
  return (
    <section
      className="my-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-900"
      aria-label="Exemple d'arnaque"
    >
      <h3 className="mb-3 font-semibold">{title ?? "Exemple d'arnaque"}</h3>
      <dl className="space-y-2 text-sm">
        {sender && (
          <div className="grid grid-cols-[auto_1fr] gap-x-2">
            <dt className="font-medium">Expéditeur :</dt>
            <dd>{sender}</dd>
          </div>
        )}
        {channel && (
          <div className="grid grid-cols-[auto_1fr] gap-x-2">
            <dt className="font-medium">Canal :</dt>
            <dd>{channel}</dd>
          </div>
        )}
        {hook && (
          <div className="grid grid-cols-[auto_1fr] gap-x-2">
            <dt className="font-medium">Amorce :</dt>
            <dd>{hook}</dd>
          </div>
        )}
        {request && (
          <div className="grid grid-cols-[auto_1fr] gap-x-2">
            <dt className="font-medium">Demande :</dt>
            <dd>{request}</dd>
          </div>
        )}
      </dl>
      {children && <div className="mt-3 text-sm leading-relaxed">{children}</div>}
    </section>
  );
}
