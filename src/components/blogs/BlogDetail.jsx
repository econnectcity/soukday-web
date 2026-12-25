'use client';

import React, { useState, useEffect } from 'react';
import { LocalizedLink as Link, useLocalizedRouter } from '@/utils/localizedNav';
import * as api from '@/api/apiRoutes';
import { useTranslation } from '@/utils/translation';
import { sanitizeHtml } from '@/utils/sanitizeHtml';
import { toast } from 'react-toastify';
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Search,
  ChevronDown,
  Truck,
  ShieldCheck,
  Sparkles,
  Check,
  Link2,
} from 'lucide-react';
import {
  getBlogTitle,
  getBlogShortDescription,
  getBlogDescription,
  getBlogCategoryName,
  formatBlogDate,
  formatReadTime,
} from './blogHelpers';

function FacebookGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M22 12.06C22 6.505 17.523 2 12 2S2 6.505 2 12.06c0 5.02 3.657 9.183 8.438 9.94v-7.03H7.898v-2.91h2.54V9.845c0-2.522 1.492-3.915 3.777-3.915 1.094 0 2.238.197 2.238.197v2.476h-1.26c-1.243 0-1.63.776-1.63 1.572v1.885h2.773l-.443 2.91h-2.33V22c4.78-.757 8.437-4.92 8.437-9.94Z" />
    </svg>
  );
}

function XGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

function PinterestGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.017 2C6.486 2 2 6.486 2 12.017c0 4.242 2.636 7.868 6.357 9.318-.088-.791-.167-2.005.035-2.868.181-.78 1.172-4.97 1.172-4.97s-.299-.6-.299-1.486c0-1.39.806-2.428 1.81-2.428.852 0 1.264.64 1.264 1.408 0 .858-.546 2.14-.828 3.33-.236.995.5 1.807 1.48 1.807 1.778 0 3.144-1.874 3.144-4.58 0-2.393-1.72-4.068-4.176-4.068-2.845 0-4.516 2.135-4.516 4.34 0 .859.331 1.781.745 2.281a.3.3 0 0 1 .069.288l-.278 1.133c-.044.183-.145.223-.335.134-1.249-.581-2.03-2.407-2.03-3.874 0-3.154 2.292-6.052 6.608-6.052 3.469 0 6.165 2.473 6.165 5.776 0 3.447-2.173 6.22-5.19 6.22-1.013 0-1.965-.525-2.291-1.148l-.623 2.378c-.226.869-.835 1.958-1.244 2.621.937.29 1.931.446 2.962.446 5.531 0 10.017-4.486 10.017-10.017C22.034 6.486 17.548 2 12.017 2Z" />
    </svg>
  );
}

function LinkedInGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

function ShareButtonsRow({ shareUrl, title, imageUrl, copied, onCopy, variant = 'hero', isFrench = true }) {
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(title || 'Soukday');
  const encodedImg = encodeURIComponent(imageUrl || '');

  const isRail = variant === 'rail';
  const btnClass = isRail
    ? 'w-7 h-7 flex items-center justify-center text-stone-400 hover:text-[#F68B62] transition-colors cursor-pointer'
    : 'w-7 h-7 flex items-center justify-center text-[#F68B62] hover:text-[#e07750] transition-colors cursor-pointer';

  const items = [
    {
      label: isFrench ? 'Partager sur Facebook' : 'Share on Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      icon: <FacebookGlyph className={isRail ? 'w-[18px] h-[18px]' : 'w-[17px] h-[17px]'} />,
    },
    {
      label: isFrench ? 'Partager sur X' : 'Share on X',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
      icon: <XGlyph className={isRail ? 'w-[17px] h-[17px]' : 'w-[16px] h-[16px]'} />,
    },
    {
      label: isFrench ? 'Partager sur Pinterest' : 'Share on Pinterest',
      href: `https://pinterest.com/pin/create/button/?url=${encodedUrl}&media=${encodedImg}&description=${encodedTitle}`,
      icon: <PinterestGlyph className={isRail ? 'w-[18px] h-[18px]' : 'w-[17px] h-[17px]'} />,
    },
    {
      label: isFrench ? 'Partager sur LinkedIn' : 'Share on LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: <LinkedInGlyph className={isRail ? 'w-[18px] h-[18px]' : 'w-[17px] h-[17px]'} />,
    },
  ];

  return (
    <div className={isRail ? 'flex flex-col items-center gap-4' : 'flex items-center gap-3'}>
      {items.map((item) => (
        <a
          key={item.label}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={item.label}
          title={item.label}
          className={btnClass}
        >
          {item.icon}
        </a>
      ))}
      <button
        type="button"
        onClick={onCopy}
        aria-label={isFrench ? 'Copier le lien' : 'Copy link'}
        title={isFrench ? 'Copier le lien' : 'Copy link'}
        className={btnClass}
      >
        {copied ? (
          <Check className="w-[17px] h-[17px] text-[#F68B62]" />
        ) : (
          <Link2 className="w-[17px] h-[17px]" />
        )}
      </button>
    </div>
  );
}

