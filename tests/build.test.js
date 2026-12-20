const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { buildSite } = require('../scripts/build');

const ROOT = path.join(__dirname, '..');
let outDir;

function read(relative) {
  return fs.readFileSync(path.join(outDir, relative), 'utf8');
}

before(() => {
  outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-build-'));
  buildSite({ rootDir: ROOT, outDir });
});

after(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

test('언어별 도구 페이지가 생성된다', () => {
  assert.ok(fs.existsSync(path.join(outDir, 'ko', 'bmi', 'index.html')));
  assert.ok(fs.existsSync(path.join(outDir, 'en', 'bmi', 'index.html')));
});

test('페이지의 html lang 속성이 언어와 같다', () => {
  assert.match(read('ko/bmi/index.html'), /<html lang="ko"/);
  assert.match(read('en/bmi/index.html'), /<html lang="en"/);
});

test('같은 도구의 다른 언어 주소를 hreflang으로 연결한다', () => {
  assert.match(read('ko/bmi/index.html'), /hreflang="en"/);
  assert.match(read('en/bmi/index.html'), /hreflang="ko"/);
});

test('사이트맵에 언어 연결 태그가 들어간다', () => {
  const sitemap = read('sitemap.xml');
  assert.match(sitemap, /<xhtml:link rel="alternate"/);
});

test('robots.txt에 사이트맵 위치가 있다', () => {
  assert.match(read('robots.txt'), /Sitemap: \S+\/sitemap\.xml/);
});

test('루트 안내 페이지가 두 언어 홈으로 링크한다', () => {
  const root = read('index.html');
  assert.match(root, /href="\/ko\/"/);
  assert.match(root, /href="\/en\/"/);
});

test('계산기 페이지에 폼 입력 칸이 있다', () => {
  const page = read('ko/loan-calculator/index.html');
  assert.match(page, /id="principal"/);
  assert.match(page, /id="rate"/);
  assert.match(page, /id="months"/);
});

test('페이지 수는 90 (루트 1, 404 1, 언어 홈 2, 도구 58, 개인정보 2, 이용약관 2, 소개 2, 연락처 2, 가이드 목록 2, 가이드 17)', () => {
  const result = buildSite({ rootDir: ROOT, outDir: fs.mkdtempSync(path.join(os.tmpdir(), 'site-count-')) });
  assert.equal(result.pages, 90);
});

test('로직 파일이 site/assets/logic에 복사된다', () => {
  assert.ok(fs.existsSync(path.join(outDir, 'assets', 'logic', 'finance.js')));
  assert.ok(fs.existsSync(path.join(outDir, 'assets', 'logic', 'text.js')));
});

test('도구 페이지가 로직 파일과 도구 스크립트를 불러온다', () => {
  const page = read('ko/loan-calculator/index.html');
  assert.match(page, /src="\/assets\/logic\/finance\.js\?v=[0-9a-f]{8}"/);
  assert.match(page, /src="\/assets\/tools\/loan-calculator\.js\?v=[0-9a-f]{8}"/);
});

test('도구 페이지에 라벨 데이터가 들어 있다', () => {
  assert.match(read('en/bmi/index.html'), /id="tool-labels"/);
});

test('스타일에 모바일 규칙과 다크 모드 규칙이 있다', () => {
  const css = fs.readFileSync(path.join(ROOT, 'assets', 'style.css'), 'utf8');
  assert.match(css, /@media \(max-width/);
  assert.match(css, /prefers-color-scheme: dark/);
});

test('영어 숫자 표기는 페이지 lang 속성을 따른다', () => {
  const js = fs.readFileSync(path.join(ROOT, 'assets', 'common.js'), 'utf8');
  assert.match(js, /Intl\.NumberFormat\(document\.documentElement\.lang\)/);
});

test('도구 페이지의 사이트 이름은 해당 언어 홈으로 연결된다', () => {
  assert.match(read('ko/bmi/index.html'), /class="site-name" href="\/ko\/"/);
  assert.match(read('en/bmi/index.html'), /class="site-name" href="\/en\/"/);
});

test('대출 원금 입력은 자동으로 콤마를 넣는다', () => {
  const common = fs.readFileSync(path.join(ROOT, 'assets', 'common.js'), 'utf8');
  const loan = fs.readFileSync(path.join(ROOT, 'assets', 'tools', 'loan-calculator.js'), 'utf8');
  assert.match(common, /function groupDigits/);
  assert.match(loan, /bindAmount\('principal'\)/);
});

test('퇴직금 임금 총액 입력은 자동으로 콤마를 넣는다', () => {
  const severance = fs.readFileSync(path.join(ROOT, 'assets', 'tools', 'severance.js'), 'utf8');
  assert.match(severance, /bindAmount\('wages'\)/);
});

test('도구 페이지는 카테고리 속성을 가진다', () => {
  assert.match(read('ko/loan-calculator/index.html'), /<main class="tool" data-category="calc">/);
  assert.match(read('ko/bmi/index.html'), /<main class="tool" data-category="calc">/);
  assert.match(read('ko/char-count/index.html'), /<main class="tool" data-category="text">/);
});

test('홈에 검색창, 분야 버튼, 많이 찾는 계산기, 분야별 묶음이 있다', () => {
  for (const lang of ['ko', 'en']) {
    const home = read(`${lang}/index.html`);
    assert.match(home, /<input[^>]* id="tool-search"[^>]* type="search"/, `${lang} search`);
    for (const filter of ['all', 'money', 'date', 'life', 'handy', 'text']) {
      assert.match(home, new RegExp(`<button[^>]* data-filter="${filter}"`), `${lang} filter ${filter}`);
    }
    const popular = home.match(/<section class="popular"[\s\S]*?<\/section>/);
    assert.ok(popular, `${lang} popular`);
    assert.equal((popular[0].match(/class="tool-card"/g) || []).length, 8, `${lang} popular count`);
    for (const group of ['money', 'date', 'life', 'handy', 'text']) {
      assert.match(home, new RegExp(`<section class="category" data-group="${group}"`), `${lang} group ${group}`);
    }
    assert.match(home, /<p id="search-empty"[^>]*hidden/, `${lang} empty message`);
    assert.match(home, /src="\/assets\/home\.js\?v=[0-9a-f]{8}"/, `${lang} home script`);
  }
});

test('홈의 모든 계산기 카드는 분야, 검색어, 아이콘을 가진다', () => {
  const home = read('ko/index.html');
  const groups = home.match(/<section class="category" data-group[\s\S]*?<\/section>/g);
  const cards = groups.join('').match(/<a class="tool-card"[^>]*>[\s\S]*?<\/a>/g);
  assert.equal(cards.length, 29);
  for (const card of cards) {
    assert.match(card, /data-group="(money|date|life|handy|text)"/);
    assert.match(card, /data-search="[^"]+"/);
    assert.match(card, /<svg class="icon"/);
  }
});

test('Pretendard 글꼴을 jsDelivr에서 불러오고 Google Fonts는 쓰지 않는다', () => {
  for (const page of ['ko/index.html', 'en/bmi/index.html', '404.html']) {
    const html = read(page);
    assert.match(html, /cdn\.jsdelivr\.net\/gh\/orioncactus\/pretendard@v1\.3\.9\//, page);
    assert.doesNotMatch(html, /fonts\.googleapis\.com/, page);
  }
});

test('모든 도구에 아이콘이 정해져 있다', () => {
  const { ICONS, TOOL_ICONS } = require('../scripts/lib/icons');
  const { TOOL_FORMS } = require('../scripts/lib/forms');
  for (const slug of Object.keys(TOOL_FORMS).concat(['char-count', 'case-convert', 'dedupe-lines', 'line-cleanup'])) {
    assert.ok(TOOL_ICONS[slug] && ICONS[TOOL_ICONS[slug]], slug);
  }
});

test('계산기 화면은 입력 카드와 결과 카드로 나뉜다', () => {
  for (const page of ['ko/take-home-pay/index.html', 'en/car-tax/index.html', 'ko/char-count/index.html']) {
    const html = read(page);
    const form = html.match(/<form class="tool-form" id="tool-form">([\s\S]*?)<\/form>/);
    assert.ok(form, page);
    assert.match(form[1], /<div class="input-card">[\s\S]*<\/div>\s*<div class="results"/, page);
  }
  assert.match(read('ko/take-home-pay/index.html'), /<div class="deduction-bars" id="deduction-bars"/);
});

test('스타일에 카테고리별 색 변수가 있다', () => {
  const css = fs.readFileSync(path.join(ROOT, 'assets', 'style.css'), 'utf8');
  assert.match(css, /\[data-category="calc"\]/);
  assert.match(css, /\[data-category="text"\]/);
});

test('스타일과 스크립트 주소에 버전 번호가 붙는다', () => {
  const page = read('ko/bmi/index.html');
  assert.match(page, /href="\/assets\/style\.css\?v=[0-9a-f]{8}"/);
  assert.match(page, /src="\/assets\/common\.js\?v=[0-9a-f]{8}"/);
  assert.match(page, /src="\/assets\/tools\/bmi\.js\?v=[0-9a-f]{8}"/);
});

test('한국어 도구 페이지에 확장 콘텐츠 섹션이 렌더링된다', () => {
  const page = read('ko/loan-calculator/index.html');
  assert.match(page, /<section class="formula">/);
  assert.match(page, /<section class="example">/);
  assert.match(page, /<section class="notes">/);
  assert.match(page, /<section class="sources">/);
  assert.match(page, /rel="noopener noreferrer"/);
  assert.match(page, /class="updated"[^>]*>[^<]*2026-10-29/);
});

test('출처가 없는 도구는 참고 자료 섹션을 만들지 않는다', () => {
  assert.doesNotMatch(read('ko/char-count/index.html'), /<section class="sources">/);
});

test('영어 도구 페이지에도 확장 콘텐츠 섹션이 렌더링된다', () => {
  const page = read('en/loan-calculator/index.html');
  assert.match(page, /<section class="formula">/);
  assert.match(page, /<section class="example">/);
  assert.match(page, /<section class="notes">/);
  assert.match(page, /class="updated"[^>]*>Last updated: 2026-10-29/);
});

test('영어 BMI와 퇴직금 페이지는 출처 섹션이 있고 텍스트 도구는 없다', () => {
  assert.match(read('en/bmi/index.html'), /<section class="sources">/);
  assert.match(read('en/severance/index.html'), /<section class="sources">/);
  assert.doesNotMatch(read('en/char-count/index.html'), /<section class="sources">/);
});

test('BMI 스크립트는 한국어 페이지에서 한국 기준을 쓴다', () => {
  const js = fs.readFileSync(path.join(ROOT, 'assets', 'tools', 'bmi.js'), 'utf8');
  assert.match(js, /documentElement\.lang === 'ko'/);
  assert.match(js, /'korea'/);
});

test('줄바꿈 정리 페이지에 합치기 체크박스가 있다', () => {
  assert.match(read('ko/line-cleanup/index.html'), /id="joinLines"/);
  assert.match(read('en/line-cleanup/index.html'), /id="joinLines"/);
});

function buildWithConfig(config) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-config-'));
  buildSite({ rootDir: ROOT, outDir: dir, config });
  return dir;
}

test('개인정보처리방침 페이지가 두 언어로 생성된다', () => {
  assert.match(read('ko/privacy/index.html'), /<html lang="ko"/);
  assert.match(read('en/privacy/index.html'), /<html lang="en"/);
  assert.match(read('ko/privacy/index.html'), /hreflang="en"/);
});

test('모든 푸터에 개인정보처리방침 링크가 있다', () => {
  assert.match(read('ko/bmi/index.html'), /href="\/ko\/privacy\/"/);
  assert.match(read('en/index.html'), /href="\/en\/privacy\/"/);
  assert.match(read('ko/privacy/index.html'), /href="\/ko\/privacy\/"/);
});

test('사이트맵에 개인정보처리방침 주소가 들어간다', () => {
  assert.match(read('sitemap.xml'), /\/ko\/privacy\//);
  assert.match(read('sitemap.xml'), /\/en\/privacy\//);
});

test('이용약관 페이지가 있고 푸터와 사이트맵에 연결된다', () => {
  const ko = read('ko/terms/index.html');
  assert.match(ko, /<h1>이용약관<\/h1>/);
  assert.match(ko, /<h2>계산 결과의 성격과 책임<\/h2>/);
  assert.doesNotMatch(ko, /<section class="contact">/);
  assert.match(read('en/terms/index.html'), /<h1>Terms of Use<\/h1>/);
  assert.match(read('ko/bmi/index.html'), /<a href="\/ko\/terms\/">이용약관<\/a>/);
  assert.match(read('en/index.html'), /<a href="\/en\/terms\/">Terms of use<\/a>/);
  assert.match(read('sitemap.xml'), /<loc>https:\/\/moatool\.com\/ko\/terms\/<\/loc>/);
});

test('소개 페이지 업데이트 기록과 문의 페이지가 최신이다', () => {
  assert.match(read('ko/about/index.html'), /<li>2026-12-14: /);
  assert.match(read('en/about/index.html'), /<li>2026-12-14: /);
  assert.match(read('ko/contact/index.html'), /<p class="updated">최종 수정일: 2026-12-14<\/p>/);
});

test('설정이 비어 있으면 광고 코드와 ads.txt를 만들지 않는다', () => {
  const dir = buildWithConfig({ adsensePublisherId: '', contactEmail: '' });
  assert.ok(!fs.existsSync(path.join(dir, 'ads.txt')));
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'ko', 'index.html'), 'utf8'), /adsbygoogle/);
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'ko', 'privacy', 'index.html'), 'utf8'), /mailto:/);
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'ko', 'index.html'), 'utf8'), /광고 서비스는 쿠키/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('게시자 ID가 있으면 ads.txt와 광고 코드가 생긴다', () => {
  const dir = buildWithConfig({ adsensePublisherId: 'pub-1234567890123456', contactEmail: 'hello@example.com' });
  assert.equal(
    fs.readFileSync(path.join(dir, 'ads.txt'), 'utf8').trim(),
    'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0'
  );
  for (const page of ['index.html', 'ko/index.html', 'en/bmi/index.html', 'ko/privacy/index.html']) {
    assert.match(
      fs.readFileSync(path.join(dir, page), 'utf8'),
      /adsbygoogle\.js\?client=ca-pub-1234567890123456/,
      page
    );
  }
  assert.match(fs.readFileSync(path.join(dir, 'ko', 'index.html'), 'utf8'), /광고 서비스는 쿠키/);
  assert.match(fs.readFileSync(path.join(dir, 'ko', 'privacy', 'index.html'), 'utf8'), /mailto:hello@example\.com/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('형식이 잘못된 게시자 ID나 이메일은 빌드를 중단한다', () => {
  assert.throws(() => buildWithConfig({ adsensePublisherId: 'ca-pub-123', contactEmail: '' }), /adsensePublisherId/);
  assert.throws(() => buildWithConfig({ adsensePublisherId: '', contactEmail: 'not-an-email' }), /contactEmail/);
});

test('네이버 소유 확인 값이 있으면 모든 페이지 head에 메타 태그가 들어간다', () => {
  const token = '039452e4a2ed6ef92166e9a02eaa07735279ac95';
  const dir = buildWithConfig({ adsensePublisherId: '', contactEmail: '', naverSiteVerification: token });
  for (const page of ['index.html', 'ko/index.html', 'en/index.html', 'ko/bmi/index.html', 'en/privacy/index.html']) {
    assert.match(
      fs.readFileSync(path.join(dir, page), 'utf8'),
      new RegExp(`<meta name="naver-site-verification" content="${token}" />`),
      page
    );
  }
  fs.rmSync(dir, { recursive: true, force: true });
});

test('네이버 소유 확인 값이 비어 있으면 메타 태그를 만들지 않는다', () => {
  const dir = buildWithConfig({ adsensePublisherId: '', contactEmail: '', naverSiteVerification: '' });
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'ko', 'index.html'), 'utf8'), /naver-site-verification/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('형식이 잘못된 네이버 소유 확인 값은 빌드를 중단한다', () => {
  assert.throws(
    () => buildWithConfig({ adsensePublisherId: '', contactEmail: '', naverSiteVerification: '"><script>' }),
    /naverSiteVerification/
  );
});

test('한국어 가이드 목록과 글 페이지가 생성된다', () => {
  assert.ok(fs.existsSync(path.join(outDir, 'ko', 'guides', 'index.html')));
  for (const slug of ['loan-repayment-methods', 'bmi', 'char-count']) {
    const page = read(`ko/guides/${slug}/index.html`);
    assert.match(page, /<html lang="ko"/);
    assert.match(page, /<main class="guide"/);
    assert.doesNotMatch(page, /<link rel="alternate" hreflang="en"/);
    assert.match(page, /class="lang-switch" href="\/en\/guides\/"/);
  }
});

test('영어 가이드 목록과 글 페이지가 생성된다', () => {
  const hub = read('en/guides/index.html');
  assert.match(hub, /<html lang="en"/);
  assert.match(hub, /href="\/en\/guides\/korean-severance-pay\/"/);
  assert.match(hub, /href="\/en\/guides\/korean-bmi-categories\/"/);
  assert.match(hub, /<link rel="alternate" hreflang="ko" href="https:\/\/moatool\.com\/ko\/guides\/">/);
  for (const slug of ['korean-severance-pay', 'korean-bmi-categories']) {
    const page = read(`en/guides/${slug}/index.html`);
    assert.match(page, /<html lang="en"/);
    assert.match(page, /<main class="guide"/);
    assert.match(page, /<section class="sources">/);
    assert.doesNotMatch(page, /undefined/);
  }
  assert.match(read('en/guides/korean-severance-pay/index.html'), /class="cta" href="\/en\/severance\/"/);
  assert.match(read('en/guides/korean-bmi-categories/index.html'), /class="cta" href="\/en\/bmi\/"/);
});

test('짝이 있는 가이드는 hreflang과 언어 전환으로 서로 연결된다', () => {
  const ko = read('ko/guides/severance/index.html');
  const en = read('en/guides/korean-severance-pay/index.html');
  assert.match(ko, /hreflang="en" href="https:\/\/moatool\.com\/en\/guides\/korean-severance-pay\/"/);
  assert.match(ko, /class="lang-switch" href="\/en\/guides\/korean-severance-pay\/"/);
  assert.match(en, /hreflang="ko" href="https:\/\/moatool\.com\/ko\/guides\/severance\/"/);
  assert.match(en, /class="lang-switch" href="\/ko\/guides\/severance\/"/);
});

test('짝이 없는 영어 가이드는 x-default로 자기 주소를 쓴다', () => {
  const page = read('en/guides/korean-bmi-categories/index.html');
  assert.match(page, /hreflang="x-default" href="https:\/\/moatool\.com\/en\/guides\/korean-bmi-categories\/"/);
  assert.match(page, /class="lang-switch" href="\/ko\/guides\/"/);
});

test('가이드 글에서 연결된 도구로 이동하는 링크가 있다', () => {
  assert.match(read('ko/guides/severance/index.html'), /class="cta" href="\/ko\/severance\/"/);
  assert.match(read('ko/guides/loan-repayment-methods/index.html'), /class="cta" href="\/ko\/loan-calculator\/"/);
});

test('도구 페이지에서 관련 가이드로 이동하는 링크가 있다', () => {
  assert.match(read('ko/severance/index.html'), /href="\/ko\/guides\/severance\/"/);
  assert.match(read('ko/loan-calculator/index.html'), /href="\/ko\/guides\/loan-repayment-methods\/"/);
  assert.match(read('ko/bmi/index.html'), /href="\/ko\/guides\/bmi\/"/);
  assert.match(read('ko/char-count/index.html'), /href="\/ko\/guides\/char-count\/"/);
  assert.doesNotMatch(read('ko/date-diff/index.html'), /class="related-guide"/);
  assert.match(read('en/severance/index.html'), /href="\/en\/guides\/korean-severance-pay\/"/);
  assert.match(read('en/bmi/index.html'), /href="\/en\/guides\/korean-bmi-categories\/"/);
  assert.doesNotMatch(read('en/loan-calculator/index.html'), /class="related-guide"/);
});

test('두 언어 홈과 푸터에 가이드가 보인다', () => {
  for (const lang of ['ko', 'en']) {
    const home = read(`${lang}/index.html`);
    assert.match(home, /data-category="guide"/);
    assert.match(home, new RegExp(`<footer[\\s\\S]*href="/${lang}/guides/"[\\s\\S]*</footer>`));
  }
  assert.match(read('en/index.html'), /href="\/en\/guides\/korean-severance-pay\/"/);
});

test('사이트맵에 두 언어 가이드 주소가 들어간다', () => {
  const sitemap = read('sitemap.xml');
  assert.match(sitemap, /<loc>https:\/\/moatool\.com\/ko\/guides\/<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/moatool\.com\/ko\/guides\/severance\/<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/moatool\.com\/en\/guides\/<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/moatool\.com\/en\/guides\/korean-bmi-categories\/<\/loc>/);
});

test('가이드 글에 출처 링크와 수정일이 렌더링된다', () => {
  const page = read('ko/guides/severance/index.html');
  assert.match(page, /<section class="sources">/);
  assert.match(page, /rel="noopener noreferrer"/);
  assert.match(page, /class="updated"/);
});

test('영어 대출 계산기는 소수점 둘째 자리까지 보여 주고 한국어는 정수로 보여 준다', () => {
  const common = fs.readFileSync(path.join(ROOT, 'assets', 'common.js'), 'utf8');
  const loan = fs.readFileSync(path.join(ROOT, 'assets', 'tools', 'loan-calculator.js'), 'utf8');
  assert.match(common, /function fmtMoney/);
  assert.match(loan, /documentElement\.lang === 'ko' \? 0 : 2/);
  assert.match(loan, /fmtMoney/);
  assert.match(loan, /decimals/);
});

test('날짜 차이 페이지에 나머지 일수 결과 칸이 있다', () => {
  assert.match(read('ko/date-diff/index.html'), /<output id="remainder">/);
  assert.match(read('en/date-diff/index.html'), /<output id="remainder">/);
});

test('모든 페이지 head에 파비콘 링크가 있다', () => {
  for (const page of ['index.html', 'ko/index.html', 'en/bmi/index.html', 'ko/guides/bmi/index.html', 'ko/privacy/index.html']) {
    const html = read(page);
    assert.match(html, /<link rel="icon" href="\/assets\/favicon\.svg\?v=[0-9a-f]{8}" type="image\/svg\+xml">/, page);
    assert.match(html, /<link rel="icon" href="\/favicon\.ico" sizes="48x48">/, page);
    assert.match(html, /<link rel="apple-touch-icon" href="\/assets\/apple-touch-icon\.png\?v=[0-9a-f]{8}">/, page);
  }
});

test('파비콘 파일이 올바른 형식으로 생성된다', () => {
  const svg = read('assets/favicon.svg');
  assert.match(svg, /<svg[^>]*viewBox="0 0 64 64"/);
  assert.match(svg, /fill="#2563eb"/);
  const ico = fs.readFileSync(path.join(outDir, 'favicon.ico'));
  assert.deepEqual([...ico.subarray(0, 4)], [0, 0, 1, 0]);
  assert.equal(ico[6], 48);
  assert.equal(ico[7], 48);
  const png = fs.readFileSync(path.join(outDir, 'assets', 'apple-touch-icon.png'));
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(png.readUInt32BE(16), 180);
  assert.equal(png.readUInt32BE(20), 180);
});

test('소개 페이지가 두 언어로 생성되고 서로 연결된다', () => {
  const ko = read('ko/about/index.html');
  const en = read('en/about/index.html');
  assert.match(ko, /<html lang="ko"/);
  assert.match(en, /<html lang="en"/);
  assert.match(ko, /<link rel="alternate" hreflang="en" href="https:\/\/moatool\.com\/en\/about\/">/);
  assert.match(ko, /<main class="about">/);
});

test('소개 페이지에 문의 이메일이 설정에 따라 표시된다', () => {
  const withMail = buildWithConfig({ adsensePublisherId: '', contactEmail: 'hello@example.com' });
  assert.match(fs.readFileSync(path.join(withMail, 'ko', 'about', 'index.html'), 'utf8'), /mailto:hello@example\.com/);
  fs.rmSync(withMail, { recursive: true, force: true });
  const noMail = buildWithConfig({ adsensePublisherId: '', contactEmail: '' });
  assert.doesNotMatch(fs.readFileSync(path.join(noMail, 'ko', 'about', 'index.html'), 'utf8'), /mailto:/);
  fs.rmSync(noMail, { recursive: true, force: true });
});

test('모든 페이지 헤더에 메뉴가 있다', () => {
  for (const page of ['ko/index.html', 'ko/bmi/index.html', 'ko/guides/severance/index.html', 'ko/privacy/index.html', 'ko/about/index.html']) {
    const html = read(page);
    assert.match(html, /<nav class="site-nav"/, page);
    assert.match(html, /<a href="\/ko\/">도구<\/a>/, page);
    assert.match(html, /<a href="\/ko\/guides\/">가이드<\/a>/, page);
    assert.match(html, /<a href="\/ko\/about\/">소개<\/a>/, page);
  }
  for (const page of ['en/index.html', 'en/bmi/index.html', 'en/about/index.html', 'en/guides/index.html']) {
    const html = read(page);
    assert.match(html, /<a href="\/en\/">Tools<\/a>/, page);
    assert.match(html, /<a href="\/en\/guides\/">Guides<\/a>/, page);
    assert.match(html, /<a href="\/en\/about\/">About<\/a>/, page);
  }
});

test('푸터에 소개 링크가 있고 사이트맵에 소개 주소가 있다', () => {
  assert.match(read('ko/bmi/index.html'), /<footer[\s\S]*href="\/ko\/about\/"[\s\S]*<\/footer>/);
  assert.match(read('en/index.html'), /<footer[\s\S]*href="\/en\/about\/"[\s\S]*<\/footer>/);
  assert.match(read('sitemap.xml'), /<loc>https:\/\/moatool\.com\/ko\/about\/<\/loc>/);
  assert.match(read('sitemap.xml'), /<loc>https:\/\/moatool\.com\/en\/about\/<\/loc>/);
});

test('퇴직금 계산기는 입사일과 퇴직일, 상여금, 연차수당을 입력받는다', () => {
  for (const lang of ['ko', 'en']) {
    const page = read(`${lang}/severance/index.html`);
    for (const id of ['hireDate', 'leaveDate', 'wages', 'annualBonus', 'annualLeavePay']) {
      assert.match(page, new RegExp(`id="${id}"`), `${lang} ${id}`);
    }
    for (const id of ['severance', 'dailyWage', 'daysWorked', 'period']) {
      assert.match(page, new RegExp(`<output id="${id}">`), `${lang} output ${id}`);
    }
    assert.doesNotMatch(page, /id="daysLast3"/, `${lang} old input removed`);
    assert.match(page, /type="date"/);
  }
});

test('대출 계산기에 상환 방식 선택과 월별 상환표가 있다', () => {
  for (const lang of ['ko', 'en']) {
    const page = read(`${lang}/loan-calculator/index.html`);
    assert.match(page, /<select id="method"/, lang);
    for (const value of ['equalPayment', 'equalPrincipal', 'bullet']) {
      assert.match(page, new RegExp(`<option value="${value}"`), `${lang} ${value}`);
    }
    assert.match(page, /<output id="lastPayment">/, lang);
    assert.match(page, /<details class="schedule"/, lang);
    assert.match(page, /<tbody id="schedule-body">/, lang);
  }
});

test('날짜 더하기 페이지가 두 언어로 생성되고 홈과 사이트맵에 들어간다', () => {
  for (const lang of ['ko', 'en']) {
    const page = read(`${lang}/date-add/index.html`);
    assert.match(page, /<input id="start"[^>]*type="date"/);
    assert.match(page, /<input id="days"[^>]*inputmode="numeric"/);
    assert.match(page, /<input id="includeStart"[^>]*type="checkbox"/);
    assert.match(page, /<output id="resultDate">/);
    assert.match(page, /\/assets\/logic\/date\.js/);
    assert.match(read(`${lang}/index.html`), new RegExp(`href="/${lang}/date-add/"`));
  }
  assert.match(read('sitemap.xml'), /https:\/\/moatool\.com\/ko\/date-add\//);
});

test('날짜 더하기 페이지에 빠른 입력 버튼과 주요 날짜 표가 있다', () => {
  for (const lang of ['ko', 'en']) {
    const page = read(`${lang}/date-add/index.html`);
    for (const days of ['100', '1000', '-100', '-1000']) {
      assert.match(page, new RegExp(`<button type="button" class="preset" data-days="${days}">`), `${lang} ${days}`);
    }
    assert.match(page, /<section class="milestones" id="milestones"/, lang);
    assert.match(page, /<caption id="milestones-caption">/, lang);
    assert.match(page, /<tbody id="milestones-body">/, lang);
  }
});

test('날짜 더하기 주요 날짜 표는 빌드할 때 미리 채워져 HTML에서도 보인다', () => {
  for (const lang of ['ko', 'en']) {
    const page = read(`${lang}/date-add/index.html`);
    assert.doesNotMatch(page, /<section class="milestones" id="milestones" hidden>/, lang);
    const body = page.match(/<tbody id="milestones-body">([\s\S]*?)<\/tbody>/)[1];
    assert.equal((body.match(/<tr>/g) || []).length, 5, lang);
    assert.match(body, /<th scope="row">1000\s?(일|days)<\/th>/, lang);
    assert.match(page, /<caption id="milestones-caption">[^<]*\d{4}[^<]*<\/caption>/, lang);
  }
});

test('글자수 세기 페이지에 바이트 결과 칸이 있다', () => {
  const page = read('ko/char-count/index.html');
  assert.match(page, /<output id="bytesKr">/);
  assert.match(page, /<output id="bytesUtf8">/);
});

test('텍스트 변환 결과에는 복사 버튼이 있고 계산기에는 없다', () => {
  for (const slug of ['case-convert', 'line-cleanup', 'dedupe-lines']) {
    for (const lang of ['ko', 'en']) {
      assert.match(read(`${lang}/${slug}/index.html`), /<button type="button" class="copy-btn" data-copy="output"[^>]*>/, `${lang}/${slug}`);
    }
  }
  assert.match(read('ko/case-convert/index.html'), /data-copied="복사했습니다"/);
  assert.doesNotMatch(read('ko/bmi/index.html'), /data-copy=/);
});

test('새 계산기 5개가 두 언어로 생성되고 알맞은 로직 파일을 불러온다', () => {
  const logic = {
    'hourly-wage': 'finance',
    'korean-age': 'date',
    'discharge-date': 'date',
    pyeong: 'units',
    percent: 'units',
  };
  for (const [slug, file] of Object.entries(logic)) {
    for (const lang of ['ko', 'en']) {
      const page = read(`${lang}/${slug}/index.html`);
      assert.match(page, new RegExp(`/assets/logic/${file}\.js`), `${lang}/${slug}`);
      assert.match(page, new RegExp(`/assets/tools/${slug}\.js`), `${lang}/${slug}`);
      assert.match(read(`${lang}/index.html`), new RegExp(`href="/${lang}/${slug}/"`));
    }
  }
  assert.ok(fs.existsSync(path.join(outDir, 'assets', 'logic', 'units.js')));
});

test('시급 계산기는 주휴수당 포함이 기본으로 켜져 있다', () => {
  assert.match(read('ko/hourly-wage/index.html'), /<input id="includeHoliday" name="includeHoliday" type="checkbox" checked>/);
  assert.match(read('ko/line-cleanup/index.html'), /<input id="joinLines" name="joinLines" type="checkbox">/);
});

test('계산기에는 결과 링크 복사 버튼이 있고 텍스트 도구에는 없다', () => {
  for (const slug of ['loan-calculator', 'date-add', 'discharge-date', 'percent']) {
    const page = read(`ko/${slug}/index.html`);
    assert.match(page, /data-share/, slug);
    assert.match(page, /class="share-hint"/, slug);
  }
  assert.match(read('ko/date-add/index.html'), /data-copied="링크를 복사했습니다"/);
  assert.doesNotMatch(read('ko/char-count/index.html'), /data-share/);
});

test('기준일 입력은 공유 링크에서 빠진다', () => {
  assert.match(read('ko/discharge-date/index.html'), /<input id="on" name="on" type="date" data-no-share>/);
  assert.match(read('ko/korean-age/index.html'), /<input id="on" name="on" type="date" data-no-share>/);
  assert.match(read('ko/discharge-date/index.html'), /<input id="enlist" name="enlist" type="date"/);
  assert.doesNotMatch(read('ko/discharge-date/index.html'), /<input id="enlist"[^>]*data-no-share/);
});

test('새 가이드가 도구와 연결되고 만 나이 가이드는 두 언어가 짝을 이룬다', () => {
  assert.match(read('ko/hourly-wage/index.html'), /href="\/ko\/guides\/weekly-holiday-pay\/"/);
  assert.match(read('ko/korean-age/index.html'), /href="\/ko\/guides\/korean-age\/"/);
  assert.match(read('en/korean-age/index.html'), /href="\/en\/guides\/korean-age-explained\/"/);
  assert.match(read('ko/guides/weekly-holiday-pay/index.html'), /class="cta" href="\/ko\/hourly-wage\/"/);
  assert.match(read('ko/guides/korean-age/index.html'), /hreflang="en" href="https:\/\/moatool\.com\/en\/guides\/korean-age-explained\/"/);
  assert.match(read('en/guides/korean-age-explained/index.html'), /class="lang-switch" href="\/ko\/guides\/korean-age\/"/);
});

test('모든 언어 페이지에 공유 미리보기(Open Graph) 태그가 있다', () => {
  const pages = {
    'ko/index.html': 'https://moatool.com/ko/',
    'ko/hourly-wage/index.html': 'https://moatool.com/ko/hourly-wage/',
    'en/korean-age/index.html': 'https://moatool.com/en/korean-age/',
    'ko/guides/weekly-holiday-pay/index.html': 'https://moatool.com/ko/guides/weekly-holiday-pay/',
    'en/about/index.html': 'https://moatool.com/en/about/',
  };
  for (const [page, url] of Object.entries(pages)) {
    const html = read(page);
    const title = html.match(/<title>([^<]*)<\/title>/)[1];
    assert.ok(html.includes(`<meta property="og:title" content="${title}">`), page);
    assert.match(html, /<meta property="og:description" content="[^"]+">/, page);
    assert.ok(html.includes(`<meta property="og:url" content="${url}">`), page);
    assert.match(html, /<meta property="og:image" content="https:\/\/moatool\.com\/assets\/og-(ko|en)\.png">/, page);
    assert.match(html, /<meta property="og:site_name" content="[^"]+">/, page);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/, page);
  }
  assert.match(read('ko/guides/weekly-holiday-pay/index.html'), /<meta property="og:type" content="article">/);
  assert.match(read('ko/hourly-wage/index.html'), /<meta property="og:type" content="website">/);
  assert.match(read('ko/index.html'), /<meta property="og:locale" content="ko_KR">/);
  assert.match(read('en/index.html'), /<meta property="og:locale" content="en_US">/);
  assert.match(read('en/index.html'), /og-en\.png/);
});

test('공유 미리보기 이미지는 1200x630 PNG다', () => {
  for (const lang of ['ko', 'en']) {
    const png = fs.readFileSync(path.join(outDir, 'assets', `og-${lang}.png`));
    assert.equal(png.subarray(1, 4).toString('ascii'), 'PNG');
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
  }
});

test('가이드 RSS가 언어별로 생성되고 페이지에서 연결된다', () => {
  const ko = read('ko/guides/rss.xml');
  assert.match(ko, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<rss version="2\.0"/);
  assert.match(ko, /<link>https:\/\/moatool\.com\/ko\/guides\/<\/link>/);
  assert.match(ko, /<item>[\s\S]*<link>https:\/\/moatool\.com\/ko\/guides\/weekly-holiday-pay\/<\/link>[\s\S]*<\/item>/);
  assert.match(ko, /<pubDate>[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} 00:00:00 \+0900<\/pubDate>/);
  assert.equal((ko.match(/<item>/g) || []).length, 11);
  assert.equal((read('en/guides/rss.xml').match(/<item>/g) || []).length, 7);
  assert.match(read('ko/guides/index.html'), /<link rel="alternate" type="application\/rss\+xml" title="[^"]+" href="https:\/\/moatool\.com\/ko\/guides\/rss\.xml">/);
  assert.match(read('ko/guides/severance/index.html'), /type="application\/rss\+xml"/);
  assert.match(read('en/guides/index.html'), /href="https:\/\/moatool\.com\/en\/guides\/rss\.xml"/);
});

test('루트 주소는 이동 없이 한국어 홈을 보여 주고 대표 주소는 /ko/다', () => {
  const html = read('index.html');
  assert.match(html, /<html lang="ko">/);
  assert.doesNotMatch(html, /location\.replace/);
  assert.doesNotMatch(html, /http-equiv="refresh"/);
  assert.match(html, /<main class="home">/);
  assert.match(html, /href="\/ko\/hourly-wage\/"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/moatool\.com\/ko\/">/);
  assert.match(html, /<meta property="og:url" content="https:\/\/moatool\.com\/ko\/">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/moatool\.com\/assets\/og-ko\.png">/);
});

test('도구 페이지 아래에 관련 도구 카드가 같은 언어로 연결된다', () => {
  const ko = read('ko/hourly-wage/index.html');
  assert.match(ko, /<section class="related-tools">/);
  assert.match(ko, /<section class="related-tools">[\s\S]*href="\/ko\/severance\/"[\s\S]*<\/section>/);
  assert.match(read('en/korean-age/index.html'), /<section class="related-tools">[\s\S]*href="\/en\/date-diff\/"/);
  assert.match(read('ko/char-count/index.html'), /<section class="related-tools">[\s\S]*href="\/ko\/line-cleanup\/"/);
  for (const slug of ['loan-calculator', 'percent', 'dedupe-lines', 'discharge-date']) {
    const page = read(`ko/${slug}/index.html`);
    const section = page.match(/<section class="related-tools">([\s\S]*?)<\/section>/)[1];
    const links = section.match(/href="\/ko\/[a-z-]+\/"/g) || [];
    assert.ok(links.length >= 2 && links.length <= 3, `${slug} has 2-3 related tools`);
    assert.ok(!section.includes(`href="/ko/${slug}/"`), `${slug} does not link to itself`);
  }
});

test('404 페이지는 검색에서 빠지고 두 언어 홈과 주요 도구로 안내한다', () => {
  const html = read('404.html');
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /href="\/ko\/"/);
  assert.match(html, /href="\/en\/"/);
  assert.match(html, /href="\/ko\/hourly-wage\/"/);
  assert.match(html, /\/assets\/style\.css\?v=/);
  assert.doesNotMatch(read('sitemap.xml'), /404/);
});

test('소개 페이지에 업데이트 기록과 기준 갱신 일정이 있다', () => {
  const ko = read('ko/about/index.html');
  assert.match(ko, /<h2>업데이트 기록<\/h2>/);
  assert.match(ko, /<h2>기준 갱신 일정<\/h2>/);
  assert.match(read('en/about/index.html'), /<h2>Update history<\/h2>/);
});

test('실업급여 계산기가 두 언어로 생성되고 1일 소정근로시간 기본값은 8이다', () => {
  for (const lang of ['ko', 'en']) {
    const page = read(`${lang}/unemployment-benefit/index.html`);
    assert.match(page, /\/assets\/logic\/finance\.js/);
    assert.match(page, /<input id="dailyHours" name="dailyHours" type="text" inputmode="decimal" value="8">/);
    assert.match(page, /<output id="dailyBenefit">/);
  }
  assert.match(read('ko/severance/index.html'), /<section class="related-tools">[\s\S]*href="\/ko\/unemployment-benefit\/"/);
});

test('연봉 실수령액 계산기가 두 언어로 생성되고 국세청 표가 든 로직 파일을 불러온다', () => {
  for (const lang of ['ko', 'en']) {
    const page = read(`${lang}/take-home-pay/index.html`);
    assert.match(page, /\/assets\/logic\/salary\.js/);
    assert.match(page, /<input id="nonTaxable" name="nonTaxable" type="text" inputmode="decimal" value="200,000">/);
    assert.match(page, /<input id="family" name="family" type="text" inputmode="numeric" value="1">/);
    assert.match(page, /<output id="monthlyNet">/);
  }
  assert.ok(fs.existsSync(path.join(outDir, 'assets', 'logic', 'salary.js')));
  assert.match(read('ko/index.html'), /href="\/ko\/take-home-pay\/"/);
});

test('연차 계산기가 두 언어로 생성되고 기준일은 공유 링크에서 빠지며 가이드와 연결된다', () => {
  for (const lang of ['ko', 'en']) {
    const page = read(`${lang}/annual-leave/index.html`);
    assert.match(page, /\/assets\/logic\/date\.js/);
    assert.match(page, /<input id="on" name="on" type="date" data-no-share>/);
    assert.match(page, /<output id="leaveNow">/);
  }
  assert.match(read('ko/annual-leave/index.html'), /href="\/ko\/guides\/annual-leave\/"/);
  assert.match(read('ko/guides/annual-leave/index.html'), /class="cta" href="\/ko\/annual-leave\/"/);
});

function jsonLdOf(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  return blocks.map((m) => JSON.parse(m[1]));
}

function graphTypes(html) {
  return jsonLdOf(html).flatMap((d) => (d['@graph'] || [d]).map((n) => n['@type']));
}

test('사이트 이름은 한국어 모아툴, 영어 moatool로 통일된다', () => {
  assert.match(read('ko/index.html'), /<meta property="og:site_name" content="모아툴">/);
  assert.match(read('en/index.html'), /<meta property="og:site_name" content="moatool">/);
  assert.match(read('ko/index.html'), /<title>모아툴 \| [^<]+<\/title>/);
  assert.doesNotMatch(read('ko/about/index.html'), /무료 도구<\/title>/);
  assert.doesNotMatch(read('en/guides/index.html'), /Toolbox/);
});

test('홈에는 WebSite와 Organization 구조화 데이터가 있다', () => {
  const types = graphTypes(read('ko/index.html'));
  assert.ok(types.includes('WebSite') && types.includes('Organization'), types.join(','));
  const graph = jsonLdOf(read('ko/index.html'))[0]['@graph'];
  const site = graph.find((n) => n['@type'] === 'WebSite');
  assert.equal(site.name, '모아툴');
  assert.deepEqual(site.alternateName, ['moatool', 'moatool.com']);
  assert.equal(site.url, 'https://moatool.com/');
});

test('도구 페이지에는 WebApplication과 BreadcrumbList가 있다', () => {
  const html = read('ko/take-home-pay/index.html');
  const graph = jsonLdOf(html)[0]['@graph'];
  const app = graph.find((n) => n['@type'] === 'WebApplication');
  assert.equal(app.url, 'https://moatool.com/ko/take-home-pay/');
  assert.equal(app.isAccessibleForFree, true);
  assert.equal(app.offers.price, '0');
  const crumbs = graph.find((n) => n['@type'] === 'BreadcrumbList');
  assert.equal(crumbs.itemListElement.length, 2);
  assert.equal(crumbs.itemListElement[1].item, 'https://moatool.com/ko/take-home-pay/');
});

test('가이드에는 Article 구조화 데이터와 작성·게시·수정 정보가 있다', () => {
  const html = read('ko/guides/annual-leave/index.html');
  const graph = jsonLdOf(html)[0]['@graph'];
  const article = graph.find((n) => n['@type'] === 'Article');
  assert.equal(article.datePublished, '2026-11-13');
  assert.match(article.dateModified, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(article.citation.length >= 2);
  assert.equal(graph.find((n) => n['@type'] === 'BreadcrumbList').itemListElement.length, 3);
  assert.match(html, /<p class="byline">[^<]*모아툴[^<]*2026-11-13[^<]*<\/p>/);
  assert.match(read('en/guides/korean-age-explained/index.html'), /<p class="byline">By Toolkeeper/);
});

test('소개 페이지는 AboutPage, 구조화 데이터 JSON은 </script>를 깨지 않게 이스케이프한다', () => {
  assert.ok(graphTypes(read('ko/about/index.html')).includes('AboutPage'));
  for (const page of ['ko/index.html', 'ko/take-home-pay/index.html', 'en/guides/korean-severance-pay/index.html']) {
    const html = read(page);
    const raw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
    assert.doesNotMatch(raw, /</, page);
  }
});

test('도구 페이지는 계산기를 제목 바로 아래에 두고 설명은 그 뒤에 둔다', () => {
  const html = read('ko/unemployment-benefit/index.html');
  const h1 = html.indexOf('<h1>');
  const form = html.indexOf('<form class="tool-form"');
  const intro = html.indexOf('<div class="intro">');
  assert.ok(h1 < form && form < intro, `h1 ${h1}, form ${form}, intro ${intro}`);
});

test('사이트맵의 모든 주소에 수정일(lastmod)이 있다', () => {
  const sitemap = read('sitemap.xml');
  const urls = sitemap.match(/<url>[\s\S]*?<\/url>/g);
  for (const url of urls) {
    assert.match(url, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/, url.slice(0, 80));
  }
  const { updated } = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'ko', 'guides', 'annual-leave.json'), 'utf8'));
  assert.ok(sitemap.includes(`<loc>https://moatool.com/ko/guides/annual-leave/</loc>\n    <lastmod>${updated}</lastmod>`));
});

test('도구 페이지의 발행자는 같은 구조화 데이터 안에서 모아툴로 확인된다', () => {
  const graph = jsonLdOf(read('ko/take-home-pay/index.html'))[0]['@graph'];
  const org = graph.find((n) => n['@type'] === 'Organization');
  assert.equal(org.name, '모아툴');
  assert.equal(graph.find((n) => n['@type'] === 'WebApplication').publisher['@id'], org['@id']);
});

test('연봉 실수령액 페이지에 연봉별 실수령액 표가 있다', () => {
  const { takeHomePay } = require('../src/logic/salary');
  const expected = takeHomePay({ annualSalary: 40000000, monthlyNonTaxable: 200000, family: 1, children: 0 });
  const ko = read('ko/take-home-pay/index.html');
  assert.match(ko, /<section class="salary-table">[\s\S]*<table class="data-table">/);
  assert.ok(ko.includes(expected.monthlyNet.toLocaleString('ko-KR')), 'ko row for 40,000,000');
  assert.equal((ko.match(/<tr>/g) || []).length >= 12, true);
  assert.match(read('en/take-home-pay/index.html'), /<section class="salary-table">/);
  assert.doesNotMatch(read('ko/hourly-wage/index.html'), /class="salary-table"/);
});

test('연락처 페이지가 두 언어로 있고 푸터와 사이트맵에서 연결된다', () => {
  for (const lang of ['ko', 'en']) {
    const page = read(`${lang}/contact/index.html`);
    assert.match(page, /<main class="about">/);
    assert.match(page, /mailto:/);
    const footer = read(`${lang}/bmi/index.html`).match(/<footer[\s\S]*<\/footer>/)[0];
    assert.ok(footer.includes(`href="/${lang}/contact/"`), `${lang} footer contact link`);
    assert.ok(read('sitemap.xml').includes(`<loc>https://moatool.com/${lang}/contact/</loc>`));
  }
});

test('개인정보처리방침에 시행일과 개인정보 문의처가 있다', () => {
  assert.match(read('ko/privacy/index.html'), /시행일: 2026-10-20/);
  assert.match(read('en/privacy/index.html'), /Effective date: 2026-10-20/);
});

test('가이드 비교 자료는 표로 렌더링된다', () => {
  for (const slug of ['annual-leave', 'unemployment-benefit', 'severance', 'weekly-holiday-pay']) {
    assert.match(read(`ko/guides/${slug}/index.html`), /<table class="data-table">[\s\S]*<th[^>]*>/, slug);
  }
});

test('외국인 근로자용 영어 가이드가 도구와 한국어 짝 가이드에 연결된다', () => {
  assert.match(read('en/unemployment-benefit/index.html'), /href="\/en\/guides\/korea-unemployment-benefits\/"/);
  assert.match(read('en/annual-leave/index.html'), /href="\/en\/guides\/korea-annual-leave\/"/);
  assert.match(read('en/hourly-wage/index.html'), /href="\/en\/guides\/korea-weekly-holiday-pay\/"/);
  assert.match(read('en/take-home-pay/index.html'), /href="\/en\/guides\/korea-take-home-pay\/"/);
  assert.match(read('ko/guides/annual-leave/index.html'), /hreflang="en" href="https:\/\/moatool\.com\/en\/guides\/korea-annual-leave\/"/);
  assert.match(read('en/guides/korea-unemployment-benefits/index.html'), /<table class="data-table">/);
});

test('연말정산 가이드가 실수령액 계산기와 연결되고 비교표를 가진다', () => {
  assert.match(read('ko/take-home-pay/index.html'), /href="\/ko\/guides\/year-end-tax-settlement\/"/);
  const page = read('ko/guides/year-end-tax-settlement/index.html');
  assert.match(page, /class="cta" href="\/ko\/take-home-pay\/"/);
  assert.ok((page.match(/<table class="data-table">/g) || []).length >= 3);
});

test('육아휴직 가이드가 계산기와 서로 연결되고 비교표를 가진다', () => {
  const page = read('ko/guides/parental-leave/index.html');
  assert.match(page, /class="cta" href="\/ko\/parental-leave-pay\/"/);
  assert.match(read('ko/parental-leave-pay/index.html'), /href="\/ko\/guides\/parental-leave\/"/);
  assert.match(page, /<td>월 400만 원<\/td><td>1,350만 원<\/td><td>1,950만 원<\/td><td>3,900만 원<\/td>/);
  assert.ok((page.match(/<table class="data-table">/g) || []).length >= 4);
  assert.match(read('sitemap.xml'), /https:\/\/moatool\.com\/ko\/guides\/parental-leave\//);
});

test('연말정산 가이드에 국세청 2026년 귀속 개정 내용이 반영됐다', () => {
  const page = read('ko/guides/year-end-tax-settlement/index.html');
  assert.match(page, /<h2>2026년 귀속 연말정산에서 달라진 점<\/h2>/);
  assert.match(page, /<td>2026년 소득분<\/td><td>9세 이상<\/td>/);
  assert.match(page, /<td>자녀 2명 이상<\/td><td>400만 원<\/td><td>300만 원<\/td>/);
  assert.doesNotMatch(page, /공식 안내를 기다리는 항목/);
});

test('웹폰트는 화면 표시를 막지 않게 불러온다', () => {
  for (const page of ['ko/index.html', 'en/take-home-pay/index.html', 'ko/guides/annual-leave/index.html', '404.html']) {
    const html = read(page);
    const fontLinks = html.match(/<link[^>]+pretendard[^>]+\.css[^>]*>/g) || [];
    assert.ok(fontLinks.length >= 2, page);
    for (const link of fontLinks) {
      assert.doesNotMatch(link, /wght@400;700/, page);
      const blocking = /rel="stylesheet"/.test(link) && !/media="print"/.test(link);
      if (blocking) {
        // The only blocking copy is the no-JavaScript fallback.
        assert.ok(html.includes(`<noscript>${link}</noscript>`), page);
      }
    }
    assert.match(html, /<link rel="preload" as="style" href="https:\/\/cdn\.jsdelivr\.net\/gh\/orioncactus\/pretendard[^"]+">/, page);
    assert.match(html, /media="print" onload="this\.media='all'"/, page);
  }
});

test('IndexNow 키가 있으면 사이트 루트에 키 파일을 만든다', () => {
  const key = '09b252cc281956ac9db34ac5cc63f3d8';
  const dir = buildWithConfig({ adsensePublisherId: '', contactEmail: '', naverSiteVerification: '', indexNowKey: key });
  assert.equal(fs.readFileSync(path.join(dir, `${key}.txt`), 'utf8'), key);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('IndexNow 키가 없으면 키 파일을 만들지 않고, 형식이 틀리면 빌드를 멈춘다', () => {
  const dir = buildWithConfig({ adsensePublisherId: '', contactEmail: '', naverSiteVerification: '' });
  assert.equal(fs.readdirSync(dir).filter((name) => /^[0-9a-f]{32}\.txt$/.test(name)).length, 0);
  fs.rmSync(dir, { recursive: true, force: true });
  assert.throws(() => buildWithConfig({ adsensePublisherId: '', contactEmail: '', naverSiteVerification: '', indexNowKey: 'not a key!' }), /indexNowKey/);
});

test('실제 설정의 IndexNow 키 파일이 배포 결과에 들어간다', () => {
  const { indexNowKey } = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));
  assert.match(indexNowKey, /^[0-9a-f]{32}$/);
  assert.equal(read(`${indexNowKey}.txt`), indexNowKey);
});

const EXAMPLE_FIELDS = {
  'take-home-pay': 'annualSalary',
  'loan-calculator': 'principal',
  severance: 'wages',
  'unemployment-benefit': 'wages',
  'annual-leave': 'hireDate',
  'hourly-wage': 'amount',
  'date-diff': 'start',
  'date-add': 'days',
  'korean-age': 'birth',
  'discharge-date': 'enlist',
  bmi: 'height',
  pyeong: 'value',
  percent: 'a',
  'weekly-holiday-pay': 'hourly',
  'parental-leave-pay': 'monthlyWage',
  'brokerage-fee': 'amount',
  'car-tax': 'cc',
  'military-savings': 'monthly',
};

test('계산기는 처음 열 때 결과가 보이도록 예시 값과 안내 문구를 갖는다', () => {
  for (const lang of ['ko', 'en']) {
    for (const [slug, id] of Object.entries(EXAMPLE_FIELDS)) {
      const page = read(`${lang}/${slug}/index.html`);
      assert.match(page, new RegExp(`<input id="${id}"[^>]* value="[^"]+"[^>]* data-example`), `${lang} ${slug} ${id}`);
      assert.match(page, /<p class="example-hint">[^<]+<\/p>/, `${lang} ${slug} hint`);
    }
  }
});

test('예시 값이 없는 도구에는 안내 문구가 없다', () => {
  for (const slug of ['char-count', 'case-convert', 'dedupe-lines', 'line-cleanup']) {
    assert.doesNotMatch(read(`ko/${slug}/index.html`), /class="example-hint"/, slug);
  }
});

test('선택 칸도 예시 값을 미리 고를 수 있다', () => {
  assert.match(read('ko/unemployment-benefit/index.html'), /<option value="1to3" selected>/);
});

function refSection(page, name) {
  const m = page.match(new RegExp(`<section class="ref-table" id="${name}">([\\s\\S]*?)</section>`));
  assert.ok(m, `section ${name}`);
  return m[1];
}

test('전역일 계산기에 입대 월별 전역 예정일 표가 있다', () => {
  for (const lang of ['ko', 'en']) {
    const s = refSection(read(`${lang}/discharge-date/index.html`), 'discharge-table');
    assert.match(s, /<h2>[^<]+<\/h2>/, lang);
    assert.equal((s.match(/<tr>/g) || []).length, 13, `${lang} header + 12 months`);
    assert.match(s, /2027-07-14/, `${lang} army`);
    assert.match(s, /2027-09-14/, `${lang} navy`);
    assert.match(s, /2027-10-14/, `${lang} air force`);
  }
});

test('만 나이 계산기에 출생 연도별 나이표가 있다', () => {
  for (const lang of ['ko', 'en']) {
    const s = refSection(read(`${lang}/korean-age/index.html`), 'age-table');
    assert.match(s, /<td>2000<\/td><td>25 \/ 26<\/td><td>26 \/ 27<\/td><td>26<\/td>/, lang);
    assert.match(s, /<td>1960<\/td>/, `${lang} oldest`);
    assert.match(s, /<td>2015<\/td>/, `${lang} youngest`);
  }
});

test('실업급여 계산기에 받는 기간 표와 근무시간별 하한액 표가 있다', () => {
  for (const lang of ['ko', 'en']) {
    const page = read(`${lang}/unemployment-benefit/index.html`);
    const days = refSection(page, 'benefit-days-table');
    assert.equal((days.match(/<tr>/g) || []).length, 6, `${lang} header + 5 bands`);
    assert.match(days, /<td>150<\/td><td>180<\/td>/, `${lang} 1-3 years`);
    assert.match(days, /<td>240<\/td><td>270<\/td>/, `${lang} 10+ years`);
    const floor = refSection(page, 'benefit-floor-table');
    assert.match(floor, /66,048/, `${lang} 2026 8h`);
    assert.match(floor, /68,480/, `${lang} 2027 8h`);
    assert.match(floor, /33,024/, `${lang} 2026 4h`);
  }
});

test('퇴직금 계산기에 월급·근속연수별 예상액 표가 있다', () => {
  for (const lang of ['ko', 'en']) {
    const s = refSection(read(`${lang}/severance/index.html`), 'severance-table');
    assert.match(s, /2,934,783/, `${lang} 3M won 1 year`);
    assert.match(s, /8,812,388/, `${lang} 3M won 3 years`);
  }
});

const NEW_CALCS = {
  'weekly-holiday-pay': 'finance',
  'parental-leave-pay': 'finance',
  'brokerage-fee': 'living',
  'car-tax': 'living',
  'military-savings': 'living',
};

test('새 계산기 5개(주휴수당·육아휴직·중개보수·자동차세·장병적금)가 두 언어로 생성되고 홈·사이트맵에 들어간다', () => {
  const sitemap = read('sitemap.xml');
  for (const [slug, file] of Object.entries(NEW_CALCS)) {
    for (const lang of ['ko', 'en']) {
      const page = read(`${lang}/${slug}/index.html`);
      assert.match(page, new RegExp(`/assets/logic/${file}\\.js`), `${lang}/${slug} logic`);
      assert.match(page, new RegExp(`/assets/tools/${slug}\\.js`), `${lang}/${slug} script`);
      assert.match(page, /<main class="tool" data-category="calc">/, `${lang}/${slug} category`);
      assert.match(page, /<section class="sources">/, `${lang}/${slug} sources`);
      assert.match(read(`${lang}/index.html`), new RegExp(`href="/${lang}/${slug}/"`), `${lang} home link ${slug}`);
      assert.ok(sitemap.includes(`https://moatool.com/${lang}/${slug}/`), `sitemap ${lang}/${slug}`);
    }
    assert.ok(fs.existsSync(path.join(ROOT, 'assets', 'tools', `${slug}.js`)), `script file ${slug}`);
  }
  assert.ok(fs.existsSync(path.join(outDir, 'assets', 'logic', 'living.js')));
});

test('새 계산기 5개에 법령 기준으로 계산한 참고 표가 있다', () => {
  for (const lang of ['ko', 'en']) {
    const holiday = refSection(read(`${lang}/weekly-holiday-pay/index.html`), 'holiday-pay-table');
    assert.match(holiday, /41,280/, `${lang} 20h 2026`);
    assert.match(holiday, /85,600/, `${lang} 40h 2027`);
    const leave = refSection(read(`${lang}/parental-leave-pay/index.html`), 'leave-table');
    assert.match(leave, /23,100,000/, `${lang} 3M won 12 months`);
    const fee = refSection(read(`${lang}/brokerage-fee/index.html`), 'brokerage-table');
    assert.match(fee, /2,000,000/, `${lang} 500M sale`);
    assert.match(fee, /1,500,000/, `${lang} 500M lease`);
    const car = refSection(read(`${lang}/car-tax/index.html`), 'car-tax-table');
    assert.match(car, /519,740/, `${lang} 1999cc new`);
    const savings = refSection(read(`${lang}/military-savings/index.html`), 'savings-table');
    assert.match(savings, /14,685,000/, `${lang} 400k x 18`);
  }
});

test('관련 도구에 새 계산기가 연결된다', () => {
  assert.match(read('ko/hourly-wage/index.html'), /<section class="related-tools">[\s\S]*href="\/ko\/weekly-holiday-pay\/"/);
  assert.match(read('ko/discharge-date/index.html'), /<section class="related-tools">[\s\S]*href="\/ko\/military-savings\/"/);
});

test('홈 큰 제목과 소개 문장에 브랜드명이 들어간다', () => {
  assert.match(read('ko/index.html'), /<h1>[^<]*모아툴[^<]*<\/h1>/);
  assert.match(read('ko/index.html'), /<p class="lead">모아툴\(moatool\.com\)은 [^<]+<\/p>/);
  assert.match(read('en/index.html'), /<h1>[^<]*moatool[^<]*<\/h1>/);
});

test('편의 도구 페이지는 버튼, 그림 칸, 알맞은 로직 파일을 가진다', () => {
  const ladder = read('ko/ladder-game/index.html');
  assert.match(ladder, /<button type="button" class="action-btn action-primary" id="reveal-all">/);
  assert.match(ladder, /<div class="tool-widget" id="tool-widget"><\/div>/);
  assert.match(ladder, /<textarea id="names" name="names" rows="5" data-example>철수\n영희/);
  assert.match(ladder, /src="\/assets\/logic\/tools\.js\?v=/);
  assert.match(read('en/ladder-game/index.html'), /<textarea id="names"[^>]*>Alex\nJamie/);
  assert.match(read('ko/qr-code/index.html'), /src="\/assets\/logic\/qr\.js\?v=/);
  assert.match(read('ko/keyboard-convert/index.html'), /src="\/assets\/logic\/text\.js\?v=/);
  assert.match(read('ko/image-compress/index.html'), /<input id="file" name="file" type="file" accept="image\/\*">/);
});

test('특수문자 페이지는 문자 버튼을 HTML에 미리 그린다', () => {
  const page = read('ko/special-characters/index.html');
  assert.match(page, /<button type="button" class="char-btn" data-char="★">★<\/button>/);
  assert.match(page, /<h2>한글 원문자<\/h2>/);
  assert.match(page, /class="char-btn char-wide" data-char="ʕ•ᴥ•ʔ"/);
});

test('편의 도구는 홈의 편의 도구 묶음에 있고 결과 링크 공유 버튼은 없다', () => {
  const home = read('ko/index.html');
  const handy = home.match(/<section class="category" data-group="handy">[\s\S]*?<\/section>/)[0];
  for (const slug of ['ladder-game', 'roulette', 'qr-code', 'image-compress']) {
    assert.match(handy, new RegExp(`href="/ko/${slug}/"`), slug);
    assert.doesNotMatch(read(`ko/${slug}/index.html`), /data-share/, slug);
  }
});

test('도구 페이지는 추가 설명 섹션(문단·목록·표)을 그린다', () => {
  const page = read('ko/date-diff/index.html');
  const extra = page.match(/<section class="extra">[\s\S]*?<\/section>/);
  assert.ok(extra, 'extra section');
  assert.match(page, /<h2>법에서 기간을 세는 방법<\/h2>/);
  assert.match(page, /<section class="extra">[\s\S]*?<table class="data-table">[\s\S]*?<\/table>/);
});

test('얇았던 한국어 도구 페이지마다 추가 설명 섹션이 있다', () => {
  for (const slug of ['date-diff', 'percent', 'pyeong', 'char-count', 'case-convert', 'line-cleanup', 'dedupe-lines']) {
    const count = (read(`ko/${slug}/index.html`).match(/<section class="extra">/g) || []).length;
    assert.ok(count >= 2, `${slug}: ${count}`);
  }
});

test('편의 도구 한국어 페이지마다 표가 든 추가 설명 섹션이 있다', () => {
  for (const slug of ['ladder-game', 'roulette', 'special-characters', 'keyboard-convert', 'qr-code', 'image-compress']) {
    const page = read(`ko/${slug}/index.html`);
    const count = (page.match(/<section class="extra">/g) || []).length;
    assert.ok(count >= 2, `${slug}: ${count}`);
    assert.match(page, /<section class="extra">[\s\S]*?<table class="data-table">/, slug);
  }
});

test('이미지 용량 줄이기에는 실측 근거 없는 결과 용량 숫자를 쓰지 않는다', () => {
  assert.doesNotMatch(read('ko/image-compress/index.html'), /400~600KB/);
  assert.doesNotMatch(read('en/image-compress/index.html'), /400 to 600 KB/);
});

test('영어 사다리·QR 페이지에도 공정성 실험·용량 표가 있다', () => {
  for (const slug of ['ladder-game', 'qr-code']) {
    assert.match(read(`en/${slug}/index.html`), /<section class="extra">[\s\S]*?<table class="data-table">/, slug);
  }
});

test('영어 텍스트·단위 도구와 가이드 목록에도 추가 설명 섹션이 있다', () => {
  for (const slug of ['date-diff', 'percent', 'pyeong', 'char-count', 'case-convert', 'line-cleanup', 'dedupe-lines']) {
    const count = (read(`en/${slug}/index.html`).match(/<section class="extra">/g) || []).length;
    assert.ok(count >= 2, `en ${slug}: ${count}`);
  }
  assert.match(read('en/guides/index.html'), /<section class="extra">[\s\S]*?<h2>[^<]+<\/h2>/);
});

function jsonLdNodes(page) {
  const match = page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!match) return [];
  const data = JSON.parse(match[1]);
  return data['@graph'] || [data];
}

test('Organization 구조화 데이터에 소개 문장과 공식 채널 링크가 있다', () => {
  const org = jsonLdNodes(read('ko/index.html')).find((node) => node['@type'] === 'Organization');
  assert.ok(org.description && org.description.includes('moatool.com'));
  assert.deepEqual(org.sameAs, ['https://blog.naver.com/dcvok']);
});

test('도구 구조화 데이터는 @id가 있고 영어 페이지 통화는 USD다', () => {
  const ko = jsonLdNodes(read('ko/bmi/index.html')).find((node) => node['@type'] === 'WebApplication');
  const en = jsonLdNodes(read('en/bmi/index.html')).find((node) => node['@type'] === 'WebApplication');
  assert.equal(ko['@id'], 'https://moatool.com/ko/bmi/#app');
  assert.equal(ko.offers.priceCurrency, 'KRW');
  assert.equal(en.offers.priceCurrency, 'USD');
});

test('개인정보처리방침에도 구조화 데이터가 있다', () => {
  for (const lang of ['ko', 'en']) {
    const nodes = jsonLdNodes(read(`${lang}/privacy/index.html`));
    assert.ok(nodes.some((node) => node['@type'] === 'WebPage'), lang);
    assert.ok(nodes.some((node) => node['@type'] === 'BreadcrumbList'), lang);
  }
});

test('가이드 아래에 함께 쓰면 좋은 도구 카드가 있다', () => {
  for (const path of ['ko/guides/severance/index.html', 'en/guides/korean-severance-pay/index.html']) {
    const section = read(path).match(/<section class="related-tools">[\s\S]*?<\/section>/);
    assert.ok(section, path);
    assert.ok((section[0].match(/class="tool-card"/g) || []).length >= 2, path);
  }
});

test('영어 나이 가이드는 12월 31일생이 그날 19세가 된다고 바르게 쓴다', () => {
  const page = read('en/guides/korean-age-explained/index.html');
  assert.doesNotMatch(page, /still 18 until December 31, 2026/);
  assert.match(page, /turn 19 on December 31, 2026/);
});

test('가이드 목록 페이지에 가이드 고르는 법 안내가 있다', () => {
  const hub = read('ko/guides/index.html');
  assert.match(hub, /<section class="extra">[\s\S]*?<h2>[^<]+<\/h2>/);
});

test('소개 페이지에 운영자 소개와 최신 도구 수가 있다', () => {
  const about = read('ko/about/index.html');
  assert.match(about, /<h2>운영자 소개<\/h2>/);
  assert.match(about, /29개/);
  assert.doesNotMatch(about, /계산기 13개/);
  const en = read('en/about/index.html');
  assert.match(en, /<h2>About the operator<\/h2>/);
  assert.doesNotMatch(en, /Thirteen calculators/);
});

test('영어 전역일 계산기에 복무기간 표와 날짜가 바뀌는 경우 섹션이 있다', () => {
  const page = read('en/discharge-date/index.html');
  assert.ok((page.match(/<section class="extra">/g) || []).length >= 3);
  assert.match(page, /<h2>Service length by branch<\/h2>[\s\S]*?<table class="data-table">/);
  assert.match(page, /<h2>What can move the date<\/h2>/);
});

test('영어 가이드는 맨 앞에 요약 표가 있다', () => {
  for (const slug of ['korean-bmi-categories', 'korea-annual-leave', 'korea-unemployment-benefits', 'korea-take-home-pay', 'korean-severance-pay', 'korea-weekly-holiday-pay']) {
    const page = read(`en/guides/${slug}/index.html`);
    const firstH2 = page.match(/<h2>([^<]+)<\/h2>/);
    assert.ok(firstH2 && /at a glance$/.test(firstH2[1]), slug);
    assert.match(page, /at a glance<\/h2>[\s\S]*?<table class="data-table">/, slug);
  }
});

test('가이드 작성자는 필명 툴지기(Toolkeeper)로 표시된다', () => {
  const ko = read('ko/guides/annual-leave/index.html');
  assert.match(ko, /<p class="byline">글: 모아툴 운영자 툴지기 · /);
  const author = jsonLdNodes(ko).find((n) => n['@type'] === 'Article').author;
  assert.equal(author['@type'], 'Person');
  assert.equal(author.name, '툴지기');
  assert.equal(author.alternateName, 'Toolkeeper');
  assert.ok(author.sameAs.includes('https://blog.naver.com/dcvok'));
  assert.equal(author.url, 'https://moatool.com/ko/about/');
  const en = read('en/guides/korean-age-explained/index.html');
  assert.match(en, /<p class="byline">By Toolkeeper, moatool operator · /);
  assert.equal(jsonLdNodes(en).find((n) => n['@type'] === 'Article').author.name, 'Toolkeeper');
  assert.match(read('ko/about/index.html'), /툴지기/);
  assert.match(read('en/about/index.html'), /Toolkeeper/);
});

test('홈 첫 문장에 브랜드와 도메인이 있고 소개 페이지가 홈으로 연결된다', () => {
  assert.match(read('ko/index.html'), /<p class="lead">모아툴\(moatool\.com\)은 /);
  assert.match(read('en/index.html'), /<p class="lead">moatool \(moatool\.com\) is /);
  assert.match(read('ko/about/index.html'), /<p class="home-link"><a href="\/ko\/">모아툴 전체 도구 29가지 보기 →<\/a><\/p>/);
  assert.match(read('en/about/index.html'), /<p class="home-link"><a href="\/en\/">See all 29 moatool tools →<\/a><\/p>/);
});

test('실수령액 계산기에 홈택스 간이세액표 대조표가 있다', () => {
  const ko = read('ko/take-home-pay/index.html');
  assert.match(ko, /<h2>국세청 홈택스 간이세액표 조회와 비교한 결과<\/h2>/);
  assert.match(ko, /<td>3,510원<\/td><td>3,510원<\/td>/);
  assert.match(read('en/take-home-pay/index.html'), /<h2>Checked against the official Hometax withholding lookup<\/h2>/);
});

test('퇴직금·실업급여 계산기에 공식 계산기 대조표가 있다', () => {
  const sev = read('ko/severance/index.html');
  assert.match(sev, /<h2>고용노동부 퇴직금 계산기와 비교한 결과<\/h2>/);
  assert.match(sev, /<td>7,868,434원<\/td><td>7,868,434원<\/td>/);
  assert.match(sev, /<td>22,471,098원<\/td><td>22,471,097원<\/td>/);
  const ub = read('ko/unemployment-benefit/index.html');
  assert.match(ub, /<h2>고용24 실업급여 모의계산과 비교한 결과<\/h2>/);
  assert.match(ub, /<td>180일 11,888,640원<\/td><td>180일 11,888,640원<\/td>/);
  assert.match(ub, /<td>210일 14,279,958원<\/td><td>210일 14,280,000원<\/td>/);
  assert.match(read('en/severance/index.html'), /<h2>Checked against the Ministry of Employment and Labor calculator<\/h2>/);
  assert.match(read('en/unemployment-benefit/index.html'), /<h2>Checked against the official Work24 estimate<\/h2>/);
});

test('짧았던 한국어 가이드 3개에 계산 표가 있다', () => {
  const expect = { 'loan-repayment-methods': 3, bmi: 2, 'char-count': 3 };
  for (const [slug, min] of Object.entries(expect)) {
    const count = (read(`ko/guides/${slug}/index.html`).match(/<table class="data-table">/g) || []).length;
    assert.ok(count >= min, `${slug}: ${count}`);
  }
});

test('넓은 참고 표는 휴대폰 폭에 맞게 두 개로 나뉘고 첫 열을 반복한다', () => {
  for (const [page, id] of [['severance', 'severance-table'], ['parental-leave-pay', 'leave-table']]) {
    for (const lang of ['ko', 'en']) {
      const s = refSection(read(`${lang}/${page}/index.html`), id);
      const tables = s.match(/<table class="data-table">[\s\S]*?<\/table>/g) || [];
      assert.equal(tables.length, 2, `${lang}/${page}`);
      for (const t of tables) {
        const head = t.match(/<thead>[\s\S]*?<\/thead>/)[0];
        assert.ok((head.match(/<th[ >]/g) || []).length <= 4, `${lang}/${page} columns`);
      }
    }
  }
  const loan = read('ko/guides/loan-repayment-methods/index.html');
  for (const t of loan.match(/<table class="data-table">[\s\S]*?<\/table>/g)) {
    const head = t.match(/<thead>[\s\S]*?<\/thead>/)[0];
    assert.ok((head.match(/<th[ >]/g) || []).length <= 4, 'loan table columns');
  }
});

test('시간 계산기 페이지에 세 가지 계산, 시간표, 근로기준법 기준이 있다', () => {
  const ko = read('ko/time-calculator/index.html');
  assert.match(ko, /<h1[^>]*>시간 계산기<\/h1>/);
  assert.match(ko, /<option value="toDays"/);
  assert.match(ko, /<option value="sum"/);
  assert.match(ko, /<option value="work"/);
  assert.match(ko, /<td>1,000시간<\/td><td>41일 16시간<\/td><td>41.67<\/td><td>5.95<\/td>/);
  assert.match(ko, /<td>10,000시간<\/td><td>416일 16시간<\/td>/);
  assert.match(ko, /근로기준법 제54조 제1항/);
  assert.match(ko, /src="\/assets\/logic\/units\.js\?v=[0-9a-f]{8}"/);
  assert.match(ko, /src="\/assets\/tools\/time-calculator\.js\?v=[0-9a-f]{8}"/);
  const en = read('en/time-calculator/index.html');
  assert.match(en, /<td>1,000 hours<\/td><td>41 days 16 hours<\/td><td>41.67<\/td><td>5.95<\/td>/);
  assert.match(read('ko/index.html'), /href="\/ko\/time-calculator\/"/);
  assert.match(read('ko/date-diff/index.html'), /href="\/ko\/time-calculator\/"/);
  assert.match(read('sitemap.xml'), /<loc>https:\/\/moatool\.com\/en\/time-calculator\/<\/loc>/);
});
