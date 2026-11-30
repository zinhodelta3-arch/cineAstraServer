'use client';

import { FeedbackInlineAlert, FeedbackToast } from './feedback';

export function ListSkeleton({ label = 'Carregando registros…' }) {
  return <div className="min-h-36 space-y-3 px-5 py-6" role="status">
    <span className="text-sm text-muted-foreground">{label}</span>
    {[0,1,2].map(row=><div key={row} aria-hidden="true" className="h-8 rounded-md bg-muted motion-safe:animate-pulse" />)}
  </div>;
}

export function OperationFeedback({ pending, error, success, className = '' }) {
  if (pending) return <p role="status" className={`rounded-lg border border-border bg-card px-4 py-3 text-sm ${className}`}>Processando…</p>;
  if (error) return <FeedbackInlineAlert className={className} message={error} />;
  return <FeedbackToast message={success} />;
}
