import React from 'react';

export const BlogCardSkeleton = () => {
  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden animate-pulse flex flex-col">
      <div className="aspect-[16/10] w-full bg-stone-100" />
      <div className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-3 bg-stone-100 rounded-full w-20" />
          <div className="h-3 bg-stone-100 rounded-full w-16" />
        </div>
        <div className="space-y-2">
          <div className="h-4 bg-stone-100 rounded w-full" />
          <div className="h-4 bg-stone-100 rounded w-3/4" />
        </div>
        <div className="space-y-1.5">
          <div className="h-3 bg-stone-100 rounded w-full" />
          <div className="h-3 bg-stone-100 rounded w-2/3" />
        </div>
        <div className="pt-3 border-t border-stone-100">
          <div className="h-4 bg-stone-100 rounded w-24" />
        </div>
      </div>
    </div>
  );
};

const SidebarCardSkeleton = ({ rows = 4 }) => (
  <div className="bg-white rounded-2xl border border-stone-200/80 p-5 animate-pulse space-y-3">
    <div className="h-5 bg-stone-100 rounded w-32 mb-4" />
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-9 bg-stone-100 rounded-xl w-full" />
    ))}
  </div>
);

export default function BlogSkeleton() {
  return (
    <div className="min-h-screen bg-stone-50">
      <div className="bg-gradient-to-br from-[#FCEFEA] via-white to-orange-50/40 border-b border-stone-200/80 py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 animate-pulse">
          <div className="h-5 bg-white/80 rounded-full w-28" />
          <div className="h-9 bg-stone-200/70 rounded-xl w-72 max-w-full" />
          <div className="h-4 bg-stone-200/60 rounded w-96 max-w-full" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          <div className="lg:col-span-4 xl:col-span-3 space-y-5 order-2 lg:order-1">
            <SidebarCardSkeleton rows={4} />
            <SidebarCardSkeleton rows={3} />
          </div>
          <div className="lg:col-span-8 xl:col-span-9 grid grid-cols-1 md:grid-cols-2 gap-5 order-1 lg:order-2">
            {[1, 2, 3, 4].map((item) => (
              <BlogCardSkeleton key={item} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
