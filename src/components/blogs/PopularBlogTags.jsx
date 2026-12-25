'use client';

import React from 'react';
import { useTranslation } from '@/utils/translation';
import { Tag } from 'lucide-react';

const PopularBlogTags = ({ tags = [], setSelectedTag, selectedTag }) => {
  const { isFrench } = useTranslation();

  const handleTagClick = (tagId) => {
    if (String(tagId) === String(selectedTag)) {
      setSelectedTag(null);
    } else {
      setSelectedTag(tagId);
    }
  };

  if (!Array.isArray(tags) || tags.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-stone-100">
        <div className="w-8 h-8 rounded-xl bg-[#FCEFEA] text-[#F68B62] flex items-center justify-center shrink-0">
          <Tag className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-black text-stone-900 tracking-tight">
          {isFrench ? 'Mots-clés populaires' : 'Popular Tags'}
        </h3>
      </div>

      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => {
          const isActive = String(tag?.id) === String(selectedTag);
          return (
            <button
              type="button"
              onClick={() => handleTagClick(tag?.id)}
              key={tag.id}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                isActive
                  ? 'bg-[#F68B62] border-[#F68B62] text-white shadow-sm shadow-[#F68B62]/25'
                  : 'bg-stone-50 hover:bg-[#FCEFEA] border-stone-200 hover:border-[#F68B62]/40 text-stone-700 hover:text-[#F68B62]'
              }`}
            >
              #{tag?.name}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default PopularBlogTags;
