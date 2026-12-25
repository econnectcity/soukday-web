'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { LocalizedLink as Link, useLocalizedRouter } from '@/utils/localizedNav';
import * as api from '@/api/apiRoutes';
import { useTranslation } from '@/utils/translation';
import {
  Search,
  X,
  BookOpen,
  Store as StoreIcon,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import BlogCard from './BlogCard';
import BlogsCategories from './BlogsCategories';
import RecentBlogs from './RecentBlogs';
import PopularBlogTags from './PopularBlogTags';
import BlogSkeleton, { BlogCardSkeleton } from './BlogsSkeleton';
import { getBlogCategoryName } from './blogHelpers';

const BLOG_LIMIT = 8;

const Blogs = () => {
  const router = useLocalizedRouter();
  const { isFrench, currentCode } = useTranslation();

  const [blogs, setBlogs] = useState([]);
  const [blogsCategories, setBlogCategories] = useState([]);
  const [mostViewedBlogs, setMostViewedBlogs] = useState([]);
  const [tags, setTags] = useState([]);

  const [selectedCategory, setSelectedCategory] = useState(null);

  // Sync optional ?category=<id> query param from blog detail breadcrumb/sub-nav
  useEffect(() => {
    const qCat = router.query?.category;
    if (qCat && !Number.isNaN(Number(qCat))) {
      setSelectedCategory(Number(qCat));
    }
  }, [router.query?.category]);
  const [selectedTag, setSelectedTag] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');

  const [offset, setOffset] = useState(0);
  const [totalBlogs, setTotalBlogs] = useState(0);
  const [initialLoading, setInitialLoading] = useState(true);
  const [blogsLoading, setBlogsLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Debounce blog search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load sidebar metadata (categories, most viewed, popular tags)
  useEffect(() => {
    let isMounted = true;
    async function loadMeta() {
      try {
        const [catRes, viewedRes, tagRes] = await Promise.all([
          api.getBlogsCategories({ offset: 0, limit: 30 }).catch(() => null),
          api.getMostViewedBlogs({ limit: 5 }).catch(() => null),
          api.getTags().catch(() => null),
        ]);
        if (!isMounted) return;
        setBlogCategories(Array.isArray(catRes?.data) ? catRes.data : []);
        setMostViewedBlogs(Array.isArray(viewedRes?.data) ? viewedRes.data : []);
        setTags(Array.isArray(tagRes?.data) ? tagRes.data : []);
      } finally {
        if (isMounted) setInitialLoading(false);
      }
    }
    loadMeta();
    return () => {
      isMounted = false;
    };
  }, [currentCode]);

  const fetchBlogsList = useCallback(
    async (isFetchMore = false, customOffset = 0) => {
      if (isFetchMore) {
        setLoadingMore(true);
      } else {
        setBlogsLoading(true);
      }
      try {
        const res = await api.getBlogs({
          offset: customOffset,
          limit: BLOG_LIMIT,
          categoryId: selectedCategory,
          tag_id: selectedTag,
          search: activeSearch,
        });
        const rows = Array.isArray(res?.data) ? res.data : [];
        const total = Number(res?.total ?? rows.length);
        if (isFetchMore) {
          setBlogs((prev) => {
            const seen = new Set(prev.map((b) => b.id));
            return [...prev, ...rows.filter((b) => !seen.has(b.id))];
          });
        } else {
          setBlogs(rows);
        }
        setOffset(customOffset + rows.length);
        setTotalBlogs(total);
      } catch (error) {
        console.error('Failed to fetch blogs:', error);
        if (!isFetchMore) {
          setBlogs([]);
          setTotalBlogs(0);
        }
      } finally {
        setBlogsLoading(false);
        setLoadingMore(false);
      }
    },
    [selectedCategory, selectedTag, activeSearch]
  );

  useEffect(() => {
    fetchBlogsList(false, 0);
  }, [fetchBlogsList, currentCode]);

  const handleClearFilters = () => {
    setSelectedCategory(null);
    setSelectedTag(null);
    setSearchInput('');
    setActiveSearch('');
  };

  const selectedCategoryObj = blogsCategories.find(
    (c) => String(c.id) === String(selectedCategory)
  );
  const selectedTagObj = tags.find((tg) => String(tg.id) === String(selectedTag));

  const hasSidebar =
    blogsCategories.length > 0 || mostViewedBlogs.length > 0 || tags.length > 0;
  const isFiltering =
    selectedCategory !== null || selectedTag !== null || activeSearch !== '';

  if (initialLoading && blogsLoading) {
    return <BlogSkeleton />;
  }

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Breadcrumb Strip */}
      <div className="bg-white border-b border-stone-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-1.5 text-xs font-semibold text-stone-500">
          <Link href="/" className="hover:text-[#F68B62] transition-colors">
            {isFrench ? 'Accueil' : 'Home'}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-300" />
          <span className="text-stone-900 font-bold">
            {isFrench ? 'Blog' : 'Blog'}
          </span>
        </div>
      </div>

      {/* Hero Header */}
      <section className="bg-gradient-to-br from-[#FCEFEA] via-white to-orange-50/40 border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#F68B62]/25 text-[#F68B62] text-[11px] font-extrabold uppercase tracking-wider shadow-2xs">
                <BookOpen className="w-3.5 h-3.5" />
                <span>{isFrench ? 'Blog Soukday' : 'Soukday Blog'}</span>
              </span>
              <h1 className="text-2xl sm:text-4xl font-black text-stone-900 tracking-tight leading-tight">
                {isFrench
                  ? 'Recettes, Conseils & Actualités'
                  : 'Recipes, Tips & News'}
              </h1>
              <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
                {isFrench
                  ? 'Découvrez nos inspirations culinaires, guides d’épicerie halal et nouveautés de vos commerces locaux.'
                  : 'Discover culinary inspiration, halal grocery guides, and updates from your local partner stores.'}
              </p>
            </div>

            {/* Search Input */}
            <div className="w-full lg:w-80 xl:w-96 relative">
              <Search className="w-4 h-4 text-[#F68B62] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  isFrench ? 'Rechercher un article...' : 'Search articles...'
                }
                aria-label={isFrench ? 'Rechercher un article' : 'Search articles'}
                className="w-full h-11 pl-11 pr-10 rounded-full bg-white border border-stone-200 hover:border-[#F68B62]/50 focus:border-[#F68B62] text-sm font-medium text-stone-900 placeholder-stone-400 outline-none focus:ring-3 focus:ring-[#F68B62]/15 shadow-xs transition-all"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setActiveSearch('');
                  }}
                  aria-label={isFrench ? 'Effacer la recherche' : 'Clear search'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT SIDEBAR (Categories, Most Viewed, Popular Tags) */}
          {hasSidebar && (
            <aside className="lg:col-span-4 xl:col-span-3 space-y-5 order-2 lg:order-1 lg:sticky lg:top-24">
              {blogsCategories.length > 0 && (
                <BlogsCategories
                  blogsCategories={blogsCategories}
                  selectedCategory={selectedCategory}
                  setSelectedCategory={setSelectedCategory}
                />
              )}
              {mostViewedBlogs.length > 0 && (
                <RecentBlogs mostViewedBlogs={mostViewedBlogs} />
              )}
              {tags.length > 0 && (
                <PopularBlogTags
                  tags={tags}
                  setSelectedTag={setSelectedTag}
                  selectedTag={selectedTag}
                />
              )}
            </aside>
          )}

          {/* RIGHT CONTENT (Articles Grid) */}
          <div
            className={`${
              hasSidebar ? 'lg:col-span-8 xl:col-span-9' : 'lg:col-span-12'
            } order-1 lg:order-2 space-y-5`}
          >
            {/* Active Filters Bar */}
            {(isFiltering || totalBlogs > 0) && (
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-stone-200/80 px-4 py-3 shadow-2xs">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stone-600">
                  <span>
                    <strong className="text-stone-900 font-black">{totalBlogs}</strong>{' '}
                    {isFrench
                      ? totalBlogs > 1
                        ? 'articles'
                        : 'article'
                      : totalBlogs === 1
                        ? 'article'
                        : 'articles'}
                  </span>

                  {selectedCategoryObj && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(null)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FCEFEA] text-[#F68B62] font-bold cursor-pointer hover:bg-[#fae0d6]"
                    >
                      <span>{getBlogCategoryName(selectedCategoryObj, isFrench)}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}

                  {selectedTagObj && (
                    <button
                      type="button"
                      onClick={() => setSelectedTag(null)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FCEFEA] text-[#F68B62] font-bold cursor-pointer hover:bg-[#fae0d6]"
                    >
                      <span>#{selectedTagObj.name}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}

                  {activeSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput('');
                        setActiveSearch('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FCEFEA] text-[#F68B62] font-bold cursor-pointer hover:bg-[#fae0d6]"
                    >
                      <span>&ldquo;{activeSearch}&rdquo;</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {isFiltering && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="text-xs font-bold text-[#F68B62] hover:underline cursor-pointer"
                  >
                    {isFrench ? 'Tout effacer' : 'Clear all'}
                  </button>
                )}
              </div>
            )}

            {/* Loading Grid */}
            {blogsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <BlogCardSkeleton key={i} />
                ))}
              </div>
            ) : blogs.length === 0 ? (
              /* Clean Empty State */
              <div className="bg-white rounded-3xl border border-stone-200/90 p-10 sm:p-14 text-center shadow-2xs max-w-2xl mx-auto">
                <div className="w-16 h-16 rounded-2xl bg-[#FCEFEA] border border-[#F68B62]/20 flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="w-8 h-8 text-[#F68B62]" />
                </div>
                <h2 className="text-lg sm:text-xl font-black text-stone-900 mb-2">
                  {isFiltering
                    ? isFrench
                      ? 'Aucun article ne correspond à vos filtres'
                      : 'No articles match your filters'
                    : isFrench
                      ? 'Aucun article publié pour le moment'
                      : 'No articles published yet'}
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 max-w-md mx-auto mb-6 leading-relaxed">
                  {isFiltering
                    ? isFrench
                      ? 'Essayez un autre mot-clé ou réinitialisez les filtres pour parcourir tout le blog.'
                      : 'Try another keyword or clear your filters to browse all articles.'
                    : isFrench
                      ? 'Nos prochaines recettes, astuces et actualités d’épicerie arrivent bientôt sur Soukday.'
                      : 'Our upcoming recipes, tips, and grocery updates are coming soon to Soukday.'}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  {isFiltering ? (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F68B62] hover:bg-[#e07750] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#F68B62]/25 transition-all cursor-pointer"
                    >
                      <span>{isFrench ? 'Voir tous les articles' : 'View all articles'}</span>
                    </button>
                  ) : (
                    <Link
                      href="/boutiques/"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F68B62] hover:bg-[#e07750] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#F68B62]/25 transition-all"
                    >
                      <StoreIcon className="w-4 h-4" />
                      <span>{isFrench ? 'Découvrir nos commerces' : 'Explore our stores'}</span>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div
                  className={`grid grid-cols-1 md:grid-cols-2 ${
                    hasSidebar ? '' : 'lg:grid-cols-3'
                  } gap-5`}
                >
                  {blogs.map((blog) => (
                    <BlogCard key={blog.id} blog={blog} />
                  ))}
                </div>

                {blogs.length < totalBlogs && (
                  <div className="flex justify-center pt-4">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => fetchBlogsList(true, offset)}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#F68B62] hover:bg-[#e07750] disabled:opacity-60 text-white text-sm font-bold shadow-md shadow-[#F68B62]/25 transition-all cursor-pointer"
                    >
                      {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>
                        {loadingMore
                          ? isFrench
                            ? 'Chargement...'
                            : 'Loading...'
                          : isFrench
                            ? 'Charger plus d’articles'
                            : 'Load more articles'}
                      </span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Blogs;
