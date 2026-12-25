import React from "react";
import { useSelector } from "react-redux";
import { useRouter } from "next/router";
import Head from "next/head";
const MetaData = ({
  // Basic SEO
  title = process.env.NEXT_PUBLIC_META_TITLE,
  description = process.env.NEXT_PUBLIC_META_DESCRIPTION,
  keywords = process.env.NEXT_PUBLIC_META_KEYWORDS,
  author = process.env.NEXT_PUBLIC_WEB_NAME, // Using app name as author
  pageName = "", // To append to base URL

  // Open Graph / Facebook - Using same as basic meta for consistency
  ogTitle = title,
  ogDescription = description,
  ogImage = "/favicon.ico", // Using favicon as default OG image
  ogUrl = `${process.env.NEXT_PUBLIC_BASE_URL}${pageName}`,
  siteName = process.env.NEXT_PUBLIC_META_TITLE,

  // Twitter - Using same as OG for consistency
  twitterCard = "summary_large_image",
  twitterTitle = ogTitle,
  twitterDescription = ogDescription,
  twitterImage = ogImage,
  twitterSite = `@${process.env.NEXT_PUBLIC_META_TITLE}`,
  twitterCreator = `@${process.env.NEXT_PUBLIC_META_TITLE}`,

  // Additional SEO — defaults to the actual page URL (self-referencing) below.
  canonicalUrl,
  robots = "index, follow",
  themeColor = "#000000",

  // Structured Data
  structuredData = null,

  // PWA
  manifestUrl = "/manifest.json",
  appleTouchIcon = "/favicon.ico",
  favicon,
}) => {
  const setting = useSelector((state) => state.Setting.setting);
  const selectedLanguage = useSelector((state) => state.Language.selectedLanguage);
  const language = (selectedLanguage?.code || "fr").toLowerCase();
  const router = useRouter();

  // Self-referencing canonical = actual resolved URL (never emit literal [slug] / [...slug]).
  const rawAsPath = (router?.asPath || pageName || "/").split("#")[0];
  const isDynamicPlaceholder = /\[[^\]]+\]/.test(rawAsPath);
  const safePath = isDynamicPlaceholder ? "" : rawAsPath;
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://new.soukday.ca").replace(/\/$/, "");
  const hasBadUrl = (u) => !u || /\[[^\]]+\]|\/undefined(?:\/|$|\?)/.test(u);
  const cleanOgUrl = !hasBadUrl(ogUrl) ? ogUrl : `${baseUrl}${safePath || "/"}`;
  const resolvedCanonical = !hasBadUrl(canonicalUrl)
    ? canonicalUrl
    : `${baseUrl}${safePath || "/"}`;

  let finalFavicon =
    favicon == "" || favicon == undefined ? setting?.favicon : favicon;

  return (
    <Head>
      {/* Basic SEO */}
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content={author} />
      <meta name="robots" content={robots} />
      <meta name="language" content={language} />
      <meta
        name="viewport"
        content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
      />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content="website" />
      <meta property="og:title" content={ogTitle} />
      <meta property="og:description" content={ogDescription} />
      <meta property="og:image" content={ogImage} />

      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:url" content={cleanOgUrl} />
      <meta property="og:site_name" content={siteName} />
      <meta property="og:locale" content={language === "en" ? "en_CA" : "fr_CA"} />

      {/* Twitter */}
      <meta name="twitter:card" content={twitterCard} />
      <meta name="twitter:title" content={twitterTitle} />
      <meta name="twitter:description" content={twitterDescription} />
      <meta name="twitter:image" content={twitterImage} />
      <meta name="twitter:site" content={twitterSite} />
      <meta name="twitter:creator" content={twitterCreator} />

      {/* Canonical URL */}
      <link rel="canonical" href={resolvedCanonical} />

      {/* Theme Color */}
      <meta name="theme-color" content={themeColor} />

      {/* PWA */}
      {/* <link rel="manifest" href={manifestUrl} />
      <link rel="apple-touch-icon" href={appleTouchIcon} /> */}

      <link rel="icon" type="image/png" href={finalFavicon ? finalFavicon : "/favicon.png"} />
      <link rel="shortcut icon" href={finalFavicon ? finalFavicon : "/favicon.png"} />
      <link rel="apple-touch-icon" href="/favicon.png" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      <meta name="apple-mobile-web-app-title" content={title} />
      <meta name="format-detection" content="telephone=no" />
      <meta name="mobile-web-app-capable" content="yes" />

      {/* Structured Data */}
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: String(structuredData).replace(/</g, "\\u003c"),
          }}
          key="structured-data"
        />
      )}
    </Head>
  );
};

export default MetaData;
