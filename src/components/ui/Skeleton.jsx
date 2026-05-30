import React from "react";

/**
 * Reusable skeleton loading components for shimmer loading states.
 * Usage: <Skeleton.Card />, <Skeleton.Table rows={5} />, <Skeleton.StatCards count={4} />
 */

function ShimmerLine({ className = "" }) {
  return (
    <div className={`bg-gray-200 rounded animate-pulse ${className}`} />
  );
}

/** Generic card skeleton */
function CardSkeleton({ className = "" }) {
  return (
    <div className={`bg-white rounded-2xl border border-gray-100 p-6 shadow-sm ${className}`}>
      <ShimmerLine className="h-4 w-1/3 mb-4" />
      <ShimmerLine className="h-3 w-full mb-3" />
      <ShimmerLine className="h-3 w-2/3 mb-3" />
      <ShimmerLine className="h-3 w-1/2" />
    </div>
  );
}

/** Stat card skeleton (dashboard) */
function StatCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <ShimmerLine className="w-12 h-12 rounded-xl" />
      </div>
      <ShimmerLine className="h-3 w-20 mb-2" />
      <ShimmerLine className="h-7 w-24" />
    </div>
  );
}

/** Multiple stat cards in a grid */
function StatCardsSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Table skeleton */
function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-100 flex gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <ShimmerLine key={i} className="h-3 flex-1" />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="p-4 border-b border-gray-50 flex gap-4">
          {Array.from({ length: cols }).map((_, colIndex) => (
            <ShimmerLine key={colIndex} className={`h-3 flex-1 ${colIndex === 0 ? "max-w-[80px]" : ""}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Form skeleton */
function FormSkeleton({ fields = 4 }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-5">
      <ShimmerLine className="h-6 w-1/3 mb-6" />
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i}>
          <ShimmerLine className="h-3 w-24 mb-2" />
          <ShimmerLine className="h-10 w-full rounded-lg" />
        </div>
      ))}
      <ShimmerLine className="h-11 w-full rounded-xl mt-4" />
    </div>
  );
}

/** Page-level loading skeleton */
function PageSkeleton() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <ShimmerLine className="h-8 w-8 rounded-lg" />
        <ShimmerLine className="h-7 w-48" />
      </div>
      <StatCardsSkeleton count={4} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <CardSkeleton />
        <div className="lg:col-span-2">
          <TableSkeleton rows={4} cols={4} />
        </div>
      </div>
    </div>
  );
}

/** Inline spinner used inside buttons or small areas */
function InlineSpinner({ className = "" }) {
  return (
    <svg className={`animate-spin h-5 w-5 ${className}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  );
}

const Skeleton = {
  Line: ShimmerLine,
  Card: CardSkeleton,
  StatCard: StatCardSkeleton,
  StatCards: StatCardsSkeleton,
  Table: TableSkeleton,
  Form: FormSkeleton,
  Page: PageSkeleton,
  Spinner: InlineSpinner,
};

export default Skeleton;
