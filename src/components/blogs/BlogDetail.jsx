'use client';

import React, { useState, useEffect } from 'react';
import { LocalizedLink as Link, useLocalizedRouter } from '@/utils/localizedNav';
import * as api from '@/api/apiRoutes';
import { useTranslation } from '@/utils/translation';
import { sanitizeHtml } from '@/utils/sanitizeHtml';
import { toast } from 'react-toastify';
import {
  ChevronRight,
  Calendar,
  Clock,
  Eye,
  ArrowLeft,
  BookOpen,
  Share2,
  Link2,
  Check,
  Tag,
} from 'lucide-react';
import {
  FacebookIcon,
  FacebookShareButton,
  LinkedinShareButton,
  LinkedinIcon,
  WhatsappShareButton,
  WhatsappIcon,
} from 'react-share';
import RecentBlogsSwiper from './RecentBlogsSwiper';
import {
  getBlogTitle,
  getBlogShortDescription,
  getBlogDescription,
  getBlogCategoryName,
  formatBlogDate,
  formatReadTime,
} from './blogHelpers';

const BlogDetail = () => {
  const router = useLocalizedRouter();
  const { isFrench, currentCode } = useTranslation();
  const slugParam = router.query?.slug;
  const routeSlug = Array.isArray(slugParam) ? slugParam[0] : slugParam;
  const [slug, setSlug] = useState(routeSlug || '');

  useEffect(() => {
    if (routeSlug) {
      setSlug(String(routeSlug));
      return;
    }
    if (typeof window !== 'undefined') {
      const m = window.location.pathname.match(/\/blog\/([^/?#]+)/i);
      if (m && m[1]) {
        try {
          setSlug(decodeURIComponent(m[1]));
        } catch (e) {
          setSlug(m[1]);
        }
      }
    }
  }, [routeSlug, router.asPath]);

  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [recentBlogs, setRecentBlogs] = useState([]);
  const [imgError, setImgError] = useState(false);
  const [copied, setCopied] = useState(false);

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

        // Track view asynchronously (non-blocking)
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
      <div className="min-h-screen bg-stone-50 py-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6 animate-pulse">
          <div className="h-4 bg-stone-200/70 rounded w-48" />
          <div className="h-10 bg-stone-200/70 rounded-xl w-3/4" />
          <div className="h-5 bg-stone-200/60 rounded w-2/3" />
          <div className="aspect-video w-full bg-stone-200/70 rounded-3xl" />
          <div className="space-y-3 pt-4">
            <div className="h-4 bg-stone-200/60 rounded w-full" />
            <div className="h-4 bg-stone-200/60 rounded w-11/12" />
            <div className="h-4 bg-stone-200/60 rounded w-4/5" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !blog) {
    return (
      <div className="min-h-[65vh] bg-stone-50 flex items-center justify-center px-4 py-16">
        <div className="bg-white rounded-3xl border border-stone-200/90 p-10 max-w-md w-full text-center shadow-2xs">
          <div className="w-16 h-16 rounded-2xl bg-[#FCEFEA] flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-8 h-8 text-[#F68B62]" />
          </div>
          <h1 className="text-xl font-black text-stone-900 mb-2">
            {isFrench ? 'Article introuvable' : 'Article not found'}
          </h1>
          <p className="text-sm text-stone-500 mb-6">
            {isFrench
              ? 'Cet article n’existe plus ou a été déplacé.'
              : 'This article may have been moved or removed.'}
          </p>
          <Link
            href="/blogs"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F68B62] hover:bg-[#e07750] text-white text-sm font-bold shadow-md shadow-[#F68B62]/25 transition-all"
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
  const viewsCount = Number(blog.views_count || 0);

  return (
    <div className="bg-white min-h-screen">
      {/* Breadcrumb Strip */}
      <div className="bg-stone-50 border-b border-stone-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-1.5 text-xs font-semibold text-stone-500 overflow-hidden">
          <Link href="/" className="hover:text-[#F68B62] transition-colors shrink-0">
            {isFrench ? 'Accueil' : 'Home'}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-300 shrink-0" />
          <Link href="/blogs" className="hover:text-[#F68B62] transition-colors shrink-0">
            {isFrench ? 'Blog' : 'Blog'}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-300 shrink-0" />
          <span className="text-stone-900 font-bold truncate">{title}</span>
        </div>
      </div>

      {/* Article Header */}
      <article className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {blog.category && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#FCEFEA] border border-[#F68B62]/20 text-[#F68B62] text-xs font-extrabold">
                {categoryName}
              </span>
            )}
            <Link
              href="/blogs"
              className="inline-flex items-center gap-1 text-xs font-bold text-stone-500 hover:text-[#F68B62] transition-colors ml-auto"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isFrench ? 'Tous les articles' : 'All articles'}</span>
            </Link>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-stone-900 tracking-tight leading-tight">
            {title}
          </h1>

          {shortDesc && (
            <p className="text-base sm:text-lg text-stone-600 leading-relaxed">
              {shortDesc}
            </p>
          )}

          {/* Metadata Bar */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3 px-4 rounded-2xl bg-stone-50 border border-stone-200/70 text-xs font-semibold text-stone-600">
            {dateText && (
              <div className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#F68B62]" />
                <span>
                  {isFrench ? 'Publié le ' : 'Published '}
                  <strong className="text-stone-900">{dateText}</strong>
                </span>
              </div>
            )}
            {readTimeText && (
              <div className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#F68B62]" />
                <span>
                  {readTimeText} {isFrench ? 'de lecture' : 'read'}
                </span>
              </div>
            )}
            {viewsCount > 0 && (
              <div className="inline-flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-[#F68B62]" />
                <span>
                  {viewsCount} {isFrench ? 'vues' : 'views'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Cover Image */}
        <div className="my-7 sm:my-9 rounded-3xl overflow-hidden bg-[#FCEFEA]/60 border border-stone-200/80 shadow-xs aspect-video flex items-center justify-center">
          {blog.image_url && !imgError ? (
            <img
              src={blog.image_url}
              alt={title}
              className="w-full h-full object-cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-[#F68B62]/70 gap-2">
              <BookOpen className="w-12 h-12" />
              <span className="text-xs font-bold uppercase tracking-wider">Soukday</span>
            </div>
          )}
        </div>

        {/* Article Body */}
        {bodyHtml && (
          <div
            className="api-html-content text-stone-800 text-[15px] sm:text-base leading-relaxed [&_a]:text-[#F68B62] [&_a]:font-semibold [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-[#F68B62] [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-stone-600 [&_blockquote]:my-5 [&_img]:rounded-2xl [&_img]:my-5 [&_img]:max-w-full"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(bodyHtml) }}
          />
        )}

        {/* Tags & Share Footer */}
        <div className="mt-10 border border-stone-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-stone-50 p-4 sm:p-5 rounded-2xl">
          <div className="flex items-center gap-2 flex-wrap">
            {tags.length > 0 && (
              <>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-stone-600 mr-1">
                  <Tag className="w-3.5 h-3.5 text-[#F68B62]" />
                  <span>{isFrench ? 'Mots-clés :' : 'Tags:'}</span>
                </span>
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full bg-white border border-stone-200 text-stone-700 text-xs font-semibold"
                  >
                    #{tag}
                  </span>
                ))}
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-stone-600 mr-1">
              <Share2 className="w-3.5 h-3.5 text-[#F68B62]" />
              <span>{isFrench ? 'Partager :' : 'Share:'}</span>
            </span>

            <button
              type="button"
              onClick={handleCopyLink}
              className="w-8 h-8 rounded-full bg-white border border-stone-200 hover:border-[#F68B62] text-stone-700 hover:text-[#F68B62] flex items-center justify-center transition-colors cursor-pointer"
              title={isFrench ? 'Copier le lien' : 'Copy link'}
              aria-label={isFrench ? 'Copier le lien' : 'Copy link'}
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#F68B62]" /> : <Link2 className="w-3.5 h-3.5" />}
            </button>

            <FacebookShareButton url={shareUrl} quote={title}>
              <FacebookIcon size={32} round />
            </FacebookShareButton>

            <LinkedinShareButton url={shareUrl} title={title}>
              <LinkedinIcon size={32} round />
            </LinkedinShareButton>

            <WhatsappShareButton url={shareUrl} title={title}>
              <WhatsappIcon size={32} round />
            </WhatsappShareButton>
          </div>
        </div>
      </article>

      {/* Related / Recent Articles */}
      <RecentBlogsSwiper recentBlogs={recentBlogs} />
    </div>
  );
};

export default BlogDetail;
