import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ComponentType } from 'react';
import { GREEK_CHAPTERS } from '../../data/greek';
import {
  GREEK_CHAPTER_SPAN,
  GREEK_TOTAL_PHASES,
  scrollToGreekChapter,
  useScrollProgress,
} from '../../hooks/useScrollProgress';
import './GreekSequence.css';

/** 한 장(챕터) 안에서의 진행도를 각 선의 구간에 맞추어 0~1로 환산한다. */
function seg(p: number, from: number, to: number) {
  if (p <= from) return 0;
  if (p >= to) return 1;
  return (p - from) / (to - from);
}

/** 시작과 끝의 속도를 죽인다. 스크롤을 그대로 따라가면 카메라가 기계처럼 움직인다. */
function smooth(t: number) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/** 두 값 사이를 비율로 섮는다. */
function mix(from: number, to: number, t: number) {
  return from + (to - from) * t;
}

/**
 * 한 장에 태울 카메라 움직임.
 *
 * scale  — 밀고 당기기. 1보다 크면 확대된 상태다.
 * pan    — 좌우 이동. -1(왼쪽 끝) ~ 1(오른쪽 끝). 확대로 생긴 여백 안에서만 움직인다.
 * tilt   — 상하 이동. object-position의 y값(%)다. 작을수록 위를 본다.
 */
interface CameraMove {
  from: { scale: number; pan: number; tilt: number };
  to: { scale: number; pan: number; tilt: number };
}

/**
 * 장마다 다른 카메라를 태운다. 다섯 번 같은 줌인을 반복하면 그게 곧 정지 화면이 된다.
 * 그림의 내용과 방향을 따른다 — 피라미드는 오른쪽에, 회랑은 안쪽으로, 지구는 아래에 있다.
 */
const CAMERAS: CameraMove[] = [
  // Ch.1 탈레스 — 막대에서 출발해 오른쪽 피라미드로 밀고 들어간다.
  { from: { scale: 1.04, pan: -0.55, tilt: 52 }, to: { scale: 1.34, pan: 0.6, tilt: 44 } },
  // Ch.2 피타고라스 — 넓게 보다가 가운데로 조여 들어간다.
  { from: { scale: 1.3, pan: 0.32, tilt: 38 }, to: { scale: 1.02, pan: -0.12, tilt: 56 } },
  // Ch.3 에우클레이데스 — 기둥 사이로 전진하며 시선을 위로 든다.
  { from: { scale: 1.06, pan: 0.3, tilt: 62 }, to: { scale: 1.42, pan: -0.28, tilt: 34 } },
  // Ch.4 아르키메데스 — 옆으로 훑고 지나가면서 천천히 물러난다.
  { from: { scale: 1.36, pan: -0.5, tilt: 46 }, to: { scale: 1.08, pan: 0.42, tilt: 54 } },
  // Ch.5 에라토스테네스 — 지표에서 시작해 하늘로 올라간다.
  { from: { scale: 1.28, pan: 0.18, tilt: 68 }, to: { scale: 1.12, pan: -0.2, tilt: 30 } },
];

/** 진행도 t에서의 카메라 위치를 CSS 변수로 푸어낸다. */
function cameraVars(move: CameraMove, t: number, intensity = 1) {
  const e = smooth(t);
  const scale = mix(move.from.scale, mix(move.from.scale, move.to.scale, e), intensity);
  const pan = mix(0, mix(move.from.pan, move.to.pan, e), intensity);
  const tilt = mix(50, mix(move.from.tilt, move.to.tilt, e), intensity);
  // 확대해서 생긴 여백 밖으로는 못 나간다. 나가면 빈 가장자가 보인다.
  const room = Math.max(0, (scale - 1) / 2) * 100;
  return { scale, shift: pan * room, tilt };
}

interface DrawProps {
  /** 이 장의 진행도 0~1 */
  p: number;
}

