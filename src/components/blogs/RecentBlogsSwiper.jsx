'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import { useTranslation } from '@/utils/translation';
import BlogCard from './BlogCard';

const RecentBlogsSwiper = ({ recentBlogs = [] }) => {
  const { isFrench } = useTranslation();

  if (!Array.isArray(recentBlogs) || recentBlogs.length === 0) return null;

  return (
    <section className="bg-stone-50 border-t border-stone-200/80 py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
              {isFrench ? 'Articles récents' : 'Recently Added Articles'}
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 mt-1">
              {isFrench
                ? 'Découvrez nos derniers articles, recettes et conseils d’épicerie.'
                : 'Explore the latest articles curated to keep you informed and inspired.'}
            </p>
          </div>

          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              className="prev-blog-1 w-9 h-9 rounded-full bg-white border border-stone-200 hover:border-[#F68B62] hover:bg-[#FCEFEA] text-stone-700 hover:text-[#F68B62] flex items-center justify-center transition-all shadow-2xs cursor-pointer"
              aria-label={isFrench ? 'Précédent' : 'Previous'}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              className="next-blog-1 w-9 h-9 rounded-full bg-white border border-stone-200 hover:border-[#F68B62] hover:bg-[#FCEFEA] text-stone-700 hover:text-[#F68B62] flex items-center justify-center transition-all shadow-2xs cursor-pointer"
              aria-label={isFrench ? 'Suivant' : 'Next'}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <Swiper
          spaceBetween={20}
          modules={[Navigation]}
          navigation={{
            prevEl: '.prev-blog-1',
            nextEl: '.next-blog-1',
          }}
          breakpoints={{
            1200: { slidesPerView: 3, spaceBetween: 20 },
            1024: { slidesPerView: 3, spaceBetween: 16 },
            768: { slidesPerView: 2, spaceBetween: 16 },
            300: { slidesPerView: 1.1, spaceBetween: 12 },
          }}
        >
          {recentBlogs.map((blog) => (
            <SwiperSlide key={blog.id} className="!h-auto pb-2">
              <BlogCard blog={blog} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
};

export default RecentBlogsSwiper;
