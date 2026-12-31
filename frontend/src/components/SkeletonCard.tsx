import React from 'react';

export const SkeletonCard: React.FC = () => (
  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
    <div className="aspect-[4/3] skeleton" />
    <div className="p-4 space-y-2.5">
      <div className="h-3 w-1/3 rounded skeleton" />
      <div className="h-4 w-full rounded skeleton" />
      <div className="h-4 w-2/3 rounded skeleton" />
      <div className="h-5 w-16 rounded skeleton" />
      <div className="h-6 w-1/2 rounded skeleton mt-2" />
      <div className="h-9 w-full rounded-xl skeleton mt-2" />
    </div>
  </div>
);

export const ProductGridSkeleton: React.FC<{ count?: number }> = ({ count = 8 }) => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
    {Array.from({ length: count }).map((_, i) => (
      <SkeletonCard key={i} />
    ))}
  </div>
);
