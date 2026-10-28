// /columns/ 정적 SEO 칼럼 목록 — 단일 출처(Footer·BlogSection이 여기서 가져다 씀).
// 새 칼럼 발행 시 배열 맨 앞에 추가할 것(최신순). Footer·BlogSection은 앞에서 N개만 보여준다.
export interface ColumnLink {
  href: string;
  shortLabel: string; // Footer용 짧은 라벨
  label: string; // BlogSection·목록용 질문형 긴 라벨
}

export const COLUMNS: ColumnLink[] = [
  {
    href: '/columns/math-careless-mistakes/',
    shortLabel: '수학 시험 실수 줄이는 법',
    label: '수학 시험 실수, 왜 반복되고 어떻게 줄일 수 있을까요?',
  },
  {
    href: '/columns/jungdeung-naesin-gichul/',
    shortLabel: '경주 중학교 수학 내신 기출문제',
    label: '경주여중·경주중·계림중 수학 내신 기출문제, 어떻게 구해야 할까요?',
  },
  {
    href: '/columns/gyeongju-math-academy-guide/',
    shortLabel: '경주 수학학원 고르는 기준 5가지',
    label: '경주 수학학원, 어떻게 골라야 할까? — 학부모 확인 기준 5가지',
  },
  {
    href: '/columns/gyeongju-naesin-math/',
    shortLabel: '경주 고등학교 내신 수학 대비법',
    label: '경주 고등학교 내신 수학, 어떻게 대비하나? — 학교별 3단계 준비법',
  },
  {
    href: '/columns/gyeongju-math-academy-cost/',
    shortLabel: '경주 수학학원비 총정리',
    label: '경주 수학학원비는 얼마인가요? — 학년별 수강료 총정리',
  },
  {
    href: '/columns/tutoring-vs-academy/',
    shortLabel: '수학과외 vs 수학학원',
    label: '경주에서 수학과외와 수학학원, 어느 쪽이 맞을까?',
  },
];
