import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { fetchCourseBySlug } from '@/api/public/courses';
import { QUERY_KEYS } from '@/utils/constants';
import type { PublicCourse } from '@/types/public';
import seoRoutes from '@/seo/routes.json';

const SITE_URL = seoRoutes.siteUrl;
const FALLBACK_IMAGE = `${SITE_URL}/og-image.png`;
const NOINDEX_TITLES: Record<string, string> = seoRoutes.noindexTitles;
const PRIVATE_AREAS = [
  {
    prefix: '/school',
    title: 'Admin Portal | GISKILL Ventures',
    description: 'Secure administration portal for GISKILL Ventures.',
  },
  {
    prefix: '/teacher',
    title: 'Trainer Portal | GISKILL Ventures',
    description: 'Secure trainer portal for GISKILL Ventures.',
  },
  {
    prefix: '/trainee',
    title: 'Trainee Portal | GISKILL Ventures',
    description: 'Secure trainee portal for GISKILL Ventures.',
  },
  {
    prefix: '/career',
    title: 'Career Portal | GISKILL Ventures',
    description: 'Secure Career Portal for GISKILL Ventures applicants.',
  },
];

const setMeta = (attribute: 'name' | 'property', key: string, value: string) => {
  const existing = Array.from(document.head.querySelectorAll('meta')).find(
    (meta) => meta.getAttribute(attribute) === key,
  );
  const element = existing || document.createElement('meta');
  element.setAttribute(attribute, key);
  element.setAttribute('content', value);
  if (!existing) document.head.appendChild(element);
};

const setCanonical = (path: string) => {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = `${SITE_URL}${path}`;
};

const setSchema = (schema: Record<string, unknown>[]) => {
  let script = document.head.querySelector<HTMLScriptElement>('script[data-seo-schema]');
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.seoSchema = 'true';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(schema).replace(/</g, '\\u003c');
};

const courseDescription = (course: PublicCourse) => {
  const source = course.shortDescription || course.description;
  const normalized = source.replace(/\s+/g, ' ').trim();
  if (normalized.length <= 160) return normalized;
  return `${normalized.slice(0, 157).trimEnd()}...`;
};

const courseImage = (thumbnailUrl: string) => {
  try {
    const url = new URL(thumbnailUrl, `${SITE_URL}/`);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : FALLBACK_IMAGE;
  } catch {
    return FALLBACK_IMAGE;
  }
};

const getCourseSlug = (pathname: string) => {
  const match = pathname.match(/^\/courses\/([^/]+)\/?$/);
  if (!match) return null;

  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
};

const isPublicLiveSessionPath = (pathname: string) =>
  /^\/services\/live-sessions\/[^/]+\/?$/.test(pathname);

export default function SeoManager() {
  const { pathname } = useLocation();
  const courseSlug = getCourseSlug(pathname);
  const { data: course, isError } = useQuery({
    queryKey: [...QUERY_KEYS.COURSES, courseSlug],
    queryFn: () => {
      if (!courseSlug) throw new Error('Course slug is required');
      return fetchCourseBySlug(courseSlug);
    },
    enabled: Boolean(courseSlug),
    staleTime: 5 * 60_000,
    retry: false,
  });

  useEffect(() => {
    const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const page = seoRoutes.pages.find((entry) => entry.path === normalizedPath);
    const privateArea = PRIVATE_AREAS.find(
      ({ prefix }) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`),
    );
    const isKnownNoindex =
      seoRoutes.noindexRoutes.includes(normalizedPath) ||
      seoRoutes.noindexPrefixes.some((prefix) => normalizedPath.startsWith(prefix)) ||
      Boolean(privateArea);
    const isCoursePath = Boolean(courseSlug);
    const isLiveSessionPath = isPublicLiveSessionPath(normalizedPath);
    const isUnknownPath = !page && !isCoursePath && !isKnownNoindex && !isLiveSessionPath;

    let title = page?.title || NOINDEX_TITLES[normalizedPath] || privateArea?.title || 'GISKILL Ventures';
    let description = page?.description || privateArea?.description || seoRoutes.organizationDescription;
    let image = FALLBACK_IMAGE;
    let robots = page || (isCoursePath && !isError) ? 'index, follow' : 'noindex, follow';
    const schemas: Record<string, unknown>[] = [
      {
        '@context': 'https://schema.org',
        '@type': 'EducationalOrganization',
        name: seoRoutes.siteName,
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/logo.svg`,
        description: seoRoutes.organizationDescription,
      },
    ];

    if (isLiveSessionPath) {
      title = 'Service Live Session | GISKILL Ventures';
      description = 'Join your scheduled service live session.';
      robots = 'noindex, follow';
    } else if (isCoursePath) {
      title = course
        ? `${course.title} Training Course | GISKILL Ventures`
        : 'Course | GISKILL Ventures';
      description = course
        ? courseDescription(course)
        : 'Explore practical training courses from GISKILL Ventures.';
      robots = isError ? 'noindex, follow' : 'index, follow';

      if (course) {
        image = courseImage(course.thumbnailUrl);
        schemas.push({
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: course.title,
          description: courseDescription(course),
          url: `${SITE_URL}${normalizedPath}`,
          provider: {
            '@type': 'EducationalOrganization',
            name: seoRoutes.siteName,
            sameAs: `${SITE_URL}/`,
          },
        });
      }
    } else if (isUnknownPath) {
      title = 'Page not found | GISKILL Ventures';
      description = 'The page you requested could not be found.';
      robots = 'noindex, follow';
    }

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', robots);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:site_name', seoRoutes.siteName);
    setMeta('property', 'og:url', `${SITE_URL}${normalizedPath}`);
    setMeta('property', 'og:image', image);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', image);
    setCanonical(normalizedPath);
    setSchema(schemas);
  }, [course, courseSlug, isError, pathname]);

  return null;
}
