const { TOOL_FORMS, CALC_SLUGS, TEXT_SLUGS, HOME_GROUPS, POPULAR } = require('./forms');
const { TOOL_ICONS, icon } = require('./icons');
const { CHAR_GROUPS } = require('./charsets');
const { takeHomePay } = require('../../src/logic/salary');
const { dischargeDate, koreanAge, milestones } = require('../../src/logic/date');
const { severancePeriod, severancePay, unemploymentBenefit, weeklyHolidayPay, parentalLeavePay } = require('../../src/logic/finance');
const { brokerageFee, carTax, militarySavings } = require('../../src/logic/living');
const { hoursToDays } = require('../../src/logic/units');

function categoryOf(slug) {
  return CALC_SLUGS.includes(slug) ? 'calc' : 'text';
}

const LOGIC_FILE = {
  'loan-calculator': 'finance',
  severance: 'finance',
  'date-diff': 'date',
  'date-add': 'date',
  'hourly-wage': 'finance',
  'unemployment-benefit': 'finance',
  'take-home-pay': 'salary',
  'annual-leave': 'date',
  'korean-age': 'date',
  'discharge-date': 'date',
  pyeong: 'units',
  percent: 'units',
  'time-calculator': 'units',
  bmi: 'health',
  'char-count': 'text',
  'case-convert': 'text',
  'line-cleanup': 'text',
  'weekly-holiday-pay': 'finance',
  'parental-leave-pay': 'finance',
  'brokerage-fee': 'living',
  'car-tax': 'living',
  'military-savings': 'living',
  'dedupe-lines': 'text',
  'special-characters': 'text',
  'keyboard-convert': 'text',
  'ladder-game': 'tools',
  roulette: 'tools',
  'image-compress': 'tools',
  'qr-code': 'qr',
};

let assetVersion = 'dev';
let siteConfig = { adsenseClient: null, contactEmail: null, naverVerification: null };

function setAssetVersion(version) {
  assetVersion = version;
}

function setSiteConfig(config) {
  siteConfig = {
    adsenseClient: config.adsenseClient || null,
    contactEmail: config.contactEmail || null,
    naverVerification: config.naverVerification || null,
  };
}

// Pretendard (OFL) from jsDelivr. The dynamic subset downloads only the glyphs a page
// uses, and the stylesheet loads without blocking the first paint.
const FONT_CSS = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

function fontTags() {
  return `  <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
  <link rel="preload" as="style" href="${FONT_CSS}">
  <link rel="stylesheet" href="${FONT_CSS}" media="print" onload="this.media='all'">
  <noscript><link rel="stylesheet" href="${FONT_CSS}"></noscript>`;
}

function iconTags() {
  return `
  <link rel="icon" href="${asset('/assets/favicon.svg')}" type="image/svg+xml">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="apple-touch-icon" href="${asset('/assets/apple-touch-icon.png')}">`;
}

function verificationTag() {
  if (!siteConfig.naverVerification) return '';
  return `\n  <meta name="naver-site-verification" content="${escapeHtml(siteConfig.naverVerification)}" />`;
}

function adsenseTag() {
  if (!siteConfig.adsenseClient) return '';
  return `\n  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${siteConfig.adsenseClient}" crossorigin="anonymous"></script>`;
}

function asset(url) {
  return `${url}?v=${assetVersion}`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function paragraphs(text) {
  return text
    .split('\n\n')
    .map((part) => `<p>${escapeHtml(part)}</p>`)
    .join('\n');
}

// Open Graph tags drive link previews in KakaoTalk, Naver, and social apps.
function openGraphTags({ lang, title, description, url, origin, siteName, type }) {
  return `
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="${escapeHtml(siteName)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(url)}">
  <meta property="og:image" content="${escapeHtml(origin)}/assets/og-${lang}.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="${lang === 'ko' ? 'ko_KR' : 'en_US'}">
  <meta name="twitter:card" content="summary_large_image">`;
}

function rssTag(rss) {
  if (!rss) return '';
  return `
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(rss.title)}" href="${escapeHtml(rss.url)}">`;
}

function rssLink(lang, ui, origin) {
  return { title: `${ui.siteName} ${ui.guidesHeading}`, url: `${origin}/${lang}/guides/rss.xml` };
}

// Schema.org JSON-LD. "<" is escaped so page text can never close the script tag.
function jsonLdTag(data) {
  if (!data) return '';
  return `
  <script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

// Google shows the WebSite name as the site name in Korean results.
// The operator writes under a pen name, shown in guide bylines and as the Article author.
const OPERATOR = { ko: '툴지기', en: 'Toolkeeper' };

function operatorNode(origin, lang) {
  return {
    '@type': 'Person',
    '@id': `${origin}/#operator`,
    name: OPERATOR[lang],
    alternateName: OPERATOR[lang === 'ko' ? 'en' : 'ko'],
    url: `${origin}/${lang}/about/`,
    sameAs: BRAND.sameAs,
    worksFor: { '@id': `${origin}/#organization` },
  };
}

const BRAND = {
  name: '모아툴',
  alternateName: ['moatool', 'moatool.com'],
  description: '모아툴(moatool.com)은 연봉 실수령액, 날짜, 만 나이 같은 생활 계산기와 공식 자료를 바탕으로 쓴 가이드를 무료로 제공하는 사이트입니다.',
  sameAs: ['https://blog.naver.com/dcvok'],
};

function organizationNode(origin) {
  return {
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: BRAND.name,
    alternateName: BRAND.alternateName,
    description: BRAND.description,
    url: `${origin}/`,
    logo: `${origin}/assets/apple-touch-icon.png`,
    sameAs: BRAND.sameAs,
  };
}

