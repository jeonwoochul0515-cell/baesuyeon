// 인스타그램 공식 임베드 3건 — 그라디언트 버튼을 걷어내고 괘선 조판에 맞춘다.
import { useEffect } from 'react';
import Reveal from '../motion/Reveal';
import { INSTAGRAM_PERMALINKS, INSTAGRAM_PROFILE } from '../../data/instagram';

type InstgrmWindow = Window & { instgrm?: { Embeds: { process: () => void } } };

export default function InstagramSection() {
  useEffect(() => {
    const w = window as InstgrmWindow;
    if (w.instgrm) {
      w.instgrm.Embeds.process();
      return;
    }
    const id = 'instagram-embed-js';
    if (document.getElementById(id)) return;
    const s = document.createElement('script');
    s.id = id;
    s.async = true;
    s.src = 'https://www.instagram.com/embed.js';
    document.body.appendChild(s);
  }, []);

  return (
    <section
      id="instagram"
      style={{
        padding: 'clamp(72px, 10vw, 120px) 0',
        borderTop: '1px solid var(--rule)',
      }}
    >
      <div
        className="container"
        style={{ maxWidth: 1240, margin: '0 auto', padding: '0 clamp(20px, 5vw, 72px)' }}
      >
        <Reveal>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              gap: 20,
              flexWrap: 'wrap',
              marginBottom: 36,
              paddingBottom: 18,
              borderBottom: '1px solid var(--ink)',
            }}
          >
            <h2 className="section-title" style={{ fontSize: 'clamp(22px, 2.8vw, 32px)' }}>
              <span className="kr">교실의 하루</span>
            </h2>
            <a
              href={INSTAGRAM_PROFILE}
              target="_blank"
              rel="noopener noreferrer"
              className="eyebrow link-arrow"
            >
              @iroom_math →
            </a>
          </div>
        </Reveal>

        <div
          className="insta-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 20,
            justifyItems: 'center',
          }}
        >
          {INSTAGRAM_PERMALINKS.map((url) => (
            <blockquote
              key={url}
              className="instagram-media"
              data-instgrm-permalink={url}
              data-instgrm-version="14"
              style={{
                background: 'var(--card)',
                border: '1px solid var(--line)',
                borderRadius: 0,
                margin: 0,
                maxWidth: 340,
                width: '100%',
                minWidth: 'auto',
              }}
            >
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'block',
                  padding: 20,
                  color: 'var(--ink)',
                  textDecoration: 'none',
                  fontFamily: 'var(--mono)',
                  fontSize: 12,
                  letterSpacing: '0.08em',
                }}
              >
                인스타그램에서 보기
              </a>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
