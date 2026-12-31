import React from "react";

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-lg bg-slate-200" />
          <div className="h-4 w-72 rounded-md bg-slate-200/70" />
        </div>
        <div className="h-10 w-28 rounded-xl bg-slate-200" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-slate-200" />
              <div className="w-7 h-7 rounded-full bg-slate-100" />
            </div>
            <div className="h-3 w-24 rounded bg-slate-200/80" />
            <div className="h-7 w-16 rounded bg-slate-200" />
            <div className="h-4 w-28 rounded-full bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="h-5 w-40 rounded bg-slate-200 mb-4" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-16 rounded-xl bg-slate-100 border border-slate-100"
            />
          ))}
        </div>
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="h-5 w-36 rounded bg-slate-200 mb-4" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 rounded-lg bg-slate-100" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({
  rows = 6,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden animate-pulse">
      <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3.5 rounded bg-slate-200" />
        ))}
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="px-4 py-3.5 grid gap-4 items-center"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((_, c) => (
              <div
                key={c}
                className={`h-4 rounded bg-slate-100 ${c === 0 ? "w-3/4" : "w-full"}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-6 w-48 rounded-lg bg-slate-200" />
          <div className="h-3.5 w-64 rounded bg-slate-200/70" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-20 rounded-lg bg-slate-200" />
          <div className="h-9 w-32 rounded-lg bg-slate-200" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col lg:flex-row gap-6">
        <div className="flex items-center gap-4 flex-1">
          <div className="w-20 h-20 rounded-xl bg-slate-200 flex-shrink-0" />
          <div className="space-y-2.5 flex-1 max-w-sm">
            <div className="h-5 w-44 rounded bg-slate-200" />
            <div className="h-3.5 w-36 rounded bg-slate-100" />
            <div className="h-3.5 w-56 rounded bg-slate-100" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:w-96">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 rounded-lg bg-slate-100" />
          ))}
        </div>
      </div>

      <TableSkeleton rows={5} cols={4} />
    </div>
  );
}

export function FormCardSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 max-w-xl space-y-4 animate-pulse">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-1.5">
          <div className="h-3 w-28 rounded bg-slate-200" />
          <div className="h-10 w-full rounded-lg bg-slate-100" />
        </div>
      ))}
      <div className="h-10 w-32 rounded-lg bg-slate-200 pt-2" />
    </div>
  );
}
