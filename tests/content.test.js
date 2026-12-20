const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', 'content');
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
const REQUIRED_KEYS = ['slug', 'title', 'description', 'h1', 'intro', 'howTo', 'faq', 'labels'];
const UI_KEYS = [
  'siteName',
  'home',
  'languageSwitch',
  'footer',
  'toolsHeading',
  'categoryCalc',
  'categoryText',
  'formulaHeading',
  'exampleHeading',
  'notesHeading',
  'sourcesHeading',
  'updatedLabel',
  'privacyLink',
  'guidesHeading',
  'guidesLink',
  'relatedGuideHeading',
  'navTools',
  'navGuides',
  'navAbout',
  'aboutLink',
  'footerAds',
  'copyLabel',
  'copiedLabel',
];
const SOURCE_SLUGS = ['loan-calculator', 'bmi', 'severance', 'weekly-holiday-pay', 'parental-leave-pay', 'brokerage-fee', 'car-tax', 'military-savings'];

function load(lang, slug) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, lang, `${slug}.json`), 'utf8'));
}

test('29개 도구마다 한국어와 영어 파일이 있다', () => {
  for (const lang of LANGS) {
    for (const slug of SLUGS) {
      assert.ok(fs.existsSync(path.join(ROOT, lang, `${slug}.json`)), `${lang}/${slug}.json`);
    }
  }
});

test('UI 문구 파일에 필수 키가 있다', () => {
  for (const lang of LANGS) {
    const ui = JSON.parse(fs.readFileSync(path.join(ROOT, 'ui', `${lang}.json`), 'utf8'));
    for (const key of UI_KEYS) {
      assert.ok(key in ui, `ui/${lang}.json has ${key}`);
    }
  }
});

test('도구 파일에 필수 키가 있고 slug가 파일 이름과 같다', () => {
  for (const lang of LANGS) {
    for (const slug of SLUGS) {
      const tool = load(lang, slug);
      for (const key of REQUIRED_KEYS) {
        assert.ok(key in tool, `${lang}/${slug} has ${key}`);
      }
      assert.equal(tool.slug, slug);
    }
  }
});

test('title은 60자, description은 160자 이하', () => {
  for (const lang of LANGS) {
    for (const slug of SLUGS) {
      const tool = load(lang, slug);
      assert.ok(tool.title.length <= 60, `${lang}/${slug} title length`);
      assert.ok(tool.description.length <= 160, `${lang}/${slug} description length`);
    }
  }
});

test('FAQ는 정확히 3개', () => {
  for (const lang of LANGS) {
    for (const slug of SLUGS) {
      assert.equal(load(lang, slug).faq.length, 3, `${lang}/${slug} faq count`);
    }
  }
});

test('같은 도구의 한국어와 영어 labels 키 집합이 같다', () => {
  for (const slug of SLUGS) {
    const ko = Object.keys(load('ko', slug).labels).sort();
    const en = Object.keys(load('en', slug).labels).sort();
    assert.deepEqual(en, ko, `${slug} label keys`);
  }
});

test('같은 언어 안에서 title이 중복되지 않는다', () => {
  for (const lang of LANGS) {
    const titles = SLUGS.map((slug) => load(lang, slug).title);
    assert.equal(new Set(titles).size, titles.length);
  }
});

test('영어 퇴직금 페이지는 한국 제도 기준임을 밝힌다', () => {
  assert.ok(load('en', 'severance').intro.includes('Korean'));
});

test('한국어 도구 페이지에 계산 방식, 예시, 주의사항, 수정일이 있다', () => {
  for (const slug of SLUGS) {
    const tool = load('ko', slug);
    assert.equal(typeof tool.formula, 'string', `${slug} formula`);
    assert.equal(typeof tool.example, 'string', `${slug} example`);
    assert.ok(Array.isArray(tool.notes) && tool.notes.length >= 2, `${slug} notes`);
    assert.match(tool.updated, /^\d{4}-\d{2}-\d{2}$/, `${slug} updated`);
  }
});