/** Ch.1 탈레스 — 그림자와 닮음. 막대의 그림자와 피라미드의 그림자가 같은 비를 이룬다. */
function ThalesFigure({ p }: DrawProps) {
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="탈레스가 그림자로 피라미드 높이를 잰 원리">
      <title>탈레스의 그림자 측정</title>
      <line data-draw="faint" x1="20" y1="300" x2="380" y2="300" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0, 0.12)} />
      <path data-draw="" d="M60 300 L140 130 L220 300" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.1, 0.34)} />
      <line data-draw="faint" x1="140" y1="130" x2="140" y2="300" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.3, 0.42)} />
      <line data-draw="gold" x1="140" y1="300" x2="310" y2="300" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.4, 0.58)} />
      <line data-draw="faint" x1="140" y1="130" x2="310" y2="300" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.46, 0.64)} />
      <line data-draw="terracotta" x1="300" y1="300" x2="300" y2="250" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.6, 0.72)} />
      <line data-draw="gold" x1="300" y1="300" x2="350" y2="300" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.68, 0.8)} />
      <line data-draw="faint" x1="300" y1="250" x2="350" y2="300" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.72, 0.84)} />
      <g style={{ opacity: seg(p, 0.82, 1) }}>
        <text x="146" y="222" textAnchor="start">h</text>
        <text x="218" y="318" textAnchor="middle">s</text>
        <text x="306" y="272" textAnchor="start">h′</text>
        <text x="322" y="318" textAnchor="middle">s′</text>
        <text x="200" y="368" textAnchor="middle" style={{ fontSize: 13 }}>h : s = h′ : s′</text>
      </g>
    </svg>
  );
}

/** Ch.2 피타고라스 — 세 변 위의 정사각형. */
function PythagorasFigure({ p }: DrawProps) {
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="직각삼각형 세 변 위에 세운 정사각형">
      <title>피타고라스 정리</title>
      <path data-draw="" d="M160 250 L160 160 L280 250 Z" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0, 0.26)} />
      <path data-draw="faint" d="M160 232 L178 232 L178 250" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.22, 0.3)} />
      <path data-draw="gold" d="M160 160 L70 160 L70 250 L160 250" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.28, 0.48)} />
      <path data-draw="gold" d="M160 250 L160 370 L280 370 L280 250" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.44, 0.66)} />
      <path data-draw="terracotta" d="M160 160 L280 250 L370 130 L250 40 Z" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.62, 0.88)} />
      <g style={{ opacity: seg(p, 0.85, 1) }}>
        <text x="115" y="210" textAnchor="middle" style={{ fontSize: 14 }}>a²</text>
        <text x="220" y="315" textAnchor="middle" style={{ fontSize: 14 }}>b²</text>
        <text x="265" y="150" textAnchor="middle" style={{ fontSize: 14 }}>c²</text>
      </g>
    </svg>
  );
}

/** Ch.3 에우클레이데스 — 『원론』 제1권 명제 1. 정삼각형 작도. */
function EuclidFigure({ p }: DrawProps) {
  const A = { x: 145, y: 245 };
  const B = { x: 255, y: 245 };
  const C = { x: 200, y: 245 - 95.26 };
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="원론 제1권 명제 1의 정삼각형 작도">
      <title>에우클레이데스의 정삼각형 작도</title>
      <line data-draw="" x1={A.x} y1={A.y} x2={B.x} y2={B.y} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0, 0.14)} />
      <circle data-draw="faint" cx={A.x} cy={A.y} r={110} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.12, 0.42)} />
      <circle data-draw="faint" cx={B.x} cy={B.y} r={110} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.36, 0.66)} />
      <path data-draw="gold" d={`M${A.x} ${A.y} L${C.x} ${C.y} L${B.x} ${B.y}`} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.62, 0.86)} />
      <g style={{ opacity: seg(p, 0.84, 1) }}>
        <circle cx={A.x} cy={A.y} r="3" fill="#F2F1ED" stroke="none" />
        <circle cx={B.x} cy={B.y} r="3" fill="#F2F1ED" stroke="none" />
        <circle cx={C.x} cy={C.y} r="3" fill="#C79A52" stroke="none" />
        <text x={A.x - 14} y={A.y + 20}>A</text>
        <text x={B.x + 8} y={B.y + 20}>B</text>
        <text x={C.x - 4} y={C.y - 12}>Γ</text>
      </g>
    </svg>
  );
}

