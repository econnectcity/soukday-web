'use client';

import React, { useState } from 'react';
import { LocalizedLink as Link } from '@/utils/localizedNav';
import { useTranslation } from '@/utils/translation';
import { Calendar, Clock, ArrowRight, BookOpen } from 'lucide-react';
import {
  getBlogTitle,
  getBlogShortDescription,
  getBlogCategoryName,
  formatBlogDate,
  formatReadTime,
} from './blogHelpers';

const BlogCard = ({ blog }) => {
  const { isFrench } = useTranslation();
  const [imgError, setImgError] = useState(false);

  if (!blog) return null;

  const title = getBlogTitle(blog, isFrench);
  const shortDesc = getBlogShortDescription(blog);
  const categoryName = getBlogCategoryName(blog.category, isFrench);
  const dateText = formatBlogDate(blog.created_at, isFrench);
  const readTimeText = formatReadTime(blog.read_time, isFrench);
  const href = `/blog/${blog.slug || blog.id}`;

  return (
    <article className="group bg-white rounded-2xl border border-stone-200/90 hover:border-[#F68B62]/50 shadow-2xs hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col h-full">
      <Link href={href} className="relative block aspect-[16/10] w-full overflow-hidden bg-[#FCEFEA]/60 shrink-0">
        {blog.image_url && !imgError ? (
          <img
            src={blog.image_url}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={() => setImgError(true)}
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[#F68B62]/70 gap-2">
            <BookOpen className="w-10 h-10" />
            <span className="text-[11px] font-bold uppercase tracking-wider">Soukday</span>
          </div>
        )}

        {blog.category && (
          <span className="absolute top-3 left-3 inline-flex items-center px-3 py-1 rounded-full bg-white/95 backdrop-blur-xs text-[#F68B62] text-[11px] font-extrabold shadow-xs border border-[#F68B62]/15">
            {categoryName}
          </span>
        )}
      </Link>

      <div className="p-4 sm:p-5 flex flex-col flex-1 gap-3">
        {(dateText || readTimeText) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-stone-500">
            {dateText && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#F68B62]" />
                <span>{dateText}</span>
              </span>
            )}
            {readTimeText && (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#F68B62]" />
                <span>{readTimeText}</span>
              </span>
            )}
          </div>
        )}

        <Link href={href} className="block space-y-1.5 flex-1">
          <h2 className="text-base sm:text-lg font-black text-stone-900 leading-snug line-clamp-2 group-hover:text-[#F68B62] transition-colors">
            {title}
          </h2>
          {shortDesc && (
            <p className="text-xs sm:text-sm text-stone-500 leading-relaxed line-clamp-2">
              {shortDesc}
            </p>
          )}
        </Link>

        <div className="pt-3 border-t border-stone-100 mt-auto">
          <Link
            href={href}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#F68B62] hover:text-[#e07750] transition-colors"
          >
            <span>{isFrench ? 'Lire l’article' : 'Read article'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </article>
  );
};

export default BlogCard;
