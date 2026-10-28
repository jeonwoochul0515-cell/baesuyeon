// 상단 내비 — 어두운 히어로 위에서는 글씨가 밝고, 지면(대리석 배경)으로 넘어가면 먹빛으로 뒤집힌다.
import { SECTIONS, PHONE } from '../../data/constants';

interface NavbarProps {
  activeNav: string;
  scrollY: number;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  scrollTo: (id: string) => void;
}

export default function Navbar({ activeNav, scrollY, menuOpen, setMenuOpen, scrollTo }: NavbarProps) {
  // 히어로와 그리스 시퀀스는 어두운 무대다. 그 위에 있는 동안은 반전하지 않는다.
  const onPress = activeNav === 'home' || activeNav === 'greek';
  const solid = scrollY > 80;

  return (
    <nav
      className="nav-fixed"
      style={{
        background: solid
          ? onPress
            ? 'rgba(12,11,9,0.72)'
            : 'rgba(244,241,233,0.82)'
          : 'transparent',
        backdropFilter: solid ? 'blur(14px)' : 'none',
        borderBottom: solid
          ? `1px solid ${onPress ? 'var(--press-line)' : 'var(--rule)'}`
          : '1px solid transparent',
        padding: solid ? '14px 0' : '22px 0',
        color: onPress ? 'var(--bg)' : 'var(--ink)',
      }}
    >
      <div
        style={{
          maxWidth: 1320,
          margin: '0 auto',
          padding: '0 clamp(20px, 5vw, 72px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <button
          onClick={() => scrollTo('home')}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'baseline',
            gap: 10,
            color: 'inherit',
            padding: 0,
          }}
          aria-label="이룸수학 홈으로"
        >
          <span
            style={{
              fontFamily: 'var(--serif-kr)',
              fontSize: 19,
              fontWeight: 600,
              letterSpacing: '-0.03em',
            }}
          >
            이룸수학
          </span>
          <span
            style={{
              fontFamily: 'var(--mono)',
              fontSize: 10,
              letterSpacing: '0.16em',
              opacity: 0.5,
            }}
          >
            GYEONGJU
          </span>
        </button>

        <div className="desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {SECTIONS.map((s, i) => (
            <button
              key={s.id}
              className="nav-link"
              data-active={activeNav === s.id}
              onClick={() => scrollTo(s.id)}
            >
              <span style={{ opacity: 0.5, marginRight: 7 }}>
                {String(i + 1).padStart(2, '0')}
              </span>
              {s.label}
            </button>
          ))}
          <a
            href={`tel:${PHONE.replace(/-/g, '')}`}
            className={`cta-btn${onPress ? ' on-press' : ''}`}
            style={{ padding: '11px 22px', fontSize: 11.5, marginLeft: 14 }}
          >
            상담 전화
          </a>
        </div>

        <button
          className="mobile-menu-btn"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? '메뉴 닫기' : '메뉴 열기'}
          aria-expanded={menuOpen}
          style={{
            display: 'none',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 4,
            color: 'inherit',
            fontFamily: 'var(--mono)',
            fontSize: 11.5,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
          }}
        >
          {menuOpen ? 'CLOSE' : 'MENU'}
        </button>
      </div>

      {menuOpen && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            background: 'var(--press)',
            borderBottom: '1px solid var(--press-line)',
            padding: '8px clamp(20px, 6vw, 40px) 24px',
          }}
        >
          {SECTIONS.map((s, i) => (
            <button
              key={s.id}
              onClick={() => scrollTo(s.id)}
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 12,
                width: '100%',
                textAlign: 'left',
                padding: '16px 0',
                border: 'none',
                borderBottom: '1px solid var(--press-line)',
                background: 'none',
                cursor: 'pointer',
                fontFamily: 'var(--serif-kr)',
                fontSize: 17,
                fontWeight: 400,
                color: activeNav === s.id ? 'var(--gold)' : 'rgba(242,241,237,0.85)',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--mono)',
                  fontSize: 10.5,
                  letterSpacing: '0.16em',
                  opacity: 0.5,
                }}
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              {s.label}
            </button>
          ))}
          <a
            href={`tel:${PHONE.replace(/-/g, '')}`}
            className="cta-btn on-press"
            style={{ width: '100%', marginTop: 20 }}
          >
            상담 전화 {PHONE}
          </a>
        </div>
      )}
    </nav>
  );
}