/** Ch.4 아르키메데스 — 원기둥에 내접한 구. 그의 묘비에 새겨진 도형. */
function ArchimedesFigure({ p }: DrawProps) {
  const cx = 200;
  const cy = 210;
  const r = 92;
  const ry = 26;
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="원기둥에 내접한 구 — 아르키메데스의 묘비 도형">
      <title>아르키메데스의 구와 원기둥</title>
      <line data-draw="" x1={cx - r} y1={cy - r} x2={cx - r} y2={cy + r} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0, 0.14)} />
      <line data-draw="" x1={cx + r} y1={cy - r} x2={cx + r} y2={cy + r} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.06, 0.2)} />
      <ellipse data-draw="" cx={cx} cy={cy - r} rx={r} ry={ry} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.16, 0.36)} />
      <ellipse data-draw="faint" cx={cx} cy={cy + r} rx={r} ry={ry} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.3, 0.5)} />
      <circle data-draw="gold" cx={cx} cy={cy} r={r} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.46, 0.74)} />
      <ellipse data-draw="gold" cx={cx} cy={cy} rx={r} ry={ry} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.66, 0.86)} />
      <g style={{ opacity: seg(p, 0.84, 1) }}>
        <text x={cx} y={cy + r + 62} textAnchor="middle" style={{ fontSize: 13, fill: '#C79A52' }}>원기둥 : 구 = 3 : 2</text>
      </g>
    </svg>
  );
}

/** Ch.5 에라토스테네스 — 두 도시의 그림자 각도로 잰 지구 둘레. */
function EratosthenesFigure({ p }: DrawProps) {
  const cx = 200;
  const cy = 262;
  const R = 118;
  const S = { x: cx, y: cy - R };
  const a = (34 * Math.PI) / 180;
  const A = { x: cx - R * Math.sin(a), y: cy - R * Math.cos(a) };
  const stick = 46;
  const Atip = { x: cx - (R + stick) * Math.sin(a), y: cy - (R + stick) * Math.cos(a) };
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="두 도시의 그림자 각도로 지구 둘레를 계산한 방법">
      <title>에라토스테네스의 지구 둘레 측정</title>
      <circle data-draw="" cx={cx} cy={cy} r={R} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0, 0.3)} />
      <line data-draw="" x1={S.x} y1={S.y} x2={S.x} y2={S.y - stick} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.26, 0.38)} />
      <line data-draw="faint" x1={S.x} y1="26" x2={S.x} y2={S.y - stick} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.34, 0.48)} />
      <line data-draw="terracotta" x1={A.x} y1={A.y} x2={Atip.x} y2={Atip.y} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.44, 0.58)} />
      <line data-draw="faint" x1={Atip.x} y1="26" x2={Atip.x} y2={Atip.y} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.5, 0.64)} />
      <line data-draw="faint" x1={cx} y1={cy} x2={S.x} y2={S.y} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.6, 0.72)} />
      <line data-draw="faint" x1={cx} y1={cy} x2={A.x} y2={A.y} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.64, 0.76)} />
      <path data-draw="gold" d={`M ${cx} ${cy - 56} A 56 56 0 0 0 ${cx - 56 * Math.sin(a)} ${cy - 56 * Math.cos(a)}`} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - seg(p, 0.74, 0.88)} />
      <g style={{ opacity: seg(p, 0.86, 1) }}>
        <text x={cx - 44} y={cy - 64} textAnchor="middle" style={{ fill: '#C79A52' }}>7.2°</text>
        <text x={S.x + 10} y={S.y - 16}>시에네</text>
        <text x={Atip.x - 76} y={Atip.y - 4}>알렉산드리아</text>
      </g>
    </svg>
  );
}

const FIGURES: ComponentType<DrawProps>[] = [
  ThalesFigure,
  PythagorasFigure,
  EuclidFigure,
  ArchimedesFigure,
  EratosthenesFigure,
];