function breadcrumbNode(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, item], index) => ({ '@type': 'ListItem', position: index + 1, name, item })),
  };
}

function graph(nodes) {
  return { '@context': 'https://schema.org', '@graph': nodes };
}

function head({ lang, title, description, origin, alternates, siteName, type = 'website', rss, jsonLd }) {
  const hreflangs = ['ko', 'en']
    .filter((code) => alternates[code])
    .map((code) => `<link rel="alternate" hreflang="${code}" href="${escapeHtml(origin + alternates[code])}">`)
    .join('\n    ');
  const url = origin + alternates[lang];
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">${verificationTag()}
${fontTags()}
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${escapeHtml(url)}">
    ${hreflangs}
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(origin + (alternates.ko || alternates[lang]))}">${openGraphTags({ lang, title, description, url, origin, siteName, type })}${rssTag(rss)}${jsonLdTag(jsonLd)}
  <link rel="stylesheet" href="${asset('/assets/style.css')}">${iconTags()}${adsenseTag()}
</head>`;
}

function header({ lang, ui, alternates, fallback }) {
  const other = lang === 'ko' ? 'en' : 'ko';
  const links = [[`/${lang}/`, ui.navTools]];
  links.push([`/${lang}/guides/`, ui.navGuides]);
  links.push([`/${lang}/about/`, ui.navAbout]);
  const nav = links.map(([href, label]) => `<a href="${href}">${escapeHtml(label)}</a>`).join('');
  return `<header class="site-header">
  <a class="site-name" href="/${lang}/">${escapeHtml(ui.siteName)}</a>
  <nav class="site-nav" aria-label="${escapeHtml(ui.navLabel)}">${nav}</nav>
  <a class="lang-switch" href="${alternates[other] || fallback || `/${other}/`}" hreflang="${other}" lang="${other}">${escapeHtml(ui.languageSwitch)}</a>
</header>`;
}

function footer(ui, lang) {
  const text = siteConfig.adsenseClient ? `${ui.footer} ${ui.footerAds}` : ui.footer;
  return `<footer class="site-footer">
  <p>${escapeHtml(text)}</p>
  <p><a href="/${lang}/guides/">${escapeHtml(ui.guidesLink)}</a> · <a href="/${lang}/about/">${escapeHtml(ui.aboutLink)}</a> · <a href="/${lang}/contact/">${escapeHtml(ui.contactLink)}</a> · <a href="/${lang}/privacy/">${escapeHtml(ui.privacyLink)}</a> · <a href="/${lang}/terms/">${escapeHtml(ui.termsLink)}</a></p>
</footer>`;
}

function renderField(field, labels) {
  const label = escapeHtml(labels[field.labelKey]);
  if (field.type === 'checkbox') {
    return `<div class="field field-check">
  <input id="${field.id}" name="${field.id}" type="checkbox"${field.checked ? ' checked' : ''}>
  <label for="${field.id}">${label}</label>
</div>`;
  }
  if (field.type === 'select') {
    const options = field.options
      .map((option) => `<option value="${option.value}"${option.value === field.value ? ' selected' : ''}>${escapeHtml(labels[option.labelKey])}</option>`)
      .join('');
    return `<div class="field">
  <label for="${field.id}">${label}</label>
  <select id="${field.id}" name="${field.id}">${options}</select>
</div>`;
  }
  if (field.type === 'textarea') {
    // Example text can differ by language (valueKey), so it is read from the page labels.
    const value = field.valueKey ? labels[field.valueKey] : field.value || '';
    return `<div class="field">
  <label for="${field.id}">${label}</label>
  <textarea id="${field.id}" name="${field.id}" rows="${field.rows || 8}"${field.example ? ' data-example' : ''}>${escapeHtml(value)}</textarea>
</div>`;
  }
  if (field.type === 'file') {
    return `<div class="field field-file">
  <label for="${field.id}">${label}</label>
  <input id="${field.id}" name="${field.id}" type="file" accept="${escapeHtml(field.accept)}">
</div>`;
  }
  const unit = field.unitKey ? `<span class="unit">${escapeHtml(labels[field.unitKey])}</span>` : '';
  const inputmode = field.inputmode ? ` inputmode="${field.inputmode}"` : '';
  const type = field.type === 'date' ? 'date' : 'text';
  return `<div class="field">
  <label for="${field.id}">${label}</label>
  <div class="field-row">
    <input id="${field.id}" name="${field.id}" type="${type}"${inputmode}${field.value ? ` value="${escapeHtml(field.value)}"` : ''}${field.noShare ? ' data-no-share' : ''}${field.example ? ' data-example' : ''}>
    ${unit}
  </div>
</div>`;
}

function renderOutput(output, labels, ui) {
  const cls = output.primary ? 'output output-primary' : 'output';
  const copy = output.copy
    ? `\n  <button type="button" class="copy-btn" data-copy="${output.id}" data-label="${escapeHtml(ui.copyLabel)}" data-copied="${escapeHtml(ui.copiedLabel)}">${escapeHtml(ui.copyLabel)}</button>`
    : '';
  return `<div class="${cls}">
  <span class="output-label">${escapeHtml(labels[output.labelKey])}</span>
  <output id="${output.id}"></output>${copy}