test('한국어 계산 방식과 예시의 합계는 150자 이상이다', () => {
  for (const slug of SLUGS) {
    const tool = load('ko', slug);
    assert.ok(tool.formula.length + tool.example.length >= 150, `${slug} body length`);
  }
});

test('금융과 건강 계산기는 공식 출처 링크를 가진다', () => {
  for (const slug of SOURCE_SLUGS) {
    const { sources } = load('ko', slug);
    assert.ok(Array.isArray(sources) && sources.length >= 1, `${slug} sources`);
    for (const source of sources) {
      assert.equal(typeof source.title, 'string');
      assert.ok(source.url.startsWith('https://'), `${slug} source url`);
    }
  }
});

test('BMI 라벨에 한국 기준 분류 이름이 있다', () => {
  for (const lang of LANGS) {
    const { labels } = load(lang, 'bmi');
    for (const key of ['categoryPreObese', 'categoryObese1', 'categoryObese2', 'categoryObese3']) {
      assert.ok(key in labels, `${lang} bmi label ${key}`);
    }
  }
});

test('줄바꿈 정리 라벨에 합치기 옵션 이름이 있다', () => {
  for (const lang of LANGS) {
    assert.ok('joinLinesLabel' in load(lang, 'line-cleanup').labels, `${lang} joinLinesLabel`);
  }
});

test('한국어 BMI 페이지는 한국 기준임을 밝힌다', () => {
  const tool = load('ko', 'bmi');
  assert.ok(tool.faq[0].a.includes('한국'));
  assert.ok(!tool.notes[0].includes('WHO 국제 기준입니다'));
});

function loadPrivacy(lang) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, lang, 'privacy.json'), 'utf8'));
}

test('개인정보처리방침 콘텐츠가 두 언어로 있다', () => {
  for (const lang of LANGS) {
    const page = loadPrivacy(lang);
    assert.equal(page.slug, 'privacy');
    assert.ok(page.title.length <= 60, `${lang} privacy title length`);
    assert.ok(page.description.length <= 160, `${lang} privacy description length`);
    assert.match(page.updated, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(Array.isArray(page.sections) && page.sections.length >= 5, `${lang} sections`);
    for (const section of page.sections) {
      assert.equal(typeof section.heading, 'string');
      assert.ok(Array.isArray(section.paragraphs) && section.paragraphs.length >= 1);
    }
    assert.equal(typeof page.contact.heading, 'string');
    assert.equal(typeof page.contact.text, 'string');
  }
});

test('개인정보처리방침은 쿠키, 광고, 글꼴 서비스, 입력값 처리를 다룬다', () => {
  const ko = JSON.stringify(loadPrivacy('ko'));
  for (const word of ['쿠키', 'AdSense', 'jsDelivr', 'GitHub Pages', '서버로 전송되지 않']) {
    assert.ok(ko.includes(word), `ko privacy mentions ${word}`);
  }
  const en = JSON.stringify(loadPrivacy('en'));
  for (const word of ['cookies', 'AdSense', 'jsDelivr', 'GitHub Pages', 'never sent']) {
    assert.ok(en.includes(word), `en privacy mentions ${word}`);
  }
});

test('개인정보처리방침 외부 링크는 https 주소다', () => {
  for (const lang of LANGS) {
    for (const section of loadPrivacy(lang).sections) {
      for (const link of section.links || []) {
        assert.ok(link.url.startsWith('https://'), `${lang} privacy link ${link.url}`);
      }
    }
  }
});

const GUIDE_SLUGS = ['year-end-tax-settlement', 'severance', 'unemployment-benefit', 'annual-leave', 'loan-repayment-methods', 'weekly-holiday-pay', 'military-service-period', 'korean-age', 'bmi', 'char-count', 'parental-leave'];
const GUIDE_SOURCE_SLUGS = ['year-end-tax-settlement', 'severance', 'unemployment-benefit', 'annual-leave', 'loan-repayment-methods', 'weekly-holiday-pay', 'military-service-period', 'korean-age', 'bmi', 'parental-leave'];

function loadGuide(slug) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'ko', 'guides', `${slug}.json`), 'utf8'));
}

