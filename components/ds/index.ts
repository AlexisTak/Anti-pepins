// components/ds/index.ts
// Point d'entrée unique du design system V2.
// Tous les composants UI V2 sont exportés depuis ce barrel.

export { Button, LinkButton, Input, TextArea, Select, Checkbox, Badge, Alert, Card, CardHeader, CardBody, CardFooter, FieldShell, RISK_CONFIG, scoreToRisk, ProvenanceBadge } from './primitives';
export { RiskGauge } from './RiskGauge';
export { VerdictBanner } from './VerdictBanner';
export { SignalTimeline } from './SignalTimeline';
export type { Signal } from './SignalTimeline';
export { ActionPlan, PHONE_33700, PHONE_17, PHONE_3919 } from './ActionPlan';
export type { ActionStep } from './ActionPlan';
export { AnalysisResultCard } from './AnalysisResultCard';
export type { AnalysisResultCardProps, AnalysisResultLike } from './AnalysisResultCard';
