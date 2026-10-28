import { createRoot } from 'react-dom/client';
import { useLayoutEffect } from 'react';
import AnimatedContent from './components/motion/AnimatedContent';
import './styles/content-pages.css';
import { watchContactClicks } from './lib/naverConversion';

// 칼럼의 전화·카톡 누름도 광고 전환으로 센다(홈과 같은 함수)
watchContactClicks();

const ROOT_ID = 'content-pages-root';

/**
 * 정적 칼럼의 DOM을 그대로 둔 채, 각 블록을 AnimatedContent의 자식으로
 * 옮긴다. 본문을 다시 문자열로 렌더링하지 않으므로 링크·앵커·스키마와
 * 자바스크립트가 꺼진 상태의 읽기 경험이 모두 유지된다.
 */
function collectTargets(): HTMLElement[] {
  const targets: HTMLElement[] = [];
  const seen = new Set<HTMLElement>();

  const add = (element: HTMLElement | null) => {
    if (element && !seen.has(element)) {
      seen.add(element);
      targets.push(element);
    }
  };

  add(document.querySelector<HTMLElement>('.col-header'));
  add(document.querySelector<HTMLElement>('.breadcrumb'));

  const article = document.querySelector<HTMLElement>('main article');
  const content = article ?? document.querySelector<HTMLElement>('main');
  content?.querySelectorAll<HTMLElement>(':scope > *').forEach(add);

  add(document.querySelector<HTMLElement>('.col-footer'));
  return targets;
}

export function ContentPageEnhancer({ targets }: { targets: HTMLElement[] }) {
  useLayoutEffect(() => {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;

    const wrappers = Array.from(
      root.querySelectorAll<HTMLElement>('[data-content-reveal]'),
    );

    targets.forEach((target, index) => {
      const wrapper = wrappers[index];
      const parent = target.parentElement;
      if (!wrapper || !parent) return;

      parent.insertBefore(wrapper, target);
      wrapper.append(target);
    });
  }, [targets]);

  return (
    <>
      {targets.map((target, index) => (
        <AnimatedContent
          key={`${target.tagName}-${index}`}
          as="div"
          className="content-reveal"
          data-content-reveal={String(index)}
          distance={28}
          duration={0.65}
          ease="power3.out"
          initialOpacity={0}
          threshold={0.12}
          delay={Math.min(index * 0.045, 0.36)}
        >
          {null}
        </AnimatedContent>
      ))}
    </>
  );
}

function mountContentEnhancer() {
  if (!document.body || document.getElementById(ROOT_ID)) return;

  const rootElement = document.createElement('div');
  rootElement.id = ROOT_ID;
  rootElement.className = 'content-enhance-root';
  rootElement.setAttribute('aria-hidden', 'true');
  document.body.append(rootElement);

  createRoot(rootElement).render(<ContentPageEnhancer targets={collectTargets()} />);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountContentEnhancer, {
    once: true,
  });
} else {
  mountContentEnhancer();
}