function guideText(guide) {
  const parts = [guide.intro];
  for (const section of guide.sections) {
    parts.push(...section.paragraphs, ...(section.items || []));
  }
  return parts.join('');
}

test('가이드 목록 콘텐츠가 있다', () => {
  const hub = JSON.parse(fs.readFileSync(path.join(ROOT, 'ko', 'guides', 'index.json'), 'utf8'));
  for (const key of ['title', 'description', 'h1', 'intro']) {
    assert.equal(typeof hub[key], 'string', `hub ${key}`);
  }
  assert.ok(hub.title.length <= 60 && hub.description.length <= 160);
});

test('가이드 글에 필수 항목이 있다', () => {
  const toolSlugs = new Set(SLUGS);
  for (const slug of GUIDE_SLUGS) {
    const guide = loadGuide(slug);
    assert.equal(guide.slug, slug);
    for (const key of ['title', 'description', 'h1', 'intro', 'ctaText']) {
      assert.equal(typeof guide[key], 'string', `${slug} ${key}`);
    }
    assert.ok(toolSlugs.has(guide.toolSlug), `${slug} toolSlug`);
    assert.ok(guide.title.length <= 60, `${slug} title length`);
    assert.ok(guide.description.length <= 160, `${slug} description length`);
    assert.match(guide.updated, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(Array.isArray(guide.sections) && guide.sections.length >= 4, `${slug} sections`);
    for (const section of guide.sections) {
      assert.equal(typeof section.heading, 'string');
      assert.ok(Array.isArray(section.paragraphs) && section.paragraphs.length >= 1);
    }
  }
});

test('가이드 글은 충분한 분량이다', () => {
  for (const slug of GUIDE_SLUGS) {
    assert.ok(guideText(loadGuide(slug)).length >= 1200, `${slug} body length`);
  }
});

test('가이드 제목은 서로 다르다', () => {
  const titles = GUIDE_SLUGS.map((slug) => loadGuide(slug).title);
  assert.equal(new Set(titles).size, titles.length);
});

test('금융과 건강 가이드는 공식 출처를 가진다', () => {
  for (const slug of GUIDE_SOURCE_SLUGS) {
    const { sources } = loadGuide(slug);
    assert.ok(Array.isArray(sources) && sources.length >= 2, `${slug} sources`);
    for (const source of sources) {
      assert.equal(typeof source.title, 'string');
      assert.ok(source.url.startsWith('https://'), `${slug} source url`);
    }
  }
});

const EN_SOURCE_SLUGS = ['bmi', 'severance'];

test('영어 도구 페이지에도 계산 방식, 예시, 주의사항, 수정일이 있다', () => {
  for (const slug of SLUGS) {
    const tool = load('en', slug);
    assert.equal(typeof tool.formula, 'string', `en ${slug} formula`);
    assert.equal(typeof tool.example, 'string', `en ${slug} example`);
    assert.ok(Array.isArray(tool.notes) && tool.notes.length >= 2, `en ${slug} notes`);
    assert.match(tool.updated, /^\d{4}-\d{2}-\d{2}$/, `en ${slug} updated`);
  }
});

test('영어 계산 방식과 예시의 합계는 250자 이상이다', () => {
  for (const slug of SLUGS) {
    const tool = load('en', slug);
    assert.ok(tool.formula.length + tool.example.length >= 250, `en ${slug} body length`);
  }
});

test('영어 BMI와 퇴직금 페이지는 공식 출처 링크를 가진다', () => {
  for (const slug of EN_SOURCE_SLUGS) {
    const { sources } = load('en', slug);
    assert.ok(Array.isArray(sources) && sources.length >= 2, `en ${slug} sources`);
    for (const source of sources) {
      assert.equal(typeof source.title, 'string');
      assert.ok(source.url.startsWith('https://'), `en ${slug} source url`);
    }
  }
});

test('영어 BMI 출처에 WHO가, 퇴직금 출처에 고용노동부가 있다', () => {
  assert.ok(load('en', 'bmi').sources.some((s) => s.url.includes('who.int')));
  assert.ok(load('en', 'severance').sources.some((s) => s.url.includes('moel.go.kr')));
});

test('영어 퇴직금 페이지는 한국 기준과 원문이 한국어임을 밝힌다', () => {
  const tool = load('en', 'severance');
  assert.ok(tool.sources.some((s) => s.title.includes('in Korean')));
  assert.ok(JSON.stringify(tool.notes).includes('Korea'));
});

test('날짜 차이 라벨에 나머지 일수 이름이 있다', () => {
  for (const lang of LANGS) {
    assert.ok('remainderLabel' in load(lang, 'date-diff').labels, `${lang} remainderLabel`);
  }
});

function loadAbout(lang) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, lang, 'about.json'), 'utf8'));
}

