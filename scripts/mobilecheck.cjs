// 폰 화면(390x844)에서 이룸쌤 위젯이 페이지 버튼을 가리는지 검사하고 화면을 찍는다.
// 사용: node mobilecheck.cjs <url> <출력폴더>
const puppeteer = require('C:/Users/jeonw/tools/headless-tools/node_modules/puppeteer');

const URL = process.argv[2] || 'https://iroommath.com/';
const OUT = process.argv[3] || '.';
const W = +(process.argv[4]||390), H = +(process.argv[5]||844);

const scan = () => {
  const host = (el) => el && el.closest && (el.closest('.iroom-dock') || el.closest('.iroom-panel'));
  const out = { 가려진버튼: [], 위젯박스: null };
  const dock = document.querySelector('.iroom-dock');
  const panel = document.querySelector('.iroom-panel');
  const w = panel || dock;
  if (w) {
    const r = w.getBoundingClientRect();
    out.위젯박스 = { 종류: panel ? 'panel' : 'dock', box: [r.left, r.top, r.width, r.height].map(Math.round) };
  }
  const targets = [...document.querySelectorAll('a[href], button, input, select, textarea')].filter((el) => !host(el));
  for (const el of targets) {
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) continue;
    if (r.bottom < 0 || r.top > innerHeight) continue;
    // 요소 위 5개 지점(가운데+네 모서리 안쪽)을 찍어 위젯이 덮은 비율을 본다
    const pts = [
      [r.left + r.width / 2, r.top + r.height / 2],
      [r.left + r.width * 0.15, r.top + r.height * 0.3],
      [r.left + r.width * 0.85, r.top + r.height * 0.3],
      [r.left + r.width * 0.15, r.top + r.height * 0.7],
      [r.left + r.width * 0.85, r.top + r.height * 0.7],
    ];
    let covered = 0;
    for (const [x, y] of pts) {
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
      const top = document.elementFromPoint(Math.round(x), Math.round(y));
      if (host(top)) covered++;
    }
    if (covered > 0) {
      out.가려진버튼.push({
        글자: (el.innerText || el.value || el.placeholder || el.getAttribute('aria-label') || '').trim().slice(0, 24),
        box: [r.left, r.top, r.width, r.height].map(Math.round),
        덮인지점: covered + '/5',
      });
    }
  }
  return out;
};

(async () => {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 2, isMobile: W <= 560, hasTouch: W <= 560 });
  await page.goto(URL, { waitUntil: 'load', timeout: 60000 });

  // 학점나비 프로모 모달 닫기 (이룸쌤을 가려서 검사가 안 된다)
  await new Promise((r) => setTimeout(r, 1500));
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button,a')].find((b) => /오늘 하루 보지 않기/.test(b.innerText || ''));
    if (btn) btn.click();
  });

  // 등장(3.5초) + 말풍선(4.3초) + 타이핑 대기
  await new Promise((r) => setTimeout(r, 9000));

  const shots = [];
  const step = async (label, prep) => {
    if (prep) await page.evaluate(prep);
    await new Promise((r) => setTimeout(r, 3000));
    const file = `${OUT}/m${W}_${label}.jpg`;
    await page.screenshot({ path: file, type: 'jpeg', quality: 80 });
    const res = await page.evaluate(scan);
    shots.push({ 화면: label, ...res });
  };

  await step('01_홈');
  await step('02_소개', () => window.scrollTo(0, document.getElementById('about').offsetTop - 100));
  await step('03_프로그램', () => window.scrollTo(0, document.getElementById('program').offsetTop - 100));
  await step('04_성과', () => window.scrollTo(0, document.getElementById('results').offsetTop - 100));
  await step('05_상담신청', () => window.scrollTo(0, document.getElementById('contact').offsetTop - 100));
  await step('06_대화창열림', () => {
    window.scrollTo(0, document.getElementById('program').offsetTop - 100);
    setTimeout(() => document.querySelector('.iroom-avatar')?.click(), 700);
  });
  await step('07_대화창접은뒤', () => document.querySelector('.iroom-close')?.click());

  console.log(JSON.stringify(shots, null, 1));
  await browser.close();
})();
