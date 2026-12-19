import { useEffect } from 'react';

export function SeoHead({ title, description, canonicalPath, ogImage, jsonLd }) {
  useEffect(() => {
    const fullTitle = title ? `${title} | KalaVastra` : 'KalaVastra | Handcrafted Indian Heritage Sarees';
    document.title = fullTitle;

    const setMeta = (selector, attr, value) => {
      if (!value) return;
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement('meta');
        const [k, v] = attr;
        el.setAttribute(k, v);
        document.head.appendChild(el);
      }
      el.setAttribute('content', value);
    };

    if (description) {
      setMeta('meta[name="description"]', ['name', 'description'], description);
      setMeta('meta[property="og:description"]', ['property', 'og:description'], description);
    }
    setMeta('meta[property="og:title"]', ['property', 'og:title'], fullTitle);
    if (ogImage) {
      setMeta('meta[property="og:image"]', ['property', 'og:image'], ogImage);
    }

    if (canonicalPath) {
      let link = document.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        document.head.appendChild(link);
      }
      link.setAttribute('href', `${window.location.origin}${canonicalPath}`);
    }

    const scriptId = 'kv-json-ld';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();
    if (jsonLd) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      const s = document.getElementById(scriptId);
      if (s) s.remove();
    };
  }, [title, description, canonicalPath, ogImage, jsonLd]);

  return null;
}