</div>`;
}

function renderActions(actions, labels) {
  if (!actions || !actions.length) return '';
  const buttons = actions
    .map((action) => `<button type="button" class="action-btn${action.primary ? ' action-primary' : ''}" id="${action.id}">${escapeHtml(labels[action.labelKey])}</button>`)
    .join('');
  return `<div class="tool-actions">${buttons}</div>`;
}

function renderCharGrid(labels) {
  return CHAR_GROUPS.map(([key, chars]) => `<section class="char-group">
      <h2>${escapeHtml(labels[`charGroup_${key}`])}</h2>
      <div class="char-grid">${chars.map((char) => `<button type="button" class="char-btn${[...char].length > 2 ? ' char-wide' : ''}" data-char="${escapeHtml(char)}">${escapeHtml(char)}</button>`).join('')}</div>
    </section>`).join('\n    ');
}

function renderErrors(keys, labels) {
  return keys
    .map((key) => `<p class="error" data-error="${key}" role="alert" hidden>${escapeHtml(labels[key])}</p>`)
    .join('\n');
}

function renderExplanation(tool, ui) {
  const sections = [];
  if (tool.formula) {
    sections.push(`<section class="formula">
    <h2>${escapeHtml(ui.formulaHeading)}</h2>
    ${paragraphs(tool.formula)}
  </section>`);
  }
  if (tool.example) {
    sections.push(`<section class="example">
    <h2>${escapeHtml(ui.exampleHeading)}</h2>
    ${paragraphs(tool.example)}
  </section>`);
  }
  if (tool.notes && tool.notes.length) {
    sections.push(`<section class="notes">
    <h2>${escapeHtml(ui.notesHeading)}</h2>
    <ul>${tool.notes.map((note) => `<li>${escapeHtml(note)}</li>`).join('')}</ul>
  </section>`);
  }
  if (tool.sections && tool.sections.length) {
    sections.push(renderTextSections(tool.sections, 'extra'));
  }
  return sections.join('\n  ');
}

function renderReferences(tool, ui) {
  const parts = [];
  if (tool.sources && tool.sources.length) {
    const links = tool.sources
      .map((source) => `<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.title)}</a></li>`)
      .join('');
    parts.push(`<section class="sources">
    <h2>${escapeHtml(ui.sourcesHeading)}</h2>
    <ul>${links}</ul>
  </section>`);
  }
  if (tool.updated) {
    parts.push(`<p class="updated">${escapeHtml(ui.updatedLabel)}: ${escapeHtml(tool.updated)}</p>`);
  }
  return parts.join('\n  ');
}

function renderSchedule(labels) {
  const columns = ['colMonth', 'colPayment', 'colPrincipal', 'colInterest', 'colBalance']
    .map((key) => `<th scope="col">${escapeHtml(labels[key])}</th>`)
    .join('');
  return `<details class="schedule" id="schedule">
    <summary>${escapeHtml(labels.scheduleLabel)}</summary>
    <div class="table-wrap">
      <table>
        <thead><tr>${columns}</tr></thead>
        <tbody id="schedule-body"></tbody>
      </table>
    </div>
  </details>`;
}

// Buttons that fill the days field with common values such as +100 and -1000.
function renderPresets(presets, labels) {
  const gap = /^[a-z]/i.test(labels.unitDays) ? ' ' : '';
  const buttons = presets
    .map((days) => `<button type="button" class="preset" data-days="${days}">${days > 0 ? '+' : ''}${days}${gap}${escapeHtml(labels.unitDays)}</button>`)
    .join('');
  return `<div class="presets" role="group" aria-label="${escapeHtml(labels.presetsLabel)}">
      <span class="presets-label">${escapeHtml(labels.presetsLabel)}</span>
      ${buttons}
    </div>`;
}

// Prefilled at build time from the build date (Korea time) so the table is in the HTML;
// the browser then redraws it from the visitor's own start date.
function buildDateKst() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

function renderMilestones(labels, lang, start = buildDateKst()) {
  const columns = ['colPeriod', 'colBefore', 'colAfter']
    .map((key) => `<th scope="col">${escapeHtml(labels[key])}</th>`)
    .join('');
  const dateFormat = new Intl.DateTimeFormat(lang, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
  const shortWeekday = new Intl.DateTimeFormat(lang, { weekday: 'short', timeZone: 'UTC' });
  const show = (ymd) => {
    const date = new Date(`${ymd}T00:00:00Z`);
    return `${dateFormat.format(date)} (${shortWeekday.format(date)})`;
  };
  const gap = /^[a-z]/i.test(labels.unitDays) ? ' ' : '';
  const rows = milestones({ start }).rows
    .map((row) => `<tr><th scope="row">${row.days}${gap}${escapeHtml(labels.unitDays)}</th><td>${escapeHtml(show(row.before.date))}</td><td>${escapeHtml(show(row.after.date))}</td></tr>`)
    .join('');
  const caption = labels.milestonesCaption.replace('{date}', dateFormat.format(new Date(`${start}T00:00:00Z`)));
  return `<section class="milestones" id="milestones">
    <h2>${escapeHtml(labels.milestonesHeading)}</h2>
    <div class="milestones-wrap">
      <table>
        <caption id="milestones-caption">${escapeHtml(caption)}</caption>
        <thead><tr>${columns}</tr></thead>
        <tbody id="milestones-body">${rows}</tbody>
      </table>
    </div>
  </section>`;
}

// The share link keeps inputs after "#", which browsers never send to the server.
function renderShare(ui) {
  return `<div class="share">
    <button type="button" class="copy-btn" data-share data-label="${escapeHtml(ui.shareLabel)}" data-copied="${escapeHtml(ui.sharedLabel)}">${escapeHtml(ui.shareLabel)}</button>
    <p class="share-hint">${escapeHtml(ui.shareHint)}</p>
  </div>`;
}

function renderRelatedGuide(relatedGuide, ui, lang) {
  if (!relatedGuide) return '';
  return `<section class="related-guide">
    <h2>${escapeHtml(ui.relatedGuideHeading)}</h2>
    <p><a href="/${lang}/guides/${escapeHtml(relatedGuide.slug)}/">${escapeHtml(relatedGuide.title)}</a></p>
  </section>`;
}

function searchText(...parts) {
  return escapeHtml(parts.join(' ').toLowerCase().replace(/\s+/g, ' '));
}

function toolCard(tool, lang, group) {
  const data = group ? ` data-group="${group}" data-search="${searchText(tool.h1, tool.title, tool.slug)}"` : '';
  return `<a class="tool-card" data-category="${categoryOf(tool.slug)}"${data} href="/${lang}/${tool.slug}/">
  <span class="tool-card-icon">${icon(TOOL_ICONS[tool.slug])}</span>
  <span class="tool-card-title">${escapeHtml(tool.h1)}</span>
  <span class="tool-card-desc">${escapeHtml(tool.description)}</span>