test('소개 페이지 콘텐츠가 두 언어로 있다', () => {
  for (const lang of LANGS) {
    const page = loadAbout(lang);
    assert.equal(page.slug, 'about');
    assert.ok(page.title.length <= 60, `${lang} about title length`);
    assert.ok(page.description.length <= 160, `${lang} about description length`);
    assert.match(page.updated, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(typeof page.intro, 'string');
    assert.ok(Array.isArray(page.sections) && page.sections.length >= 4, `${lang} about sections`);
    for (const section of page.sections) {
      assert.equal(typeof section.heading, 'string');
      assert.ok(Array.isArray(section.paragraphs) && section.paragraphs.length >= 1);
    }
    assert.equal(typeof page.contact.heading, 'string');
    assert.equal(typeof page.contact.text, 'string');
  }
});

test('소개 페이지는 운영 원칙, 검증 방식, 면책을 다룬다', () => {
  const ko = JSON.stringify(loadAbout('ko'));
  for (const word of ['브라우저', '공식 자료', '전문가', '광고', '최종 수정일']) {
    assert.ok(ko.includes(word), `ko about mentions ${word}`);
  }
  const en = JSON.stringify(loadAbout('en'));
  for (const word of ['browser', 'official sources', 'professional advice', 'ads', 'last updated']) {
    assert.ok(en.toLowerCase().includes(word.toLowerCase()), `en about mentions ${word}`);
  }
});

test('퇴직금 라벨에 날짜, 상여금, 연차수당, 1년 미만 안내가 있다', () => {
  for (const lang of LANGS) {
    const { labels } = load(lang, 'severance');
    for (const key of ['hireDateLabel', 'leaveDateLabel', 'annualBonusLabel', 'annualLeavePayLabel', 'daysWorkedResultLabel', 'periodLabel', 'errorDateOrder', 'noticeUnderOneYear']) {
      assert.ok(key in labels, `${lang} severance label ${key}`);
    }
  }
});

test('대출 라벨에 상환 방식과 상환표 항목이 있다', () => {
  for (const lang of LANGS) {
    const { labels } = load(lang, 'loan-calculator');
    for (const key of ['methodLabel', 'methodEqualPayment', 'methodEqualPrincipal', 'methodBullet', 'lastPaymentLabel', 'scheduleLabel', 'colMonth', 'colPayment', 'colPrincipal', 'colInterest', 'colBalance']) {
      assert.ok(key in labels, `${lang} loan label ${key}`);
    }
  }
});

const EN_GUIDE_SLUGS = ['korea-take-home-pay', 'korean-severance-pay', 'korea-unemployment-benefits', 'korea-annual-leave', 'korea-weekly-holiday-pay', 'korean-age-explained', 'korean-bmi-categories'];

function loadEnGuide(slug) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'en', 'guides', `${slug}.json`), 'utf8'));
}

test('영어 가이드 목록 콘텐츠가 있다', () => {
  const hub = JSON.parse(fs.readFileSync(path.join(ROOT, 'en', 'guides', 'index.json'), 'utf8'));
  for (const key of ['title', 'description', 'h1', 'intro']) {
    assert.equal(typeof hub[key], 'string', `en hub ${key}`);
  }
  assert.ok(hub.title.length <= 60 && hub.description.length <= 160);
});

