const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {
  renderAboutPage,
  renderToolPage,
  renderHome,
  renderGuidePage,
  renderGuidesHub,
  renderPrivacyPage,
  renderNotFound,
  setAssetVersion,
  setSiteConfig,
} = require('./lib/render');
const { RELATED_TOOLS } = require('./lib/forms');

// Production origin. It appears in canonical and hreflang links, sitemap.xml,
// and robots.txt. Change it if the site moves to a custom domain.
const SITE_ORIGIN = 'https://moatool.com';
const SLUGS = [
  'loan-calculator',
  'date-diff',
  'date-add',
  'bmi',
  'severance',
  'char-count',
  'case-convert',
  'line-cleanup',
  'dedupe-lines',
  'hourly-wage',
  'korean-age',
  'discharge-date',
  'pyeong',
  'percent',
  'time-calculator',
  'unemployment-benefit',
  'take-home-pay',
  'annual-leave',
  'weekly-holiday-pay',
  'parental-leave-pay',
  'brokerage-fee',
  'car-tax',
  'military-savings',
  'ladder-game',
  'roulette',
  'special-characters',
  'keyboard-convert',
  'qr-code',
  'image-compress',
];
const LANGS = ['ko', 'en'];
const GUIDE_SLUGS = {
  ko: ['year-end-tax-settlement', 'severance', 'unemployment-benefit', 'annual-leave', 'loan-repayment-methods', 'weekly-holiday-pay', 'military-service-period', 'korean-age', 'bmi', 'char-count', 'parental-leave'],
  en: ['korea-take-home-pay', 'korean-severance-pay', 'korea-unemployment-benefits', 'korea-annual-leave', 'korea-weekly-holiday-pay', 'korean-age-explained', 'korean-bmi-categories'],
};

function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? listFiles(full) : [full];
    });
}

