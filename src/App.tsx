import { useState, useEffect } from 'react';
import { SECTIONS, PHONE } from './data/constants';
import { SEO_TAGS } from './data/seo';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import MidCTA from './components/common/MidCTA';
import HeroSection from './components/sections/HeroSection';
import GreekSequence from './components/sections/GreekSequence';
import AboutSection from './components/sections/AboutSection';
import ProgramSection from './components/sections/ProgramSection';
import SystemSection from './components/sections/SystemSection';
import ResultsSection from './components/sections/ResultsSection';
import BlogSection from './components/sections/BlogSection';
import InstagramSection from './components/sections/InstagramSection';
import FAQSection from './components/sections/FAQSection';
import ContactSection from './components/sections/ContactSection';
import IroomChat from './components/common/IroomChat';
import { watchContactClicks } from './lib/naverConversion';

export default function App() {
  const [activeNav, setActiveNav] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const h = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);

  // 스크롤 연출용 숨김 규칙은 이 클래스가 붙은 뒤에만 살아난다.
  // 프리렌더된 HTML/자바스크립트가 죽은 브라우저에서는 본문이 그냥 보인다.
  useEffect(() => {
    document.documentElement.classList.add('js');
  }, []);

  useEffect(() => {
    watchContactClicks();
  }, []);

  // 칼럼의 "상담 신청하기"(/#contact)로 오면 양식에 정확히 내려 준다.
  // 그리스 시퀀스·이미지가 뒤늦게 자라 처음 맞춘 위치가 6화면쯤 위로 밀렸다(2026-10-28 QA 실측).
  // 페이지 높이가 바뀔 때마다 다시 맞추고, 손님이 직접 화면을 움직이거나 6초가 지나면 멈춘다.
  useEffect(() => {
    if (window.location.hash !== '#contact') return;
    // html의 scroll-behavior:smooth를 따르면 긴 거리를 미끄러지는 사이 또 자라 되풀이된다 — 즉시 이동
    const go = () => document.getElementById('contact')?.scrollIntoView({ behavior: 'instant' });
    const ro = new ResizeObserver(go);
    // 손님 조작 신호 — pointerdown은 스크롤바 끌기·메뉴 클릭(데스크톱)까지 잡는다
    const signals = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    const stop = () => {
      ro.disconnect();
      clearTimeout(timer);
      signals.forEach((t) => window.removeEventListener(t, stop));
    };
    ro.observe(document.body);
    signals.forEach((t) => window.addEventListener(t, stop, { passive: true }));
    const timer = window.setTimeout(stop, 6000);
    go();
    return stop;
  }, []);

  useEffect(() => {
    document.title = '경주수학학원 이룸수학 | 황성동 중등·고등 수학 전문학원 (최대5명)';
    // Update existing meta tags instead of creating duplicates
    const existingDesc = document.querySelector('meta[name="description"]');
    if (existingDesc) {
      existingDesc.setAttribute('content', '경주수학학원 이룸수학. 경주시 황성동 위치, 20년 경력 수학 전문 강사 배수연. 최대 5명 소규모 맞춤 수업. 서울대·의대 합격 배출. 경주고, 문화고, 계림고, 경주여고 내신 전문. ☎ 010-4812-6947');
    }
    const existingKeywords = document.querySelector('meta[name="keywords"]');
    if (existingKeywords) {
      existingKeywords.setAttribute('content', SEO_TAGS.join(', '));
    }
    return () => {};
  }, []);

  // 현재 장을 고르는 기준: 화면 상단에서 35% 지점을 지나는 마지막 섹션.
  //
  // IntersectionObserver + threshold는 쓰지 않는다. 그리스 시퀀스는 높이가 화면의
  // 6배라 "전체의 30%"가 뉴포트에 들어올 수 없고, 그러면 그 장은 영원히
  // 활성화되지 않는다(실제로 시퀀스를 보는 동안 내비는 "소개"를 가리켰다).
  useEffect(() => {
    const pick = () => {
      const line = window.innerHeight * 0.35;
      let current: string = SECTIONS[0].id;
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= line) current = s.id;
      }
      setActiveNav(current);
    };

    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        pick();
      });
    };

    pick();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
    setMenuOpen(false);
  };

  const showFloatingBar = scrollY > 600;
  const isNearContact = activeNav === 'contact';

  // 그리스 시퀀스에서 하단 CTA 바를 내리는 건 고정된 챕터 바를 덮지 않기 위해서다.
  // 챕터 바가 화면 아래에 붙어 있는 데스크톱에서만 그렇다.
  // 모바일은 챕터 바가 그냥 스크롤로 지나가 버려 가릴 것이 없는데,
  // 거기서 바를 숨기면 상담 버튼이 하나도 안 보이는 화면이 10화면 넘게 이어진다.
  // 상단 내비는 모바일에서 햄버거로 접히므로 대체가 되지 않는다.
  const [pinnedSequence, setPinnedSequence] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(min-width: 901px) and (min-height: 850px)');
    const sync = () => setPinnedSequence(q.matches);
    sync();
    q.addEventListener('change', sync);
    return () => q.removeEventListener('change', sync);
  }, []);
  const isImmersive = activeNav === 'greek' && pinnedSequence;

  return (
    <>
      <Navbar
        activeNav={activeNav}
        scrollY={scrollY}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
        scrollTo={scrollTo}
      />

      <HeroSection scrollTo={scrollTo} />

      {/* 히어로의 줌인이 그대로 이어져야 한다. 사이에 아무것도 끼우지 않는다. */}
      <GreekSequence />

      {/* 흐르는 신뢰 스트립 — 같은 목록을 두 벌 깔아야 이어져 보인다 */}
      <div className="trust-strip" aria-label="이룸수학 요약">
        {[0, 1].map((dup) => (
          <div className="trust-track" key={dup} aria-hidden={dup === 1}>
            <span>서울대 · 고려대 동시 합격</span>
            <span>의대 3관왕</span>
            <span>반당 최대 5명</span>
            <span>20년 경력</span>
            <span>경주 황성동</span>
            <span>교습소 신고 제2023-7호</span>
          </div>
        ))}
      </div>

      <AboutSection scrollTo={scrollTo} />

      <MidCTA
        scrollTo={scrollTo}
        headline="우리 아이도 달라질 수 있습니다"
        sub="20년 경력의 맞춤 지도로 성적 변화를 경험하세요"
        variant="warm"
      />

      <ProgramSection scrollTo={scrollTo} />
      <SystemSection />

      <MidCTA
        scrollTo={scrollTo}
        headline="체계적인 학습 시스템이 궁금하시다면"
        sub="배쌤의 4단계 내신 대비 전략을 직접 상담받아보세요"
        variant="dark"
      />

      <ResultsSection scrollTo={scrollTo} />
      <BlogSection />
      <InstagramSection />
      <FAQSection />
      <ContactSection />
      <Footer scrollTo={scrollTo} />

      {/* Floating CTA Bar (bottom) */}
      <div
        className={`floating-cta-bar ${(!showFloatingBar || isNearContact || isImmersive) ? 'hidden' : ''}`}
      >
        <div
          className="eyebrow"
          style={{ color: 'rgba(242,241,237,0.55)', textTransform: 'none', letterSpacing: '0.06em' }}
        >
          반당 최대 5명 · 상담 무료
        </div>
        <button
          onClick={() => scrollTo('contact')}
          className="cta-btn on-press"
          style={{ padding: '11px 24px', fontSize: 11.5 }}
        >
          상담 신청
        </button>
        <a
          href={`tel:${PHONE.replace(/-/g, '')}`}
          // 가장 많이 쓰는 연락 수단이라 손가락으로 누르기 쉬운 크기(44px 이상)로 둔다(2026-10-28 QA — 전엔 28×19px)
          style={{
            fontFamily: 'var(--mono)',
            color: '#F2F1ED',
            fontSize: 12.5,
            letterSpacing: '0.06em',
            textDecoration: 'none',
            border: '1px solid rgba(242,241,237,0.55)',
            padding: '13px 18px',
            minHeight: 44,
            display: 'inline-flex',
            alignItems: 'center',
          }}
        >
          전화
        </a>
        <a
          href="https://open.kakao.com/o/pnVVYrki"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            background: '#FEE500', color: '#3C1E1E',
            border: 'none',
            borderRadius: 0,
            padding: '11px 18px',
            fontFamily: 'var(--mono)',
            fontSize: 11.5,
            letterSpacing: '0.06em',
            fontWeight: 500,
            textDecoration: 'none',
          }}
        >
          카카오톡
        </a>
      </div>

      {/* 상담 안내 캐릭터 — 마운트 후에만 렌더되어 프리렌더 HTML에는 흔적이 남지 않는다 */}
      <div className={activeNav === 'home' || activeNav === 'greek' ? 'immersive-chat' : undefined}>
        <IroomChat />
      </div>
    </>
  );
}