test('영어 가이드 글에 필수 항목과 충분한 분량, 공식 출처가 있다', () => {
  const toolSlugs = new Set(SLUGS);
  const koGuides = new Set(GUIDE_SLUGS);
  for (const slug of EN_GUIDE_SLUGS) {
    const guide = loadEnGuide(slug);
    assert.equal(guide.slug, slug);
    for (const key of ['title', 'description', 'h1', 'intro', 'ctaText']) {
      assert.equal(typeof guide[key], 'string', `en ${slug} ${key}`);
    }
    assert.ok(toolSlugs.has(guide.toolSlug), `en ${slug} toolSlug`);
    assert.ok(guide.title.length <= 60, `en ${slug} title length`);
    assert.ok(guide.description.length <= 160, `en ${slug} description length`);
    assert.match(guide.updated, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(guide.sections.length >= 4, `en ${slug} sections`);
    assert.ok(guideText(guide).length >= 2500, `en ${slug} body length`);
    assert.ok(guide.sources.length >= 2, `en ${slug} sources`);
    for (const source of guide.sources) {
      assert.ok(source.url.startsWith('https://'), `en ${slug} source url`);
    }
    if (guide.pair) assert.ok(koGuides.has(guide.pair), `en ${slug} pair`);
  }
});

test('가이드에는 게시일(published)이 있고 수정일보다 늦지 않다', () => {
  for (const [lang, slugs] of [['ko', GUIDE_SLUGS], ['en', EN_GUIDE_SLUGS]]) {
    for (const slug of slugs) {
      const guide = JSON.parse(fs.readFileSync(path.join(ROOT, lang, 'guides', `${slug}.json`), 'utf8'));
      assert.match(guide.published || '', /^\d{4}-\d{2}-\d{2}$/, `${lang}/${slug} published`);
      assert.ok(guide.published <= guide.updated, `${lang}/${slug} published <= updated`);
    }
  }
});

test('홈 제목과 설명이 충분히 구체적이다', () => {
  for (const lang of LANGS) {
    const ui = JSON.parse(fs.readFileSync(path.join(ROOT, 'ui', `${lang}.json`), 'utf8'));
    assert.ok(ui.homeTitle.length >= 20 && ui.homeTitle.length <= 60, `${lang} homeTitle length`);
    assert.ok(ui.homeDescription.length >= 70 && ui.homeDescription.length <= 160, `${lang} homeDescription length`);
  }
});

test('영어 법적 나이 가이드는 성년·음주·투표·운전·혼인·형사책임 나이를 다룬다', () => {
  const text = JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, 'en', 'guides', 'korean-age-explained.json'), 'utf8')));
  for (const word of ['vote', 'driver', 'marry', 'criminal', 'alcohol', 'adulthood']) {
    assert.ok(text.toLowerCase().includes(word), `mentions ${word}`);
  }
});

test('시급 계산기는 2026년과 2027년 최저임금을 모두 안내한다', () => {
  const text = JSON.stringify(load('ko', 'hourly-wage'));
  assert.ok(text.includes('10,320') && text.includes('10,700'));
});

test('날짜 더하기 페이지에 빠른 입력과 주요 날짜 표 문구가 있다', () => {
  for (const lang of ['ko', 'en']) {
    const { labels } = load(lang, 'date-add');
    for (const key of ['presetsLabel', 'milestonesHeading', 'milestonesCaption', 'colPeriod', 'colBefore', 'colAfter']) {
      assert.ok(key in labels, `${lang} date-add label ${key}`);
    }
    assert.match(labels.milestonesCaption, /\{date\}/, `${lang} caption placeholder`);
  }
});

test('한국어 첫 화면 설명은 네이버 권장 길이(80자) 이내다', () => {
  const ui = JSON.parse(fs.readFileSync(path.join(ROOT, 'ui', 'ko.json'), 'utf8'));
  assert.ok(ui.homeDescription.length <= 80, `ko homeDescription ${ui.homeDescription.length}자`);
});

test('예시 값 안내 문구가 두 언어에 있다', () => {
  for (const lang of LANGS) {
    const ui = JSON.parse(fs.readFileSync(path.join(ROOT, 'ui', `${lang}.json`), 'utf8'));
    assert.ok(ui.exampleHint && ui.exampleHint.length > 10, `${lang} exampleHint`);
  }
});