function RecommendedCard({ blog, isFrench }) {
  const [thumbError, setThumbError] = useState(false);
  const title = getBlogTitle(blog, isFrench);
  const href = `/blog/${blog.slug || blog.id}`;

  return (
    <Link href={href} className="group block">
      <div className="aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#FCEFEA] flex items-center justify-center">
        {blog.image_url && !thumbError ? (
          <img
            src={blog.image_url}
            alt={title}
            loading="lazy"
            onError={() => setThumbError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <BookOpen className="w-9 h-9 text-[#F68B62]/60" />
        )}
      </div>
      <h3 className="mt-3 text-[15px] sm:text-base font-bold text-[#141a1f] leading-snug line-clamp-2 group-hover:text-[#F68B62] transition-colors">
        {title}
      </h3>
    </Link>
  );
}

const BlogDetail = () => {
  const router = useLocalizedRouter();
  const { isFrench, currentCode } = useTranslation();

  const slugParam = router.query?.slug;
  const routeSlug = Array.isArray(slugParam) ? slugParam[0] : slugParam;
  const [slug, setSlug] = useState(routeSlug || '');

  const [blog, setBlog] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [recentBlogs, setRecentBlogs] = useState([]);
  const [imgError, setImgError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);

  useEffect(() => {
    if (routeSlug && routeSlug !== '[slug]') {
      setSlug(String(routeSlug));
      return;
    }
    if (typeof window !== 'undefined') {
      const m = window.location.pathname.match(/\/blog\/([^/?#]+)/i);
      if (m && m[1] && m[1] !== '[slug]') {
        try {
          setSlug(decodeURIComponent(m[1]));
        } catch (e) {
          setSlug(m[1]);
        }
      }
    }
  }, [routeSlug, router.asPath]);

  // Load categories for the subtle editorial sub-nav bar
  useEffect(() => {
    let isMounted = true;
    api.getBlogsCategories({ offset: 0, limit: 12 })
      .then((res) => {
        if (isMounted && Array.isArray(res?.data)) {
          setCategories(res.data);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [currentCode]);

  // Load blog post + recommended posts
  useEffect(() => {
    if (!slug) return;
    let isMounted = true;

    async function loadBlog() {
      setLoading(true);
      setNotFound(false);
      setImgError(false);
      try {
        const res = await api.getBlogs({ slug, limit: 1, offset: 0 });
        const found = Array.isArray(res?.data) ? res.data[0] : null;
        if (!isMounted) return;
        if (!found) {
          setBlog(null);
          setNotFound(true);
          setLoading(false);
          return;
        }
        setBlog(found);
        setLoading(false);

        if (found.id) {
          api.setBlogCount({ blogId: found.id }).catch(() => {});
          api.getBlogs({ offset: 0, limit: 7 })
            .then((listRes) => {
              if (!isMounted) return;
              const rows = Array.isArray(listRes?.data) ? listRes.data : [];
              setRecentBlogs(rows.filter((b) => String(b.id) !== String(found.id)).slice(0, 6));
            })
            .catch(() => {});
        }
      } catch (err) {
        console.error('Failed to fetch blog detail:', err);
        if (isMounted) {
          setBlog(null);
          setNotFound(true);
          setLoading(false);
        }
      }
    }

    loadBlog();
    return () => {
      isMounted = false;
    };
  }, [slug, currentCode]);

  const shareUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `${process.env.NEXT_PUBLIC_BASE_URL || 'https://new.soukday.ca'}/blog/${slug || ''}`;

  const handleCopyLink = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(shareUrl)
      .then(() => {
        setCopied(true);
        toast.success(isFrench ? 'Lien copié !' : 'Link copied!', {
          position: 'bottom-right',
          autoClose: 2000,
        });
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  if (loading) {
    return (
      <div className="bg-white min-h-screen">
        <div className="bg-stone-50/70 border-b border-stone-200/70 h-12" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 animate-pulse">
          <div className="h-3.5 bg-stone-100 rounded w-64 mb-8" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start mb-12">
            <div className="lg:col-span-6 space-y-4">
              <div className="h-9 bg-stone-100 rounded-lg w-full" />
              <div className="h-9 bg-stone-100 rounded-lg w-5/6" />
              <div className="h-9 bg-stone-100 rounded-lg w-2/3" />
              <div className="flex items-center gap-3 pt-2">
                <div className="w-9 h-9 rounded-full bg-stone-100" />
                <div className="space-y-1.5">
                  <div className="h-3.5 bg-stone-100 rounded w-20" />
                  <div className="h-3 bg-stone-100 rounded w-24" />
                </div>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="aspect-[16/9] w-full bg-[#FCEFEA]/70 rounded-2xl" />
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8 space-y-3">
              <div className="h-4 bg-stone-100 rounded w-full" />
              <div className="h-4 bg-stone-100 rounded w-11/12" />
              <div className="h-4 bg-stone-100 rounded w-full" />
              <div className="h-4 bg-stone-100 rounded w-4/5" />
            </div>
            <div className="lg:col-span-4">
              <div className="h-96 bg-[#FCEFEA]/50 rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !blog) {
    return (
      <div className="min-h-[65vh] bg-stone-50 flex items-center justify-center px-4 py-16">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-10 max-w-md w-full text-center shadow-2xs">
          <div className="w-16 h-16 rounded-2xl bg-[#FCEFEA] flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-8 h-8 text-[#F68B62]" />
          </div>
          <h1 className="text-xl font-extrabold text-[#141a1f] mb-2">
            {isFrench ? 'Article introuvable' : 'Article not found'}
          </h1>
          <p className="text-sm text-[#595F65] mb-6">
            {isFrench
              ? 'Cet article n’existe plus ou a été déplacé.'
              : 'This article may have been moved or removed.'}
          </p>
          <Link
            href="/blogs"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F68B62] hover:bg-[#e07750] text-white text-sm font-bold shadow-sm transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isFrench ? 'Retour au blog' : 'Back to blog'}</span>
          </Link>
        </div>
      </div>
    );
  }

  const title = getBlogTitle(blog, isFrench);
  const shortDesc = getBlogShortDescription(blog);
  const bodyHtml = getBlogDescription(blog);
  const categoryName = getBlogCategoryName(blog.category, isFrench);
  const dateText = formatBlogDate(blog.created_at, isFrench);
  const readTimeText = formatReadTime(blog.read_time, isFrench);
  const tags = Array.isArray(blog.tag_names) ? blog.tag_names.filter(Boolean) : [];

  return (
    <div className="bg-white min-h-screen text-[#141a1f]">
      {/* Subtle Blog Editorial Sub-Nav (mirrors Instacart Blog sub-bar in Soukday colors) */}
      <div className="bg-stone-50/70 border-b border-stone-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 sm:gap-7 text-sm">
            <Link
              href="/blogs"
              className="font-extrabold text-[#141a1f] hover:text-[#F68B62] transition-colors shrink-0"
            >
              {isFrench ? 'Blog' : 'Blog'}
            </Link>

            {categories.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setCatDropdownOpen((v) => !v)}
                  className="inline-flex items-center gap-1 font-semibold text-[#141a1f] hover:text-[#F68B62] transition-colors cursor-pointer"
                >
                  <span>{isFrench ? 'Actualités & Catégories' : 'News & Categories'}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-500" />
                </button>
                {catDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setCatDropdownOpen(false)}
                    />
                    <div className="absolute left-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-lg border border-stone-200/90 py-2 z-30">
                      <Link
                        href="/blogs"
                        onClick={() => setCatDropdownOpen(false)}
                        className="block px-4 py-2 text-xs font-bold text-[#141a1f] hover:bg-[#FCEFEA] hover:text-[#F68B62]"
                      >
                        {isFrench ? 'Tous les articles' : 'All articles'}
                      </Link>
                      {categories.map((cat) => (
                        <Link
                          key={cat.id}
                          href={`/blogs?category=${cat.id}`}
                          onClick={() => setCatDropdownOpen(false)}
                          className="block px-4 py-2 text-xs font-semibold text-[#595F65] hover:bg-[#FCEFEA] hover:text-[#F68B62]"
                        >
                          {getBlogCategoryName(cat, isFrench)}
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            <Link
              href="/blogs"
              className="hidden sm:inline-flex items-center font-semibold text-[#141a1f] hover:text-[#F68B62] transition-colors"
            >
              {isFrench ? 'Idées & Guides' : 'Ideas & Guides'}
            </Link>
          </div>

          <Link
            href="/blogs"
            aria-label={isFrench ? 'Rechercher sur le blog' : 'Search the blog'}
            title={isFrench ? 'Rechercher sur le blog' : 'Search the blog'}
            className="p-2 rounded-full text-[#141a1f] hover:text-[#F68B62] hover:bg-stone-100 transition-colors shrink-0"
          >
            <Search className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 sm:pt-9 pb-14 sm:pb-20">
        {/* Clean Underlined Breadcrumb (no pill, no box — exact Instacart style) */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs sm:text-[13px] text-[#595F65] mb-8 sm:mb-10 overflow-hidden"
        >
          <Link
            href="/blogs"
            className="underline underline-offset-2 text-[#141a1f] hover:text-[#F68B62] transition-colors shrink-0 font-medium"
          >
            {isFrench ? 'Blog Soukday' : 'Soukday Blog'}
          </Link>
          <span className="text-stone-400 shrink-0">/</span>
          {blog.category && (
            <>
              <Link
                href={`/blogs?category=${blog.category.id || blog.category_id || ''}`}
                className="underline underline-offset-2 text-[#141a1f] hover:text-[#F68B62] transition-colors shrink-0 font-medium"
              >
                {categoryName}
              </Link>
              <span className="text-stone-400 shrink-0">/</span>
            </>
          )}
          <span className="truncate text-[#595F65]">{title}</span>
        </nav>

        {/* HERO SPLIT: Left Title + Author/Date + Orange Share Icons | Right Rounded Hero Image */}
        <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start mb-10 sm:mb-12">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#141a1f] tracking-tight leading-[1.12] text-left">
              {title}
            </h1>

            {/* Author + Date stacked metadata */}
            <div className="flex items-center gap-3 mt-5 sm:mt-6">
              <div className="w-10 h-10 rounded-full bg-[#FCEFEA] border border-[#F68B62]/20 flex items-center justify-center shrink-0 overflow-hidden p-1.5">
                <img
                  src="/images/favicon.png"
                  alt="Soukday"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-bold text-[#141a1f]">Soukday</div>
                <div className="text-xs font-medium text-[#595F65] mt-0.5">
                  {dateText}
                  {dateText && readTimeText ? ' • ' : ''}
                  {readTimeText ? `${readTimeText} ${isFrench ? 'de lecture' : 'read'}` : ''}
                </div>
              </div>
            </div>

            {/* Horizontal Orange Share Icons */}
            <div className="mt-4 sm:mt-5">
              <ShareButtonsRow
                shareUrl={shareUrl}
                title={title}
                imageUrl={blog.image_url}
                copied={copied}
                onCopy={handleCopyLink}
                variant="hero"
                isFrench={isFrench}
              />
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[16/9] w-full rounded-2xl overflow-hidden bg-[#FCEFEA] flex items-center justify-center">
              {blog.image_url && !imgError ? (
                <img
                  src={blog.image_url}
                  alt={title}
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 text-[#F68B62]">
                  <img
                    src="/images/logo.png"
                    alt="Soukday"
                    className="h-10 w-auto object-contain opacity-90"
                  />
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ARTICLE BODY + STICKY LEFT SHARE RAIL + RIGHT PROMO BANNER */}
        <div className="relative">
          {/* Outer Left Gutter Sticky Vertical Share Rail (desktop xl+) */}
          <div className="hidden xl:block absolute -left-12 top-0 bottom-0">
            <div className="sticky top-28">
              <ShareButtonsRow
                shareUrl={shareUrl}
                title={title}
                imageUrl={blog.image_url}
                copied={copied}
                onCopy={handleCopyLink}
                variant="rail"
                isFrench={isFrench}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Body Column */}
            <article className="lg:col-span-8 min-w-0">
              {shortDesc && shortDesc !== title && (
                <p className="text-base sm:text-[17px] text-[#141a1f] leading-[1.7] mb-5 font-medium">
                  {shortDesc}
                </p>
              )}

              {bodyHtml && (
                <div
                  className="api-html-content text-[#141a1f] text-[15px] sm:text-base leading-[1.72] [&_p]:mb-5 [&_a]:text-[#F68B62] [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-[#e07750] [&_h2]:text-[#141a1f] [&_h2]:font-extrabold [&_h3]:text-[#141a1f] [&_h3]:font-bold [&_blockquote]:border-l-4 [&_blockquote]:border-[#F68B62] [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-[#595F65] [&_blockquote]:my-6 [&_img]:rounded-2xl [&_img]:my-6 [&_img]:max-w-full"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(bodyHtml) }}
                />
              )}

              {/* Subtle optional tags */}
              {tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 mt-8">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-full bg-[#FCEFEA]/80 text-[#F68B62] text-xs font-bold"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </article>

            {/* Right Sidebar Vertical Promo Card (Soukday-themed Instacart promo banner) */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24">
              <div className="rounded-2xl bg-gradient-to-b from-[#FCEFEA] via-[#fff6f2] to-[#FCEFEA] px-7 py-10 text-center flex flex-col items-center justify-between min-h-[380px] sm:min-h-[420px]">
                <div className="space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-white/90 flex items-center justify-center p-2.5 shadow-2xs">
                    <img
                      src="/images/favicon.png"
                      alt="Soukday"
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#141a1f] leading-snug">
                    {isFrench
                      ? 'Tout ce dont vous avez besoin livré à votre porte'
                      : 'Everything you need delivered right to your door'}
                  </h2>
                  <Link
                    href="/boutiques/"
                    className="inline-flex items-center justify-center px-7 py-2.5 rounded-full bg-[#F68B62] hover:bg-[#e07750] active:scale-95 text-white text-sm font-bold transition-all shadow-sm"
                  >
                    {isFrench ? 'Magasiner' : 'Shop now'}
                  </Link>
                </div>

                <div className="w-full mt-8 pt-6 border-t border-[#F68B62]/15 space-y-2.5 text-left text-xs font-semibold text-[#141a1f]">
                  <div className="flex items-center gap-2.5">
                    <Truck className="w-4 h-4 text-[#F68B62] shrink-0" />
                    <span>
                      {isFrench ? 'Livraison locale rapide 24 – 48 h' : 'Fast local delivery in 24 – 48 hrs'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#F68B62] shrink-0" />
                    <span>
                      {isFrench ? 'Épiceries et boucheries 100% Halal' : '100% Halal groceries & butchers'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-[#F68B62] shrink-0" />
                    <span>
                      {isFrench ? 'Livraison gratuite dès 150 $' : 'Free delivery on orders $150+'}
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>

        {/* FULL-WIDTH AUTHOR BOX (warm #FCEFEA rounded card — exact Instacart match) */}
        <section className="mt-14 sm:mt-16 rounded-2xl bg-[#FCEFEA] p-7 sm:p-10 md:p-12">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 sm:gap-10">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white flex items-center justify-center p-4 shrink-0 shadow-2xs">
              <img
                src="/images/favicon.png"
                alt="Soukday"
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>

            <div className="space-y-2 max-w-2xl">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#141a1f]">
                Soukday
              </h2>
              <div className="text-sm font-semibold text-[#595F65]">
                {isFrench ? 'Auteur' : 'Author'}
              </div>
              <p className="text-sm sm:text-[15px] text-[#141a1f] leading-relaxed pt-1">
                {isFrench ? (
                  <>
                    Soukday connecte les familles du Québec et du Canada aux meilleures épiceries
                    spécialisées, boucheries halal et commerces locaux. Pour découvrir d’autres
                    recettes, astuces et nouveautés, parcourez le{' '}
                    <Link
                      href="/blogs"
                      className="underline underline-offset-2 text-[#141a1f] hover:text-[#F68B62] font-semibold transition-colors"
                    >
                      blog Soukday
                    </Link>{' '}
                    ou utilisez la barre de recherche.
                  </>
                ) : (
                  <>
                    Soukday connects families across Quebec and Canada with trusted specialty
                    grocers, halal butchers, and local partner stores. To read more recipes, tips,
                    and updates, browse the{' '}
                    <Link
                      href="/blogs"
                      className="underline underline-offset-2 text-[#141a1f] hover:text-[#F68B62] font-semibold transition-colors"
                    >
                      Soukday blog
                    </Link>{' '}
                    or use the search bar at the top.
                  </>
                )}
              </p>
            </div>
          </div>
        </section>

        {/* RECOMMENDED ARTICLES: Borderless 3×2 Editorial Grid ("Soukday vous recommande") */}
        {recentBlogs.length > 0 && (
          <section className="mt-14 sm:mt-16">
            <div className="flex flex-wrap items-baseline justify-between gap-3 mb-7">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#141a1f] tracking-tight">
                {isFrench ? 'Soukday vous recommande' : 'Soukday Recommends'}
              </h2>
              <Link
                href="/blogs"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#141a1f] hover:text-[#F68B62] transition-colors"
              >
                <span>
                  {isFrench ? 'Voir les articles récents' : 'View most recent posts'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
              {recentBlogs.map((item) => (
                <RecommendedCard key={item.id} blog={item} isFrench={isFrench} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default BlogDetail;