function assetVersion(rootDir) {
  const hash = crypto.createHash('sha256');
  for (const file of [...listFiles(path.join(rootDir, 'assets')), ...listFiles(path.join(rootDir, 'src', 'logic'))]) {
    hash.update(path.relative(rootDir, file));
    hash.update(fs.readFileSync(file));
  }
  return hash.digest('hex').slice(0, 8);
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function loadConfig(rootDir) {
  const file = path.join(rootDir, 'site.config.json');
  const config = fs.existsSync(file) ? readJson(file) : {};
  return {
    adsensePublisherId: config.adsensePublisherId || '',
    contactEmail: config.contactEmail || '',
    naverSiteVerification: config.naverSiteVerification || '',
    indexNowKey: config.indexNowKey || '',
  };
}

function validateConfig(config) {
  if (config.adsensePublisherId && !/^pub-\d{16}$/.test(config.adsensePublisherId)) {
    throw new Error('adsensePublisherId must look like pub-1234567890123456');
  }
  if (config.contactEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(config.contactEmail)) {
    throw new Error('contactEmail must be a valid email address');
  }
  if (config.naverSiteVerification && !/^[A-Za-z0-9_-]{10,100}$/.test(config.naverSiteVerification)) {
    throw new Error('naverSiteVerification must contain only letters, digits, "-" and "_"');
  }
  // IndexNow keys are 8 to 128 letters, digits, or dashes.
  if (config.indexNowKey && !/^[A-Za-z0-9-]{8,128}$/.test(config.indexNowKey)) {
    throw new Error('indexNowKey must be 8 to 128 letters, digits, or "-"');
  }
}

function writePage(outDir, relative, content) {
  const file = path.join(outDir, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
}

function toolPaths(slug) {
  return { paths: { ko: `/ko/${slug}/`, en: `/en/${slug}/` } };
}

function homePaths() {
  return { paths: { ko: '/ko/', en: '/en/' } };
}

// Latest `updated` date among pages, used for list pages such as the home and guides hub.
function newest(items) {
  return items.map((item) => item.updated).sort().pop();
}

function sitemapXml(origin, entries) {
  const urls = entries
    .map((entry) => {
      const links = LANGS.filter((lang) => entry.paths[lang])
        .map((lang) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${origin}${entry.paths[lang]}"/>`)
        .join('\n');
      return `  <url>
    <loc>${origin}${entry.paths[entry.lang]}</loc>
    <lastmod>${entry.lastmod}</lastmod>
${links}
  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
}

function xmlEscape(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// RSS 2.0 wants RFC 822 dates; guides only record a day, so use midnight in Korea.
function rfc822(ymd) {
  const date = new Date(`${ymd}T00:00:00Z`);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${days[date.getUTCDay()]}, ${day} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()} 00:00:00 +0900`;
}

function rssXml({ origin, lang, hub, guides }) {
  const newest = guides.map((guide) => guide.updated).sort().pop();
  const items = guides
    .map((guide) => {
      const link = `${origin}/${lang}/guides/${guide.slug}/`;
      return `    <item>
      <title>${xmlEscape(guide.h1)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <description>${xmlEscape(guide.description)}</description>
      <pubDate>${rfc822(guide.updated)}</pubDate>
    </item>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${xmlEscape(hub.title)}</title>
    <link>${origin}/${lang}/guides/</link>
    <description>${xmlEscape(hub.description)}</description>
    <language>${lang}</language>
    <lastBuildDate>${rfc822(newest)}</lastBuildDate>
${items}
  </channel>
</rss>
`;
}

function robotsTxt(origin) {
  return `User-agent: *
Allow: /

Sitemap: ${origin}/sitemap.xml
`;
}

function buildSite({ rootDir, outDir, origin = SITE_ORIGIN, config = loadConfig(rootDir) }) {
  validateConfig(config);
  setAssetVersion(assetVersion(rootDir));
  setSiteConfig({
    adsenseClient: config.adsensePublisherId ? `ca-${config.adsensePublisherId}` : null,
    contactEmail: config.contactEmail,
    naverVerification: config.naverSiteVerification,
  });
  const ui = {};
  const tools = {};
  const privacy = {};
  const about = {};
  const guideHub = {};
  const guides = {};
  const relatedByTool = {};
  // An English guide may name a Korean guide as its `pair`; paired guides link via hreflang.
  const guidePaths = { ko: {}, en: {} };
  for (const lang of LANGS) {
    const dir = path.join(rootDir, 'content', lang, 'guides');
    guideHub[lang] = readJson(path.join(dir, 'index.json'));
    guides[lang] = GUIDE_SLUGS[lang].map((slug) => readJson(path.join(dir, `${slug}.json`)));
    relatedByTool[lang] = {};
    for (const guide of guides[lang]) {
      relatedByTool[lang][guide.toolSlug] = { slug: guide.slug, title: guide.h1 };
      guidePaths[lang][guide.slug] = { [lang]: `/${lang}/guides/${guide.slug}/` };
    }
  }
  for (const guide of guides.en) {
    if (!guide.pair) continue;
    const paths = { ko: `/ko/guides/${guide.pair}/`, en: `/en/guides/${guide.slug}/` };
    guidePaths.en[guide.slug] = paths;
    guidePaths.ko[guide.pair] = paths;
  }
  for (const lang of LANGS) {
    ui[lang] = readJson(path.join(rootDir, 'content', 'ui', `${lang}.json`));
    privacy[lang] = readJson(path.join(rootDir, 'content', lang, 'privacy.json'));
    about[lang] = readJson(path.join(rootDir, 'content', lang, 'about.json'));
    tools[lang] = {};
    for (const slug of SLUGS) {
      tools[lang][slug] = readJson(path.join(rootDir, 'content', lang, `${slug}.json`));
    }
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  let pages = 0;
  const sitemapEntries = [];

  for (const lang of LANGS) {
    const home = homePaths();
    const html = renderHome({
      lang,
      ui: ui[lang],
      tools: Object.values(tools[lang]),
      alternates: home,
      origin,
      guides: guides[lang],
    });
    writePage(outDir, `${lang}/index.html`, html);
    pages += 1;
    sitemapEntries.push({ lang, paths: home.paths, lastmod: newest([...Object.values(tools[lang]), ...guides[lang]]) });
    // GitHub Pages cannot redirect on the server, and search robots treat a script
    // redirect as a warning, so the root serves the Korean home with /ko/ as canonical.
    if (lang === 'ko') {
      writePage(outDir, 'index.html', html);
      pages += 1;
    }
  }

  for (const lang of LANGS) {
    for (const slug of SLUGS) {
      const alternates = toolPaths(slug);
      writePage(
        outDir,
        `${lang}/${slug}/index.html`,
        renderToolPage({
          lang,
          tool: tools[lang][slug],
          ui: ui[lang],
          alternates,
          origin,
          relatedGuide: relatedByTool[lang][slug],
          relatedTools: (RELATED_TOOLS[slug] || []).map((other) => tools[lang][other]),
        })
      );
      pages += 1;
      sitemapEntries.push({ lang, paths: alternates.paths, lastmod: tools[lang][slug].updated });
    }
  }

  const hubPaths = { paths: { ko: '/ko/guides/', en: '/en/guides/' } };
  for (const lang of LANGS) {
    writePage(
      outDir,
      `${lang}/guides/index.html`,
      renderGuidesHub({ lang, hub: guideHub[lang], guides: guides[lang], ui: ui[lang], alternates: hubPaths, origin })
    );
    pages += 1;
    sitemapEntries.push({ lang, paths: hubPaths.paths, lastmod: newest(guides[lang]) });
  }

  for (const lang of LANGS) {
    for (const guide of guides[lang]) {
      const alternates = { paths: guidePaths[lang][guide.slug] };
      writePage(
        outDir,
        `${lang}/guides/${guide.slug}/index.html`,
        renderGuidePage({
          lang,
          guide,
          ui: ui[lang],
          alternates,
          origin,
          relatedTools: (RELATED_TOOLS[guide.toolSlug] || []).map((other) => tools[lang][other]),
        })
      );
      pages += 1;
      sitemapEntries.push({ lang, paths: alternates.paths, lastmod: guide.updated });
    }
  }

  const aboutPaths = { paths: { ko: '/ko/about/', en: '/en/about/' } };
  for (const lang of LANGS) {
    writePage(
      outDir,
      `${lang}/about/index.html`,
      renderAboutPage({ lang, page: about[lang], ui: ui[lang], alternates: aboutPaths, origin })
    );
    pages += 1;
    sitemapEntries.push({ lang, paths: aboutPaths.paths, lastmod: about[lang].updated });
  }

  const contactPaths = { paths: { ko: '/ko/contact/', en: '/en/contact/' } };
  for (const lang of LANGS) {
    const page = readJson(path.join(rootDir, 'content', lang, 'contact.json'));
    writePage(
      outDir,
      `${lang}/contact/index.html`,
      renderAboutPage({ lang, page, ui: ui[lang], alternates: contactPaths, origin, schemaType: 'ContactPage' })
    );
    pages += 1;
    sitemapEntries.push({ lang, paths: contactPaths.paths, lastmod: page.updated });
  }

  const termsPaths = { paths: { ko: '/ko/terms/', en: '/en/terms/' } };
  for (const lang of LANGS) {
    const page = readJson(path.join(rootDir, 'content', lang, 'terms.json'));
    writePage(
      outDir,
      `${lang}/terms/index.html`,
      renderAboutPage({ lang, page, ui: ui[lang], alternates: termsPaths, origin, schemaType: 'WebPage' })
    );
    pages += 1;
    sitemapEntries.push({ lang, paths: termsPaths.paths, lastmod: page.updated });
  }

  const privacyPaths = { paths: { ko: '/ko/privacy/', en: '/en/privacy/' } };
  for (const lang of LANGS) {
    writePage(
      outDir,
      `${lang}/privacy/index.html`,
      renderPrivacyPage({ lang, page: privacy[lang], ui: ui[lang], alternates: privacyPaths, origin })
    );
    pages += 1;
    sitemapEntries.push({ lang, paths: privacyPaths.paths, lastmod: privacy[lang].updated });
  }


  if (config.adsensePublisherId) {
    writePage(outDir, 'ads.txt', `google.com, ${config.adsensePublisherId}, DIRECT, f08c47fec0942fa0\n`);
  }
  // IndexNow proves site ownership with a key file at the root that contains the key.
  if (config.indexNowKey) {
    writePage(outDir, `${config.indexNowKey}.txt`, config.indexNowKey);
  }

  const assetsDir = path.join(rootDir, 'assets');
  if (fs.existsSync(assetsDir)) {
    fs.cpSync(assetsDir, path.join(outDir, 'assets'), { recursive: true });
  }
  fs.cpSync(path.join(rootDir, 'src', 'logic'), path.join(outDir, 'assets', 'logic'), { recursive: true });
  const faviconIco = path.join(rootDir, 'assets', 'favicon.ico');
  if (fs.existsSync(faviconIco)) {
    fs.copyFileSync(faviconIco, path.join(outDir, 'favicon.ico'));
  }

  const popular = ['hourly-wage', 'severance', 'loan-calculator', 'korean-age', 'discharge-date', 'char-count'];
  writePage(outDir, '404.html', renderNotFound({ ui, tools: popular.map((slug) => tools.ko[slug]) }));
  pages += 1;

  writePage(outDir, 'sitemap.xml', sitemapXml(origin, sitemapEntries));
  for (const lang of LANGS) {
    writePage(outDir, `${lang}/guides/rss.xml`, rssXml({ origin, lang, hub: guideHub[lang], guides: guides[lang] }));
  }
  writePage(outDir, 'robots.txt', robotsTxt(origin));

  return { pages };
}

module.exports = { buildSite, SITE_ORIGIN };

if (require.main === module) {
  const rootDir = path.join(__dirname, '..');
  const result = buildSite({ rootDir, outDir: path.join(rootDir, 'site') });
  console.log(`built ${result.pages} pages`);
}
