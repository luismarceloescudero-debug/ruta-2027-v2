import { Suspense } from 'react';
import PlanearClient from './PlanearClient';

export default function PlanearPage() {
  return (
    <section className="space-y-6">
      <Suspense fallback={<div className="bg-card2 rounded-card h-64 animate-pulse" />}>
        <PlanearClient />
      </Suspense>
    </section>
  );
}