</a>`;
}

function renderRelatedTools(tools, ui, lang) {
  if (!tools.length) return '';
  return `<section class="related-tools">
    <h2>${escapeHtml(ui.relatedToolsHeading)}</h2>
    <div class="grid">${tools.map((tool) => toolCard(tool, lang)).join('\n')}</div>
  </section>`;
}

// GitHub Pages serves /404.html for any missing path, in either language.
function renderNotFound({ ui, tools }) {
  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${escapeHtml(ui.ko.notFoundTitle)} | ${escapeHtml(ui.ko.siteName)}</title>
${fontTags()}
  <link rel="stylesheet" href="${asset('/assets/style.css')}">${iconTags()}
</head>
<body>
${header({ lang: 'ko', ui: ui.ko, alternates: { ko: '/ko/', en: '/en/' } })}
<main class="not-found">
  <h1>${escapeHtml(ui.ko.notFoundTitle)}</h1>
  <p class="lead">${escapeHtml(ui.ko.notFoundLead)}</p>
  <p lang="en">${escapeHtml(ui.en.notFoundLead)} <a href="/en/">${escapeHtml(ui.en.notFoundHomeLink)}</a></p>
  <p><a class="cta" href="/ko/">${escapeHtml(ui.ko.notFoundHomeLink)}</a></p>
  <section class="category" data-category="calc">
    <h2>${escapeHtml(ui.ko.notFoundPopular)}</h2>
    <div class="grid">${tools.map((tool) => toolCard(tool, 'ko')).join('\n')}</div>
  </section>
</main>
${footer(ui.ko, 'ko')}
</body>
</html>
`;
}

function renderToolPage({ lang, tool, ui, alternates, origin, relatedGuide, relatedTools = [] }) {
  const form = TOOL_FORMS[tool.slug];
  const labels = tool.labels;
  const inputs = form.inputs.map((field) => renderField(field, labels)).join('\n');
  // Example values show a result on first load; the hint says they are only examples.
  const exampleHint = form.inputs.some((field) => field.example)
    ? `<p class="example-hint">${escapeHtml(ui.exampleHint)}</p>`
    : '';
  const outputs = form.outputs.map((output) => renderOutput(output, labels, ui)).join('\n');
  return `${head({
    lang,
    title: tool.title,
    description: tool.description,
    origin,
    alternates: alternates.paths,
    siteName: ui.siteName,
    jsonLd: graph([
      {
        '@type': 'WebApplication',
        '@id': `${origin}${alternates.paths[lang]}#app`,
        name: tool.h1,
        description: tool.description,
        url: origin + alternates.paths[lang],
        inLanguage: lang,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: lang === 'ko' ? 'KRW' : 'USD' },
        dateModified: tool.updated,
        publisher: { '@id': `${origin}/#organization` },
      },
      organizationNode(origin),
      breadcrumbNode([
        [ui.home, `${origin}/${lang}/`],
        [tool.h1, origin + alternates.paths[lang]],
      ]),
    ]),
  })}
