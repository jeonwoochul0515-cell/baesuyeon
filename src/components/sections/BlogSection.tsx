// 소식 — 카드 그림자 대신 괘선 목록. 제목이 주인공이고 나머지는 뒤로 물러난다.
import Reveal from '../motion/Reveal';
import MaskText from '../motion/MaskText';
import { BLOG_POSTS } from '../../data/posts';
import { BLOG_URL } from '../../data/constants';
import { COLUMNS } from '../../data/columns';

export default function BlogSection() {
  return (
    <section
      id="blog"
      style={{
        padding: 'clamp(88px, 12vw, 144px) 0',
        background: 'var(--bg-soft)',
        borderTop: '1px solid var(--rule)',
      }}
    >
      <div
        className="container"
        style={{ maxWidth: 1240, margin: '0 auto', padding: '0 clamp(20px, 5vw, 72px)' }}
      >
        <Reveal>
          <div className="eyebrow">부록 — 기록</div>
        </Reveal>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 24,
            flexWrap: 'wrap',
            marginTop: 22,
            marginBottom: 44,
          }}
        >
          <MaskText
            className="section-title"
            style={{ fontSize: 'clamp(28px, 3.6vw, 46px)' }}
            lines={[<span className="kr" key="1">수업 밖에서 쓴 글</span>]}
          />
          <a
            href={BLOG_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="eyebrow link-arrow"
          >
            네이버 블로그 전체 →
          </a>
        </div>

        <div style={{ borderTop: '1px solid var(--ink)' }}>
          {BLOG_POSTS.map((post, i) => (
            <Reveal key={post.url ?? i} delay={0.05 * i}>
              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="post-row"
              >
                <span className="eyebrow">{post.date}</span>
                <div>
                  <h3>{post.title}</h3>
                  <p>{post.excerpt}</p>
                </div>
                <span className="eyebrow post-cat">{post.category}</span>
              </a>
            </Reveal>
          ))}
        </div>

        {/* 칼럼 */}
        <Reveal delay={0.1}>
          <div
            style={{
              marginTop: 'clamp(48px, 7vw, 80px)',
              paddingTop: 28,
              borderTop: '1px solid var(--rule)',
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 260px) minmax(0, 1fr)',
              gap: 'clamp(20px, 4vw, 56px)',
            }}
            className="about-grid"
          >
            <div>
              <div className="eyebrow" style={{ marginBottom: 10 }}>학부모를 위한 칼럼</div>
              <p style={{ fontSize: 14, color: 'var(--muted)', lineHeight: 1.75 }}>
                학원 선택부터 내신 대비까지, 상담 때 자주 받는 질문을 글로 정리했습니다.
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {COLUMNS.slice(0, 4).map((c) => (
                <a key={c.href} href={c.href} className="column-link">
                  {c.label}
                </a>
              ))}
              {COLUMNS.length > 4 && (
                <a href="/columns/" className="column-link" style={{ color: 'var(--muted)' }}>
                  칼럼 전체 보기
                </a>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
