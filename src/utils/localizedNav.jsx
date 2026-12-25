// Drop-in replacements for next/link and next/router that keep URLs clean
// (matching soukday.ca's French canonical structure: /produit/<slug>/,
// /boutique/<slug>/). Default language is French (fr) and active module is
// Grocery (1), so we no longer pollute URLs with ?lang=fr&module=grocery.
import NextLink from "next/link";
import { useRouter as useNextRouter } from "next/router";

const preserveExplicitLang = (url, explicitLang) => {
  if (url == null || !explicitLang || String(explicitLang).toLowerCase() === "fr") {
    return url;
  }
  if (typeof url === "string") {
    if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("#")) {
      return url;
    }
    if (/[?&]lang=/.test(url)) return url;
    const [path, hash] = url.split("#");
    const sep = path.includes("?") ? "&" : "?";
    return `${path}${sep}lang=${explicitLang}${hash ? `#${hash}` : ""}`;
  }
  if (typeof url === "object") {
    if (url.query?.lang) return url;
    return {
      ...url,
      query: {
        ...(url.query || {}),
        lang: explicitLang,
      },
    };
  }
  return url;
};

export const LocalizedLink = ({ href, ...props }) => {
  const router = useNextRouter();
  const explicitLang = router?.query?.lang;
  return <NextLink href={preserveExplicitLang(href, explicitLang)} {...props} />;
};

export const useLocalizedRouter = () => {
  const router = useNextRouter();
  const explicitLang = router?.query?.lang;
  return {
    ...router,
    push: (url, as, options) =>
      router.push(preserveExplicitLang(url, explicitLang), as, options),
    replace: (url, as, options) =>
      router.replace(preserveExplicitLang(url, explicitLang), as, options),
  };
};
