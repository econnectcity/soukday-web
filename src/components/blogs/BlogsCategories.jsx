'use client';

import React from 'react';
import { useTranslation } from '@/utils/translation';
import { FolderOpen } from 'lucide-react';
import { getBlogCategoryName } from './blogHelpers';

const BlogsCategories = ({
  blogsCategories = [],
  selectedCategory,
  setSelectedCategory,
}) => {
  const { isFrench } = useTranslation();

  const totalCount = blogsCategories.reduce(
    (sum, cat) => sum + Number(cat?.active_blogs_count || 0),
    0
  );

  const handleSelect = (categoryId) => {
    if (String(selectedCategory) === String(categoryId)) {
      setSelectedCategory(null);
    } else {
      setSelectedCategory(categoryId);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-stone-100">
        <div className="w-8 h-8 rounded-xl bg-[#FCEFEA] text-[#F68B62] flex items-center justify-center shrink-0">
          <FolderOpen className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-black text-stone-900 tracking-tight">
          {isFrench ? 'Catégories' : 'Categories'}
        </h3>
      </div>

      <div className="space-y-1.5">
        <button
          type="button"
          onClick={() => setSelectedCategory(null)}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            selectedCategory === null
              ? 'bg-[#F68B62] text-white shadow-sm shadow-[#F68B62]/25'
              : 'text-stone-700 hover:bg-stone-100'
          }`}
        >
          <span>{isFrench ? 'Tous les articles' : 'All articles'}</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full ${
              selectedCategory === null
                ? 'bg-white/25 text-white font-black'
                : 'bg-stone-100 text-stone-500'
            }`}
          >
            {totalCount}
          </span>
        </button>

        {blogsCategories.map((category) => {
          const isActive = String(selectedCategory) === String(category?.id);
          const name = getBlogCategoryName(category, isFrench);
          return (
            <button
              type="button"
              key={category?.id}
              onClick={() => handleSelect(category?.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer text-left ${
                isActive
                  ? 'bg-[#F68B62] text-white shadow-sm shadow-[#F68B62]/25'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <span className="truncate pr-2">{name}</span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full shrink-0 ${
                  isActive
                    ? 'bg-white/25 text-white font-black'
                    : 'bg-stone-100 text-stone-500'
                }`}
              >
                {category?.active_blogs_count ?? 0}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default BlogsCategories;
