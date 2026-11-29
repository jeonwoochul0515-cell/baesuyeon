import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { GREEK_CHAPTERS } from '../../data/greek';
import Magnetic from '../motion/Magnetic';
import { scrollToGreekChapter } from '../../hooks/useScrollProgress';
import './HeroSection.css';

interface HeroSectionProps {
  scrollTo: (id: string) => void;
}

export default function HeroSection({ scrollTo }: HeroSectionProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const scene = ref.current;
      if (!scene) return;
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: scene,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.45,
          invalidateOnRefresh: true,
        },
      });
      timeline
        .to(scene.querySelector('.hero-art'), { scale: 1.85, ease: 'none', duration: 1 }, 0)
        .to(scene.querySelector('.hero-intro'), { y: -45, autoAlpha: 0, duration: 0.38 }, 0.05)
        .fromTo(scene.querySelector('.hero-enter'), { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.3 }, 0.5);
      return () => { timeline.scrollTrigger?.kill(); timeline.kill(); };
    }, ref);
    return () => media.revert();
  }, []);

  return (
    <section id="home" className="hero-journey" ref={ref} aria-label="그리스 수학의 세계로">
      <div className="hero-scene">
        <img className="hero-art" src="/greek/academy.webp" width={1920} height={1080}
          fetchPriority="high" alt="바다를 향해 열린 고대 그리스 학당의 회랑과 수학자 — AI로 재현한 장면" />
        <div className="hero-shade" aria-hidden="true" />
        <div className="hero-intro">
          {/* 상호 검색(이룸수학)이 첫 제목에 정확히 걸리도록 상호·지역·업종을 h1 첫 줄에 둔다(2026-11-29).
              이름은 네이버 플레이스·교습소 신고명과 같은 「이룸수학교습소」(학원법 제15조의2 제2항: 교습소는 ‘교습소’로 표시) */}
          <h1 className="display"><span className="eyebrow">이룸수학교습소 · 경주 황성동 수학 · 반당 최대 5명</span><span className="kr">기하학에는</span><br /><em className="kr">왕도가 없습니다</em></h1>
          <p className="hero-brief">경주 황성동 이룸수학교습소. 스스로 발견하는 힘, 배수연 원장과 함께.</p>
          <div className="hero-entry-actions">
            <Magnetic><button className="cta-btn on-press" onClick={() => scrollTo('contact')}>무료 상담 신청</button></Magnetic>
            <button className="hero-explore" onClick={() => scrollToGreekChapter(0)}>다섯 장면 속으로 ↓</button>
          </div>
        </div>
        <div className="hero-enter" aria-hidden="true">
          <span className="eyebrow">문 너머, 생각이 시작되는 곳</span>
          <p className="display kr">수학을 발견하다</p>
        </div>
        <span className="hero-image-note">고대 그리스 학당 · AI 재현</span>
        <nav className="hero-chapters" aria-label="그리스 수학 다섯 장면 바로가기">
          {GREEK_CHAPTERS.map((chapter, index) => (
            <button key={chapter.id} onClick={() => scrollToGreekChapter(index)}>
              <span>0{index + 1}</span>{chapter.name}
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}
