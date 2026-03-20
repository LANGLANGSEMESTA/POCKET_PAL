import { useEffect } from 'react';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: string;
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
  noindex?: boolean;
}

export function SEOHead({
  title,
  description,
  keywords,
  image = 'https://csca-platform.com/og-image.jpg',
  url = 'https://csca-platform.com/',
  type = 'website',
  author,
  publishedTime,
  modifiedTime,
  noindex = false
}: SEOProps) {
  useEffect(() => {
    if (title) {
      document.title = `${title} | CSCA Platform`;
    }

    const updateMetaTag = (name: string, content: string, property?: boolean) => {
      const selector = property ? `meta[property="${name}"]` : `meta[name="${name}"]`;
      let element = document.querySelector(selector);

      if (!element) {
        element = document.createElement('meta');
        if (property) {
          element.setAttribute('property', name);
        } else {
          element.setAttribute('name', name);
        }
        document.head.appendChild(element);
      }

      element.setAttribute('content', content);
    };

    if (description) {
      updateMetaTag('description', description);
      updateMetaTag('og:description', description, true);
      updateMetaTag('twitter:description', description);
    }

    if (keywords) {
      updateMetaTag('keywords', keywords);
    }

    if (title) {
      updateMetaTag('og:title', `${title} | CSCA Platform`, true);
      updateMetaTag('twitter:title', `${title} | CSCA Platform`);
    }

    if (image) {
      updateMetaTag('og:image', image, true);
      updateMetaTag('twitter:image', image);
    }

    if (url) {
      updateMetaTag('og:url', url, true);
      updateMetaTag('twitter:url', url);

      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', url);
    }

    if (type) {
      updateMetaTag('og:type', type, true);
    }

    if (author) {
      updateMetaTag('author', author);
      updateMetaTag('article:author', author, true);
    }

    if (publishedTime) {
      updateMetaTag('article:published_time', publishedTime, true);
    }

    if (modifiedTime) {
      updateMetaTag('article:modified_time', modifiedTime, true);
    }

    if (noindex) {
      updateMetaTag('robots', 'noindex, nofollow');
    } else {
      updateMetaTag('robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    }
  }, [title, description, keywords, image, url, type, author, publishedTime, modifiedTime, noindex]);

  return null;
}
