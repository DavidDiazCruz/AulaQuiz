import { Link } from 'react-router-dom';

export function BrandMark() {
  return (
    <span className="aq-brand-mark" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <path d="M32 13 9 24l23 11 18-8.6V40h5V24L32 13Z" fill="#fff" />
        <path d="M19 33v8c0 4 6 8 13 8s13-4 13-8v-8l-13 6-13-6Z" fill="#FFC53D" />
      </svg>
    </span>
  );
}

export default function Brand({ to = '/', onDark = false }) {
  return (
    <Link to={to} className={`aq-brand ${onDark ? 'on-dark' : ''}`} aria-label="AulaQuiz, ir al inicio">
      <BrandMark />
      <span>Aula<b>Quiz</b></span>
    </Link>
  );
}
