#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const INDEX_PATH = path.join(DIST, 'index.html');
const seoRoutes = JSON.parse(readFileSync(path.join(ROOT, 'src/seo/routes.json'), 'utf8'));
const env = loadEnv('production', ROOT, 'VITE_');
const API_BASE_URL = (env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const escapeXml = (value = '') =>
  escapeHtml(value).replace(/&#39;/g, '&apos;');

const jsonForHtml = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

const trimDescription = (value, fallback) => {
  const normalized = String(value || fallback).replace(/\s+/g, ' ').trim();
  return normalized.length <= 160 ? normalized : `${normalized.slice(0, 157).trimEnd()}...`;
};

const absoluteUrl = (value, fallback) => {
  if (!value) return fallback;
  try {
    const url = new URL(value, `${seoRoutes.siteUrl}/`);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : fallback;
  } catch {
    return fallback;
  }
};

const setMeta = (html, attribute, key, content) => {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matcher = new RegExp(
    `<meta\\b(?=[^>]*\\b${attribute}\\s*=\\s*["']${escapedKey}["'])[^>]*>`,
    'i',
  );
  const tag = `<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`;
  if (matcher.test(html)) return html.replace(matcher, () => tag);
  return html.replace('</head>', `    ${tag}\n  </head>`);
};

const setCanonical = (html, url) => {
  const matcher = /<link\b(?=[^>]*\brel\s*=\s*["']canonical["'])[^>]*>/i;
  const tag = `<link rel="canonical" href="${escapeHtml(url)}" />`;
  if (matcher.test(html)) return html.replace(matcher, () => tag);
  return html.replace('</head>', `    ${tag}\n  </head>`);
};

const renderFallback = (heading, content, links = []) => {
  const linkMarkup = links.length
    ? `<nav aria-label="Related pages"><ul>${links
        .map(({ href, label }) => `<li><a href="${escapeHtml(href)}">${escapeHtml(label)}</a></li>`)
        .join('')}</ul></nav>`
    : '';
  return `<main class="seo-fallback"><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(content)}</p>${linkMarkup}</main>`;
};

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: seoRoutes.siteName,
  url: `${seoRoutes.siteUrl}/`,
  logo: `${seoRoutes.siteUrl}/logo.svg`,
  description: seoRoutes.organizationDescription,
};

const renderDocument = (template, { path: routePath, title, description, content, image, robots, schema }) => {
  const canonical = `${seoRoutes.siteUrl}${routePath}`;
  let html = template.replace(
    /<script\b(?=[^>]*\bdata-seo-schema)[^>]*>[\s\S]*?<\/script>/gi,
    '',
  ).replace(
    /<title\b[^>]*>[\s\S]*?<\/title>/i,
    () => `<title>${escapeHtml(title)}</title>`,
  );
  html = setMeta(html, 'name', 'description', description);
  html = setMeta(html, 'name', 'robots', robots);
  html = setMeta(html, 'property', 'og:title', title);
  html = setMeta(html, 'property', 'og:description', description);
  html = setMeta(html, 'property', 'og:type', 'website');
  html = setMeta(html, 'property', 'og:site_name', seoRoutes.siteName);
  html = setMeta(html, 'property', 'og:url', canonical);
  html = setMeta(html, 'property', 'og:image', image);
  html = setMeta(html, 'name', 'twitter:card', 'summary_large_image');
  html = setMeta(html, 'name', 'twitter:title', title);
  html = setMeta(html, 'name', 'twitter:description', description);
  html = setMeta(html, 'name', 'twitter:image', image);
  html = setCanonical(html, canonical);
  let rootInjected = false;
  html = html.replace(/<div id="root">[\s\S]*?<\/div>/i, () => {
    rootInjected = true;
    return `<div id="root">${content}</div>`;
  });
  if (!rootInjected) {
    throw new Error(`Could not inject prerendered content for ${routePath}`);
  }

  const schemaTag = `<script type="application/ld+json" data-seo-schema>${jsonForHtml(schema)}</script>`;
  html = html.replace('</head>', () => `    ${schemaTag}\n  </head>`);
  return html;
};

const writeRoute = async (template, page) => {
  const routePath = page.path === '/' ? '' : page.path.replace(/^\/+|\/+$/g, '');
  const outputDirectory = path.resolve(DIST, routePath);
  if (outputDirectory !== DIST && !outputDirectory.startsWith(`${DIST}${path.sep}`)) {
    throw new Error(`Unsafe SEO route path: ${page.path}`);
  }
  await mkdir(outputDirectory, { recursive: true });
  const outputPath = path.join(outputDirectory, 'index.html');
  const html = renderDocument(template, page);
  await writeFile(outputPath, html, 'utf8');
};

const fetchPublishedCourses = async () => {
  let endpoint;
  try {
    endpoint = new URL(`${API_BASE_URL}/public/courses`);
  } catch (error) {
    throw new Error(`VITE_API_URL must be an absolute URL (${error.message})`);
  }

  let response;
  try {
    response = await fetch(endpoint);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    console.warn(
      `Published course API is unavailable at ${endpoint.origin}; continuing without course-specific SEO pages. ` +
      'Start the API or set VITE_API_URL during the build to include published courses in the sitemap.',
    );
    return [];
  }
  if (!response.ok) {
    throw new Error(`Published course request failed with HTTP ${response.status}`);
  }

  const payload = await response.json();
  if (!Array.isArray(payload?.data)) {
    throw new Error('Published course API returned an invalid response');
  }

  const seenSlugs = new Set();
  return payload.data.map((course) => {
    if (
      typeof course?.title !== 'string' ||
      typeof course?.slug !== 'string' ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(course.slug)
    ) {
      throw new Error('Published course API returned a course with an invalid title or slug');
    }
    if (seenSlugs.has(course.slug)) {
      throw new Error(`Published course API returned duplicate slug "${course.slug}"`);
    }
    seenSlugs.add(course.slug);
    return course;
  });
};

const courseFallback = (course) => {
  const details = [
    course.shortDescription,
    course.description,
    course.durationWeeks ? `Course duration: ${course.durationWeeks} weeks.` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const sections = [
    `<h1>${escapeHtml(course.title)}</h1>`,
    course.shortDescription ? `<p>${escapeHtml(course.shortDescription)}</p>` : '',
    course.description ? `<p>${escapeHtml(course.description)}</p>` : '',
    course.durationWeeks ? `<p>Course duration: ${escapeHtml(course.durationWeeks)} weeks.</p>` : '',
    course.requirements?.length
      ? `<h2>Requirements</h2><ul>${course.requirements.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
      : '',
    course.outcomes?.length
      ? `<h2>Learning outcomes</h2><ul>${course.outcomes.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
      : '',
    '<p><a href="/courses">Browse all courses</a></p>',
  ];
  return {
    heading: course.title,
    description: trimDescription(details, `Explore the ${course.title} course at GISKILL Ventures.`),
    content: `<main>${sections.join('')}</main>`,
  };
};

const main = async () => {
  const template = await readFile(INDEX_PATH, 'utf8');
  if (!template.includes('id="root"')) {
    throw new Error('Built index.html does not contain the application root');
  }

  const courses = await fetchPublishedCourses();
  const fallbackImage = `${seoRoutes.siteUrl}/og-image.png`;
  const sitemapPaths = [];

  for (const page of seoRoutes.pages) {
    let content;
    if (page.path === '/courses') {
      const cards = courses
        .map((course) => {
          const description = course.shortDescription || course.description || '';
          return `<li><a href="/courses/${encodeURIComponent(course.slug)}">${escapeHtml(course.title)}</a>${description ? ` - ${escapeHtml(description)}` : ''}</li>`;
        })
        .join('');
      content = `<main><h1>${escapeHtml(page.heading)}</h1><p>${escapeHtml(page.content)}</p>${cards ? `<h2>Published courses</h2><ul>${cards}</ul>` : ''}</main>`;
    } else {
      content = renderFallback(page.heading, page.content);
    }

    await writeRoute(template, {
      ...page,
      content,
      image: fallbackImage,
      robots: 'index, follow',
      schema: organizationSchema,
    });
    sitemapPaths.push(page.path);
  }

  for (const course of courses) {
    const routePath = `/courses/${course.slug}`;
    const fallback = courseFallback(course);
    const title = `${course.title} Training Course | GISKILL Ventures`;
    const image = absoluteUrl(course.thumbnailUrl, fallbackImage);
    const courseSchema = {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: course.title,
      description: fallback.description,
      url: `${seoRoutes.siteUrl}${routePath}`,
      provider: {
        '@type': 'EducationalOrganization',
        name: seoRoutes.siteName,
        sameAs: `${seoRoutes.siteUrl}/`,
      },
    };

    await writeRoute(template, {
      path: routePath,
      title,
      description: fallback.description,
      content: fallback.content,
      image,
      robots: 'index, follow',
      schema: [organizationSchema, courseSchema],
    });
    sitemapPaths.push(routePath);
  }

  const noindexRoutes = [
    ...seoRoutes.noindexRoutes,
    ...seoRoutes.noindexPrefixes.flatMap((prefix) =>
      ['terms', 'privacy', 'refund', 'cookie'].map((type) => `${prefix}${type}`),
    ),
  ];
  for (const routePath of noindexRoutes) {
    const heading = routePath.split('/').filter(Boolean).pop()?.replace(/-/g, ' ') || 'Page';
    const title = seoRoutes.noindexTitles?.[routePath]
      || `${heading.replace(/\b\w/g, (letter) => letter.toUpperCase())} | GISKILL Ventures`;
    await writeRoute(template, {
      path: routePath,
      title,
      description: 'This page is available on the GISKILL Ventures website.',
      content: renderFallback(title, 'Continue browsing the GISKILL Ventures website.', [
        { href: '/', label: 'Home' },
      ]),
      image: fallbackImage,
      robots: 'noindex, follow',
      schema: organizationSchema,
    });
  }

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapPaths
    .map((routePath) => `  <url><loc>${escapeXml(`${seoRoutes.siteUrl}${routePath}`)}</loc></url>`)
    .join('\n')}\n</urlset>\n`;
  await writeFile(path.join(DIST, 'sitemap.xml'), sitemap, 'utf8');

  console.log(`Generated SEO HTML for ${seoRoutes.pages.length + courses.length} indexable routes.`);
  console.log(`Generated sitemap.xml with ${sitemapPaths.length} URLs.`);
  console.log(`Generated noindex HTML for ${noindexRoutes.length} utility routes.`);
};

main().catch((error) => {
  console.error('SEO generation failed:', error);
  process.exitCode = 1;
});
