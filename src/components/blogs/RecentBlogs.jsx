'use client';

import React from 'react';
import { LocalizedLink as Link } from '@/utils/localizedNav';
import { useTranslation } from '@/utils/translation';
import { Flame, BookOpen, Eye } from 'lucide-react';
import {
  getBlogTitle,
  getBlogShortDescription,
  getBlogDescription,
  stripHtml,
} from './blogHelpers';

const RecentBlogs = ({ mostViewedBlogs = [] }) => {
  const { isFrench } = useTranslation();

  if (!Array.isArray(mostViewedBlogs) || mostViewedBlogs.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-stone-100">
        <div className="w-8 h-8 rounded-xl bg-[#FCEFEA] text-[#F68B62] flex items-center justify-center shrink-0">
          <Flame className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-black text-stone-900 tracking-tight">
          {isFrench ? 'Articles les plus lus' : 'Most Viewed Articles'}
        </h3>
      </div>

      <div className="space-y-3">
        {mostViewedBlogs.map((blog) => {
          const title = getBlogTitle(blog, isFrench);
          const excerpt =
            getBlogShortDescription(blog) || stripHtml(getBlogDescription(blog));
          const href = `/blog/${blog?.slug || blog?.id}`;

          return (
            <Link
              key={blog?.id}
              href={href}
              className="group flex items-start gap-3 p-2 -mx-2 rounded-xl hover:bg-[#FCEFEA]/60 transition-colors"
            >
              <div className="w-20 h-16 rounded-xl overflow-hidden bg-stone-100 border border-stone-200/70 shrink-0 flex items-center justify-center">
                {blog?.image_url ? (
                  <img
                    src={blog.image_url}
                    alt={title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <BookOpen className="w-5 h-5 text-[#F68B62]/60" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h4 className="text-xs sm:text-[13px] font-bold text-stone-900 line-clamp-2 leading-snug group-hover:text-[#F68B62] transition-colors">
                  {title}
                </h4>
                {excerpt && (
                  <p className="text-[11px] text-stone-500 line-clamp-1 mt-0.5">
                    {excerpt}
                  </p>
                )}
                {Number(blog?.views_count) > 0 && (
                  <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-400 mt-1">
                    <Eye className="w-3 h-3" />
                    <span>
                      {blog.views_count} {isFrench ? 'vues' : 'views'}
                    </span>
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default RecentBlogs;