export default function GreekSequence() {
  const [ref, progress] = useScrollProgress<HTMLElement>();
  const chapterRefs = useRef<Array<HTMLElement | null>>([]);
  const [visualProgress, setVisualProgress] = useState<number[]>(() => GREEK_CHAPTERS.map(() => 0));
  const [flowActive, setFlowActive] = useState(0);
  // 기본값은 자연 흐름이다. 프리렌더된 HTML과 자바스크립트가 죽은 브라우저가
  // 스크롤 연출에 기대지 않고 다섯 장과 피날레를 그대로 보게 된다.
  const [flowMode, setFlowMode] = useState(true);
  const count = GREEK_CHAPTERS.length;
  // 한 장을 GREEK_CHAPTER_SPAN만큼 붙잡아 둔다. 사진 하나가 오래 머물며
  // 그 동안 카메라가 밀고·당기고·훑고·올려다본다.
  const raw = progress * GREEK_TOTAL_PHASES;
  const sectionActive = Math.min(count - 1, Math.floor(raw / GREEK_CHAPTER_SPAN));
  const active = flowMode ? flowActive : sectionActive;
  /**
   * 본문을 한 줄씩 올려보낸다. 세 화면을 같은 글로 버티면 멈춰 선 것처럼 보인다.
   * 자연 흐름에서는 솔직히 모두 보여 준다 — 인라인 스타일이 없어야 CSS가 이긴다.
   */
  const step = (p: number, from: number, to: number): CSSProperties => {
    if (flowMode) return {};
    const t = smooth(seg(p, from, to));
    return { opacity: t, transform: `translate3d(0, ${(1 - t) * 26}px, 0)` };
  };
  // 장 안에서의 진행도. 마지막 12%는 다음 장으로 넘기기 전 숨 고를 틈이다.
  const local = Math.min(1, Math.max(0, (raw - active * GREEK_CHAPTER_SPAN) / (GREEK_CHAPTER_SPAN * 0.88)));

  // 피날레 진행도 (0 ~ 2). 자연 흐름(모바일·모션 줄임)에서는 장면을 거치지 않고
  // 마지막에 그냥 놓이므로 스크롤 기반 연출을 꺼 둔다.
  const finaleProgress = flowMode ? 0 : Math.max(0, raw - count * GREEK_CHAPTER_SPAN);

  useEffect(() => {
    const flowQuery = window.matchMedia('(max-width: 900px), (max-height: 849px)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMode = () => setFlowMode(flowQuery.matches || motionQuery.matches);
    updateMode();
    flowQuery.addEventListener('change', updateMode);
    motionQuery.addEventListener('change', updateMode);
    return () => {
      flowQuery.removeEventListener('change', updateMode);
      motionQuery.removeEventListener('change', updateMode);
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const viewport = window.visualViewport?.height ?? window.innerHeight;
      /* 각 장의 실제 article rect를 기준으로 계산해 전체 섹션 길이에 종속되지 않는다. */
      const next = chapterRefs.current.map((element) => {
        if (!element) return 0;
        const rect = element.getBoundingClientRect();
        const articleProgress = (viewport - rect.top) / (viewport + rect.height);
        return Math.min(1, Math.max(0, articleProgress / 0.55));
      });
      setVisualProgress((previous) => (
        next.every((value, index) => Math.abs(value - (previous[index] ?? 0)) < 0.01)
          ? previous
          : next
      ));
      const readingLine = viewport * 0.38;
      let current = 0;
      chapterRefs.current.forEach((element, index) => {
        if (element && element.getBoundingClientRect().top <= readingLine) current = index;
      });
      setFlowActive(current);
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };
    const visualViewport = window.visualViewport;
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    visualViewport?.addEventListener('resize', onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      visualViewport?.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <section
      id="greek"
      ref={ref}
      className="greek-seq press"
      style={{ '--greek-scroll-phases': GREEK_TOTAL_PHASES } as CSSProperties}
      aria-label="그리스 수학이 남긴 다섯 장면"
    >
      <div className="greek-seq__pin">
        <div className="greek-seq__heading">
          <div className="greek-seq__heading-top">
            <span className="eyebrow">GREEK MATHEMATICS · FIVE CHAPTERS</span>
            <span className="greek-seq__count" aria-live="polite">{String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span>
          </div>
          <nav className="greek-seq__nav" aria-label="그리스 수학 챕터 이동">
            {GREEK_CHAPTERS.map((chapter, i) => (
              <a
                key={chapter.id}
                href={`#greek-chapter-${chapter.id}`}
                className={i === active ? 'is-active' : undefined}
                aria-current={i === active ? 'step' : undefined}
                aria-controls={`greek-chapter-${chapter.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  scrollToGreekChapter(i);
                }}
              >
                <span className="ch-no">{chapter.no}</span>
                <span className="ch-name">{chapter.name}</span>
              </a>
            ))}
          </nav>
        </div>

        <div
          className="greek-seq__chapters"
          style={flowMode ? undefined : { opacity: Math.max(0, 1 - finaleProgress * 2), transition: 'opacity 0.3s ease' }}
        >
          {GREEK_CHAPTERS.map((chapter, i) => {
            const Figure = FIGURES[i];
            const state = i === active ? 'active' : i < active ? 'past' : 'future';
            const figureProgress = i === active ? local : i < active ? 1 : 0;
            const inViewProgress = visualProgress[i] ?? 0;
            const diagramProgress = flowMode ? inViewProgress : figureProgress;
            const camera = CAMERAS[i];
            const desk = cameraVars(camera, figureProgress);
            // 모바일은 같은 움직임을 절반 세기로만 태운다. 좌우 흔들림이 크면 멀미한다.
            const mob = cameraVars(camera, inViewProgress, 0.5);
            const visualStyle = {
              '--greek-cam-scale': `${desk.scale}`,
              '--greek-cam-shift': `${desk.shift}%`,
              '--greek-cam-tilt': `${desk.tilt}%`,
              '--greek-cam-scale-m': `${mob.scale}`,
              '--greek-cam-shift-m': `${mob.shift}%`,
              '--greek-cam-tilt-m': `${mob.tilt}%`,
            } as CSSProperties;

            return (
              <article
                key={chapter.id}
                id={`greek-chapter-${chapter.id}`}
                className={`greek-seq__chapter is-${state}`}
                data-chapter-state={state}
                ref={(node) => {
                  chapterRefs.current[i] = node;
                }}
              >
                <div className="greek-seq__visual-track">
                  <div className="greek-seq__visual" style={visualStyle}>
                    <img
                      src={`/greek/${chapter.id}.webp`}
                      alt={`AI 재현 이미지 — ${chapter.name}: ${chapter.title.replace(/\n/g, ' ')}`}
                      loading={i === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                    />
                    <span className="greek-seq__image-caption">AI 재현 이미지 · {chapter.name}</span>
                    <div className="greek-seq__diagram">
                      <div className="greek-seq__figure">
                        <Figure p={diagramProgress} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="greek-seq__copy">
                  <div className="eyebrow" style={{ marginBottom: 14, ...step(figureProgress, 0, 0.1) }}>
                    {chapter.no} · {chapter.era}
                  </div>
                  <div className="seq-greek" style={step(figureProgress, 0.04, 0.16)}>{chapter.glyph}</div>
                  <h2 className="display" style={step(figureProgress, 0.1, 0.24)}>
                    <span className="kr">{chapter.title}</span>
                  </h2>
                  <p className="lede" style={step(figureProgress, 0.24, 0.42)}>{chapter.story}</p>
                  <div className="greek-seq__lesson" style={step(figureProgress, 0.44, 0.62)}>
                    <span className="eyebrow greek-seq__lesson-label">{chapter.lessonLabel}</span>
                    <p>{chapter.lesson}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <div
          className="greek-seq__finale"
          style={flowMode ? undefined : {
            opacity: Math.min(1, finaleProgress * 1.5),
            pointerEvents: finaleProgress > 0 ? 'auto' : 'none',
          }}
        >
          <div className="finale-vortex" style={{ transform: `translate(-50%, -50%) rotate(${finaleProgress * 180}deg) scale(${Math.max(0, 1 - finaleProgress * 0.5)})` }}>
            {GREEK_CHAPTERS.map((ch, i) => {
              const angle = (i / count) * Math.PI * 2;
              const radius = 120 + 80 * (1 - Math.min(1, finaleProgress)); // 점차 줄어드는 원
              return (
                <div 
                  key={ch.id} 
                  className="finale-glyph" 
                  style={{ 
                    transform: `translate(calc(${Math.cos(angle) * radius}px - 50%), calc(${Math.sin(angle) * radius}px - 50%)) rotate(${-finaleProgress * 180}deg)`,
                    opacity: 1 - Math.max(0, (finaleProgress - 1)),
                  }}
                >
                  {ch.glyph}
                </div>
              );
            })}
          </div>
          <div
            className="finale-reveal"
            style={flowMode ? undefined : {
              opacity: Math.min(1, Math.max(0, (finaleProgress - 1) * 1.5)),
              transform: `translate(-50%, -50%) scale(${0.8 + Math.min(1, Math.max(0, finaleProgress - 1)) * 0.2})`,
            }}
          >
            <h2 className="display kr" style={{ color: 'var(--gold)', marginBottom: 16 }}>새로운 차원의 수학</h2>
            <p className="lede" style={{ margin: 0 }}>흩어진 원리들이 하나로 연결될 때,<br />진짜 실력이 깨어납니다.</p>
          </div>
        </div>

        <div className="greek-seq__progress" aria-hidden="true">
          <i style={{ transform: `scaleX(${progress})` }} />
        </div>
      </div>
    </section>
  );
}