<body>
${header({ lang, ui, alternates: alternates.paths })}
<main class="tool" data-category="${categoryOf(tool.slug)}">
  <h1>${escapeHtml(tool.h1)}</h1>
  <form class="tool-form" id="tool-form">
    <div class="input-card">
    ${exampleHint}
    ${inputs}
    ${form.charGrid ? renderCharGrid(labels) : ''}
    ${form.presets ? renderPresets(form.presets, labels) : ''}
    ${renderActions(form.actions, labels)}
    </div>
    <div class="results" aria-live="polite">
      ${outputs}
      ${form.deductionBars ? '<div class="deduction-bars" id="deduction-bars" hidden></div>' : ''}
      ${form.widget ? '<div class="tool-widget" id="tool-widget"></div>' : ''}
    </div>
    ${renderErrors(form.errorKeys, labels)}
  </form>
  ${CALC_SLUGS.includes(tool.slug) ? renderShare(ui) : ''}
  ${form.schedule ? renderSchedule(labels) : ''}
  ${form.milestones ? renderMilestones(labels, lang) : ''}
  ${form.salaryTable ? renderSalaryTable(tool, lang) : ''}
  ${(form.refTables || []).map((name) => renderRefTable(name, tool, lang)).join('\n  ')}
  <div class="intro">${paragraphs(tool.intro)}</div>
  <section class="howto">
    <h2>${escapeHtml(ui.howToHeading)}</h2>
    <ol>${tool.howTo.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
  </section>
  ${renderExplanation(tool, ui)}
  ${renderRelatedGuide(relatedGuide, ui, lang)}
  ${renderRelatedTools(relatedTools, ui, lang)}
  <section class="faq">
    <h2>${escapeHtml(ui.faqHeading)}</h2>
    ${tool.faq.map((item) => `<details><summary>${escapeHtml(item.q)}</summary><p>${escapeHtml(item.a)}</p></details>`).join('\n')}
  </section>
  ${renderReferences(tool, ui)}
</main>
${footer(ui, lang)}
<script type="application/json" id="tool-labels">${JSON.stringify(labels).replace(/</g, '\\u003c')}</script>
<script src="${asset(`/assets/logic/${LOGIC_FILE[tool.slug]}.js`)}" defer></script>
<script src="${asset('/assets/common.js')}" defer></script>
<script src="${asset(`/assets/tools/${tool.slug}.js`)}" defer></script>
</body>
</html>
`;
}

function guideCards(guides, lang) {
  return guides
    .map(
      (guide) => `<a class="tool-card" data-group="guide" data-search="${searchText(guide.h1, guide.title)}" href="/${lang}/guides/${escapeHtml(guide.slug)}/">
  <span class="tool-card-icon">${icon('book')}</span>
  <span class="tool-card-title">${escapeHtml(guide.h1)}</span>
  <span class="tool-card-desc">${escapeHtml(guide.description)}</span>
</a>`
    )
    .join('\n');
}

function renderHome({ lang, ui, tools, alternates, origin, guides = [] }) {
  const bySlug = new Map(tools.map((tool) => [tool.slug, tool]));
  const groupOf = new Map(HOME_GROUPS.flatMap(([group, , , slugs]) => slugs.map((slug) => [slug, group])));
  const cards = (slugs, withData) => slugs.map((slug) => toolCard(bySlug.get(slug), lang, withData ? groupOf.get(slug) : null)).join('\n');
  const filters = [['all', ui.filterAll], ...HOME_GROUPS.map(([group, labelKey]) => [group, ui[labelKey]])]
    .map(([group, label], i) => `<button type="button" class="filter" data-filter="${group}" aria-pressed="${i === 0}">${escapeHtml(label)}</button>`)
    .join('');
  const groups = HOME_GROUPS.map(([group, labelKey, iconName, slugs]) => `<section class="category" data-group="${group}">
  <h2>${icon(iconName)}${escapeHtml(ui[labelKey])}</h2>
  <div class="grid">${cards(slugs, true)}</div>
</section>`).join('\n  ');
  const title = ui.homeTitle;
  const description = ui.homeDescription;
  const jsonLd = graph([
    {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      name: BRAND.name,
      alternateName: BRAND.alternateName,
      url: `${origin}/`,
      inLanguage: ['ko', 'en'],
      publisher: { '@id': `${origin}/#organization` },
    },
    organizationNode(origin),
  ]);
  return `${head({ lang, title, description, origin, alternates: alternates.paths, siteName: ui.siteName, jsonLd })}
<body>
${header({ lang, ui, alternates: alternates.paths })}
<main class="home">
  <section class="hero">
    <h1>${escapeHtml(ui.heroTitle)}</h1>
    <p class="lead">${escapeHtml(ui.heroLead)}</p>
    <div class="search" role="search">
      ${icon('search')}
      <label class="visually-hidden" for="tool-search">${escapeHtml(ui.searchLabel)}</label>
      <input id="tool-search" type="search" placeholder="${escapeHtml(ui.searchPlaceholder)}" autocomplete="off">
    </div>
    <div class="filters" role="group" aria-label="${escapeHtml(ui.filterLabel)}">${filters}</div>
  </section>
  <section class="popular">
    <h2>${escapeHtml(ui.popularHeading)}</h2>
    <div class="grid">${cards(POPULAR, false)}</div>
  </section>
  <p id="search-empty" class="search-empty" hidden>${escapeHtml(ui.searchEmpty)}</p>
  ${groups}
  ${
    guides.length
      ? `<section class="category category-guide" data-category="guide">
  <h2>${icon('book')}${escapeHtml(ui.guidesHeading)}</h2>
  <div class="grid">${guideCards(guides, lang)}</div>
</section>`
      : ''
  }
</main>
${footer(ui, lang)}
<script src="${asset('/assets/home.js')}" defer></script>
</body>
</html>
`;
}

function dataTable(headers, rows) {
  const head = headers.map((h) => `<th scope="col">${escapeHtml(h)}</th>`).join('');
  const body = rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('\n');
  return `<div class="table-wrap"><table class="data-table">
      <thead><tr>${head}</tr></thead>
      <tbody>${body}</tbody>
    </table></div>`;
}

// Take-home pay for common salaries, computed at build time with the calculator's own logic.
const SALARY_TABLE_STEPS = [24, 30, 35, 40, 45, 50, 55, 60, 70, 80, 90, 100].map((n) => n * 1000000);

function renderSalaryTable(tool, lang) {
  const labels = tool.labels;
  const fmt = (n) => new Intl.NumberFormat(lang === 'ko' ? 'ko-KR' : 'en-US').format(n);
  const rows = SALARY_TABLE_STEPS.map((annualSalary) => {
    const r = takeHomePay({ annualSalary, monthlyNonTaxable: 200000, family: 1, children: 0 });
    return [fmt(annualSalary), fmt(r.monthlyNet), fmt(r.totalDeduction), fmt(r.annualNet)];
  });
  return `<section class="salary-table">
    <h2>${escapeHtml(labels.salaryTableHeading)}</h2>
    <p>${escapeHtml(labels.salaryTableNote)}</p>
    ${dataTable([labels.colSalary, labels.colMonthlyNet, labels.colDeduction, labels.colAnnualNet], rows)}
  </section>`;
}

