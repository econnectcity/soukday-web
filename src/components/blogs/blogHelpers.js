export function getTranslatedField(item, field, fallback = '') {
  if (!item) return fallback;
  const tr = item.translations;
  if (Array.isArray(tr) && tr.length > 0) {
    const val = tr[0]?.[field];
    if (typeof val === 'string' && val.trim() !== '') return val.trim();
  } else if (tr && typeof tr === 'object') {
    const val = tr[field];
    if (typeof val === 'string' && val.trim() !== '') return val.trim();
  }
  const baseVal = item[field];
  if (typeof baseVal === 'string' && baseVal.trim() !== '') return baseVal.trim();
  return fallback;
}

export function getBlogTitle(blog, isFrench = true) {
  return getTranslatedField(blog, 'title', isFrench ? 'Article Soukday' : 'Soukday Article');
}

export function getBlogShortDescription(blog) {
  return getTranslatedField(blog, 'short_description', '');
}

export function getBlogDescription(blog) {
  return getTranslatedField(blog, 'description', '');
}

export function getBlogCategoryName(category, isFrench = true) {
  if (!category) return isFrench ? 'Actualités' : 'Journal';
  return getTranslatedField(category, 'name', isFrench ? 'Actualités' : 'Journal');
}

export function stripHtml(html = '') {
  if (!html || typeof html !== 'string') return '';
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatBlogDate(dateValue, isFrench = true) {
  if (!dateValue) return '';
  const raw = String(dateValue).trim();
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    // Already formatted by backend helper (e.g. "25-12-2026 04:12 PM")
    return raw.split(' ')[0] || raw;
  }
  try {
    return parsed.toLocaleDateString(isFrench ? 'fr-CA' : 'en-CA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch (e) {
    return raw;
  }
}

export function formatReadTime(readTime, isFrench = true) {
  if (!readTime) return '';
  const str = String(readTime).trim();
  if (!str || str === 'undefined' || str === 'null') return '';
  if (isFrench) {
    return str
      .replace(/\bhours\b/gi, 'heures')
      .replace(/\bhour\b/gi, 'heure')
      .replace(/\bmins\b/gi, 'min');
  }
  return str;
}
