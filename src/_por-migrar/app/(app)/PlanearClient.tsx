'use client';

import { Suspense } from 'react';
import { PlanForm } from '@/components/plan/PlanForm';

export default function PlanearClient() {
  return (
    <Suspense fallback={<div className="bg-card2 rounded-card h-64 animate-pulse" />}>
      <PlanForm />
    </Suspense>
  );
}