// Reference tables computed at build time with the calculators' own logic,
// so the numbers always match what the calculator shows.
function numberFormat(lang) {
  return new Intl.NumberFormat(lang === 'ko' ? 'ko-KR' : 'en-US');
}

function dateWithWeekday(ymd, lang) {
  const weekday = new Intl.DateTimeFormat(lang, { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${ymd}T00:00:00Z`));
  return `${ymd} (${weekday})`;
}

function timeParts(totalMinutes, labels, lang) {
  const n = numberFormat(lang);
  const pick = (value, one, many) => (value === 1 ? one : many).replace('{n}', n.format(value));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts = [];
  if (days) parts.push(pick(days, labels.dayOne, labels.dayMany));
  if (hours) parts.push(pick(hours, labels.hourOne, labels.hourMany));
  if (minutes) parts.push(pick(minutes, labels.minuteOne, labels.minuteMany));
  return parts.join(' ');
}

const REF_TABLES = {
  'time-table': (labels, lang) => {
    const n = numberFormat(lang);
    const d2 = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
    return {
      prefix: 'timeTable',
      headers: [labels.colHours, labels.colDaysHours, labels.colDecimalDays, labels.colWeeks],
      rows: [24, 48, 72, 100, 168, 200, 300, 500, 720, 1000, 2000, 5000, 8760, 10000].map((h) => {
        const r = hoursToDays({ hours: h });
        return [labels.hoursFormat.replace('{n}', n.format(h)), timeParts(r.totalMinutes, labels, lang), d2.format(r.decimalDays), d2.format(r.weeks)];
      }),
    };
  },
  'discharge-table': (labels, lang) => ({
    prefix: 'dischargeTable',
    headers: [labels.colEnlist, labels.colArmyMarine, labels.colNavy, labels.colAirSocial],
    rows: Array.from({ length: 12 }, (_, i) => {
      const enlist = `2026-${String(i + 1).padStart(2, '0')}-15`;
      return [enlist, ...[18, 20, 21].map((months) => dateWithWeekday(dischargeDate({ enlist, months }), lang))];
    }),
  }),
  'age-table': (labels) => ({
    prefix: 'ageTable',
    headers: [labels.colBirthYear, labels.colManAge2026, labels.colManAge2027, labels.colYearAge2026],
    rows: Array.from({ length: 56 }, (_, i) => 2015 - i).map((year) => {
      const range = (on) => {
        const before = koreanAge({ birth: `${year}-12-31`, on: `${on}-01-01` }).manAge;
        const after = koreanAge({ birth: `${year}-01-01`, on: `${on}-12-31` }).manAge;
        return `${before} / ${after}`;
      };
      return [String(year), range(2026), range(2027), String(koreanAge({ birth: `${year}-01-01`, on: '2026-06-30' }).yearAge)];
    }),
  }),
  'benefit-days-table': (labels) => ({
    prefix: 'daysTable',
    headers: [labels.colInsuredPeriod, labels.colUnder50, labels.colOver50],
    rows: ['under1', '1to3', '3to5', '5to10', '10plus'].map((band) => {
      const days = (olderOrDisabled) =>
        String(unemploymentBenefit({ lastWorkDay: '2026-11-30', wagesLast3Months: 9000000, dailyHours: 8, olderOrDisabled, insuredBand: band }).benefitDays);
      const key = { under1: 'bandUnder1', '1to3': 'band1to3', '3to5': 'band3to5', '5to10': 'band5to10', '10plus': 'band10plus' }[band];
      return [labels[key], days(false), days(true)];
    }),
  }),
  'benefit-floor-table': (labels, lang) => ({
    prefix: 'floorTable',
    headers: [labels.colDailyHours, labels.col2026, labels.col2027],
    rows: [8, 7, 6, 5, 4].map((dailyHours) => {
      const floor = (lastWorkDay) =>
        numberFormat(lang).format(unemploymentBenefit({ lastWorkDay, wagesLast3Months: 1, dailyHours, olderOrDisabled: false, insuredBand: 'under1' }).dailyBenefit);
      return [labels.hoursFormat.replace('{n}', dailyHours), floor('2026-11-30'), floor('2027-06-30')];
    }),
  }),
  'severance-table': (labels, lang) => {
    const years = [1, 3, 5, 10];
    return {
      prefix: 'severanceTable',
      groups: [[1, 2], [3, 4]],
      headers: [labels.colMonthlyWage, ...years.map((n) => labels.yearsFormat.replace('{n}', n))],
      rows: [2500000, 3000000, 3500000, 4000000, 5000000].map((monthly) => [
        numberFormat(lang).format(monthly),
        ...years.map((n) => {
          const period = severancePeriod({ hireDate: `${2027 - n}-01-01`, leaveDate: '2027-01-01' });
          const pay = severancePay({ wagesLast3Months: monthly * 3, daysLast3Months: period.daysLast3Months, daysWorked: period.daysWorked });
          return numberFormat(lang).format(pay.severance);
        }),
      ]),
    };
  },
  'holiday-pay-table': (labels, lang) => ({
    prefix: 'holidayTable',
    headers: [labels.colWeeklyHours, labels.colHolidayHours, labels.col2026, labels.col2027],
    rows: [15, 20, 25, 30, 35, 40].map((hours) => {
      const pay = (hourly) => weeklyHolidayPay({ hourly, daysPerWeek: 5, hoursPerDay: hours / 5 });
      return [
        labels.hoursFormat.replace('{n}', hours),
        labels.hoursFormat.replace('{n}', pay(10320).holidayHours),
        numberFormat(lang).format(pay(10320).weeklyHolidayPay),
        numberFormat(lang).format(pay(10700).weeklyHolidayPay),
      ];
    }),
  }),
  'leave-table': (labels, lang) => ({
    prefix: 'leaveTable',
    groups: [[1, 2, 3], [4]],
    headers: [labels.colMonthlyWage, labels.colMonths1to3, labels.colMonths4to6, labels.colMonths7plus, labels.colTotal12],
    rows: [1500000, 2000000, 2500000, 3000000, 4000000].map((monthlyWage) => {
      const r = parentalLeavePay({ monthlyWage, months: 12, type: 'standard' });
      return [monthlyWage, r.monthly[0], r.monthly[3], r.monthly[6], r.total].map((n) => numberFormat(lang).format(n));
    }),
  }),
  'brokerage-table': (labels, lang) => ({
    prefix: 'feeTable',
    headers: [labels.colAmount, labels.colSale, labels.colLease],
    rows: [100000000, 300000000, 500000000, 900000000, 1200000000, 1500000000, 2000000000].map((amount) =>
      [
        amount,
        brokerageFee({ deal: 'sale', property: 'house', amount }).fee,
        brokerageFee({ deal: 'lease', property: 'house', amount }).fee,
      ].map((n) => numberFormat(lang).format(n))
    ),
  }),
  'car-tax-table': (labels, lang) => ({
    prefix: 'carTable',
    headers: [labels.colCc, labels.colAgeNew, labels.colAge5, labels.colAge10, labels.colAge12],
    rows: [998, 1598, 1999, 2497, 3470].map((cc) => [
      numberFormat(lang).format(cc),
      ...['2027-01-01', '2023-01-01', '2018-01-01', '2016-01-01'].map((registered) =>
        numberFormat(lang).format(carTax({ fuel: 'engine', cc, registered, year: 2027 }).annualTotal)
      ),
    ]),
  }),
  'savings-table': (labels, lang) => ({
    prefix: 'savingsTable',
    headers: [labels.colMonthly, labels.col18, labels.col20, labels.col21],
    rows: [100000, 200000, 300000, 400000, 550000].map((monthly) => [
      numberFormat(lang).format(monthly),
      ...[18, 20, 21].map((months) => numberFormat(lang).format(militarySavings({ monthly, months, ratePercent: 5 }).total)),
    ]),
  }),
};

// A wide table can be split into column groups so each part fits a phone screen.
// Every part repeats the first column so its rows stay readable on their own.
function splitColumns(table) {
  if (!table.groups) return [[table.headers, table.rows]];
  const pick = (cells, group) => [cells[0], ...group.map((i) => cells[i])];
  return table.groups.map((group) => [pick(table.headers, group), table.rows.map((row) => pick(row, group))]);
}

function renderRefTable(name, tool, lang) {
  const labels = tool.labels;
  const table = REF_TABLES[name](labels, lang);
  return `<section class="ref-table" id="${name}">
    <h2>${escapeHtml(labels[`${table.prefix}Heading`])}</h2>
    <p>${escapeHtml(labels[`${table.prefix}Note`])}</p>
    ${splitColumns(table).map(([headers, rows]) => dataTable(headers, rows)).join('\n    ')}
  </section>`;
}

function renderTextSections(sections, className) {
  const open = className ? `<section class="${className}">` : '<section>';
  return sections
    .map((section) => {
      const paragraphsHtml = (section.paragraphs || []).map((text) => `<p>${escapeHtml(text)}</p>`).join('\n    ');
      const items = section.items
        ? `<ul>${section.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
        : '';
      return `${open}
    <h2>${escapeHtml(section.heading)}</h2>
    ${paragraphsHtml}
    ${items}
    ${section.table ? dataTable(section.table.headers, section.table.rows) : ''}
  </section>`;
    })
    .join('\n  ');
}

function renderGuidePage({ lang, guide, ui, alternates, origin, relatedTools = [] }) {
  const cta = `<p><a class="cta" href="/${lang}/${escapeHtml(guide.toolSlug)}/">${escapeHtml(guide.ctaText)}</a></p>`;
  return `${head({
    lang,
    title: guide.title,
    description: guide.description,
    origin,
    alternates: alternates.paths,
    siteName: ui.siteName,
    type: 'article',
    rss: rssLink(lang, ui, origin),
    jsonLd: graph([
      {
        '@type': 'Article',
        headline: guide.h1,
        description: guide.description,
        url: origin + alternates.paths[lang],
        mainEntityOfPage: origin + alternates.paths[lang],
        inLanguage: lang,
        datePublished: guide.published,
        dateModified: guide.updated,
        image: `${origin}/assets/og-${lang}.png`,
        author: operatorNode(origin, lang),
        publisher: organizationNode(origin),
        citation: (guide.sources || []).map((source) => source.url),
      },
      breadcrumbNode([
        [ui.home, `${origin}/${lang}/`],
        [ui.guidesHeading, `${origin}/${lang}/guides/`],
        [guide.h1, origin + alternates.paths[lang]],
      ]),
    ]),
  })}
<body>
${header({ lang, ui, alternates: alternates.paths, fallback: `/${lang === 'ko' ? 'en' : 'ko'}/guides/` })}
<main class="guide" data-category="${categoryOf(guide.toolSlug)}">
  <h1>${escapeHtml(guide.h1)}</h1>
  <p class="byline">${escapeHtml(ui.byline.replace('{published}', guide.published).replace('{updated}', guide.updated))}</p>
  <div class="intro">${paragraphs(guide.intro)}</div>
  ${cta}
  ${renderTextSections(guide.sections)}
  ${cta}
  ${renderRelatedTools(relatedTools, ui, lang)}
  ${renderReferences(guide, ui)}
</main>
${footer(ui, lang)}
</body>
</html>
`;
}

function renderGuidesHub({ lang, hub, guides, ui, alternates, origin }) {
  return `${head({
    lang,
    title: hub.title,
    description: hub.description,
    origin,
    alternates: alternates.paths,
    siteName: ui.siteName,
    rss: rssLink(lang, ui, origin),
    jsonLd: graph([
      breadcrumbNode([
        [ui.home, `${origin}/${lang}/`],
        [ui.guidesHeading, `${origin}/${lang}/guides/`],
      ]),
    ]),
  })}
<body>
${header({ lang, ui, alternates: alternates.paths })}
<main class="guide-hub">
  <h1>${escapeHtml(hub.h1)}</h1>
  <p class="lead">${escapeHtml(hub.intro)}</p>
  <section class="category category-guide" data-category="guide">
    <div class="grid">${guideCards(guides, lang)}</div>
  </section>
  ${hub.sections ? renderTextSections(hub.sections, 'extra') : ''}
</main>
${footer(ui, lang)}
</body>
</html>
`;
}

function renderAboutPage({ lang, page, ui, alternates, origin, schemaType = 'AboutPage' }) {
  const contact = siteConfig.contactEmail && page.contact
    ? `<section class="contact">
    <h2>${escapeHtml(page.contact.heading)}</h2>
    <p>${escapeHtml(page.contact.text)}</p>
    <p><a href="mailto:${escapeHtml(siteConfig.contactEmail)}">${escapeHtml(siteConfig.contactEmail)}</a></p>
  </section>`
    : '';
  return `${head({
    lang,
    title: page.title,
    description: page.description,
    origin,
    alternates: alternates.paths,
    siteName: ui.siteName,
    jsonLd: graph([
      {
        '@type': schemaType,
        name: page.h1,
        url: origin + alternates.paths[lang],
        inLanguage: lang,
        dateModified: page.updated,
        about: organizationNode(origin),
      },
      breadcrumbNode([
        [ui.home, `${origin}/${lang}/`],
        [page.h1, origin + alternates.paths[lang]],
      ]),
    ]),
  })}
<body>
${header({ lang, ui, alternates: alternates.paths })}
<main class="about">
  <h1>${escapeHtml(page.h1)}</h1>
  <div class="intro">${paragraphs(page.intro)}</div>
  <p class="home-link"><a href="/${lang}/">${escapeHtml(ui.aboutHomeLink)} →</a></p>
  ${renderTextSections(page.sections)}
  ${contact}
  <p class="updated">${escapeHtml(ui.updatedLabel)}: ${escapeHtml(page.updated)}</p>
</main>
${footer(ui, lang)}
</body>
</html>
`;
}

function renderPrivacyPage({ lang, page, ui, alternates, origin }) {
  const sections = page.sections
    .map((section) => {
      const paragraphsHtml = section.paragraphs.map((text) => `<p>${escapeHtml(text)}</p>`).join('\n    ');
      const items = section.items
        ? `<ul>${section.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
        : '';
      const links = section.links
        ? `<ul>${section.links
            .map(
              (link) =>
                `<li><a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.title)}</a></li>`
            )
            .join('')}</ul>`
        : '';
      return `<section>
    <h2>${escapeHtml(section.heading)}</h2>
    ${paragraphsHtml}
    ${items}
    ${links}
  </section>`;
    })
    .join('\n  ');
  const contact = siteConfig.contactEmail
    ? `<section class="contact">
    <h2>${escapeHtml(page.contact.heading)}</h2>
    <p>${escapeHtml(page.contact.text)}</p>
    <p><a href="mailto:${escapeHtml(siteConfig.contactEmail)}">${escapeHtml(siteConfig.contactEmail)}</a></p>
  </section>`
    : '';
  return `${head({
    lang,
    title: page.title,
    description: page.description,
    origin,
    alternates: alternates.paths,
    siteName: ui.siteName,
    jsonLd: graph([
      {
        '@type': 'WebPage',
        name: page.h1,
        description: page.description,
        url: origin + alternates.paths[lang],
        inLanguage: lang,
        dateModified: page.updated,
        publisher: { '@id': `${origin}/#organization` },
      },
      breadcrumbNode([
        [ui.home, `${origin}/${lang}/`],
        [page.h1, origin + alternates.paths[lang]],
      ]),
    ]),
  })}
<body>
${header({ lang, ui, alternates: alternates.paths })}
<main class="privacy">
  <h1>${escapeHtml(page.h1)}</h1>
  ${sections}
  ${contact}
  ${page.effective ? `<p class="updated">${escapeHtml(ui.effectiveLabel)}: ${escapeHtml(page.effective)}</p>` : ''}
  <p class="updated">${escapeHtml(ui.updatedLabel)}: ${escapeHtml(page.updated)}</p>
</main>
${footer(ui, lang)}
</body>
</html>
`;
}

module.exports = {
  escapeHtml,
  setAssetVersion,
  setSiteConfig,
  renderToolPage,
  renderHome,
  renderAboutPage,
  renderGuidePage,
  renderGuidesHub,
  renderPrivacyPage,
  renderNotFound,
};
