import { APP_NAME, APP_WORDMARK } from '../../config/app'

/**
 * Marca de la app: la pizarra del míster (tu jugador "O" con su desmarque en
 * tiza amarilla y el rival "X"), igual que el icono, + el nombre.
 */
export function LogoMark({ className = 'logo__mark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 512 512" aria-hidden="true" focusable="false">
      <rect width="512" height="512" rx="112" fill="#0f1d17" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="36">
        <path d="M310 298 402 390M402 298 310 390" stroke="#eef2ee" />
        <circle cx="166" cy="346" r="58" stroke="#d4f65a" />
        <path d="M182 242C194 170 264 140 378 151" stroke="#d4f65a" />
        <path d="M330 104 380 151 322 189" stroke="#d4f65a" />
      </g>
    </svg>
  )
}

export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const [first, second] = APP_WORDMARK
  return (
    <span className={`logo logo--${size}`}>
      <LogoMark />
      {/* Se lee de seguido, "TizaMister" */}
      <span className="logo__word" title={APP_NAME}>
        {first}
        <span className="logo__accent">{second}</span>
      </span>
    </span>
  )
}
