import { forwardRef, memo, type HTMLAttributes, type ReactNode } from 'react'
import type { PitchView } from '../../domain/types'
import { arcPath, FIELD_RECT, pitchShapes, stripes, VIEWBOX } from './geometry'

const SHAPES = pitchShapes()
const STRIPES = stripes()

/** Dibujo del césped y las líneas (no cambia, así que se memoriza) */
const PitchMarkings = memo(function PitchMarkings({ view }: { view: PitchView }) {
  const vb = VIEWBOX[view]
  return (
    <svg
      className="pitch__svg"
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x={0} y={0} width={68} height={105} className="pitch__grass" />
      {STRIPES.map((s, i) => (
        <rect
          key={i}
          x={FIELD_RECT.x}
          y={s.y}
          width={FIELD_RECT.w}
          height={s.h}
          className={i % 2 ? 'pitch__stripe' : 'pitch__stripe pitch__stripe--alt'}
        />
      ))}
      <g className="pitch__lines">
        {SHAPES.map((shape, i) => {
          switch (shape.t) {
            case 'rect':
              return <rect key={i} x={shape.x} y={shape.y} width={shape.w} height={shape.h} />
            case 'line':
              return <line key={i} x1={shape.x1} y1={shape.y1} x2={shape.x2} y2={shape.y2} />
            case 'circle':
              return <circle key={i} cx={shape.cx} cy={shape.cy} r={shape.r} />
            case 'arc':
              return <path key={i} d={arcPath(shape.cx, shape.cy, shape.r, shape.a0, shape.a1)} />
            case 'dot':
              return <circle key={i} cx={shape.cx} cy={shape.cy} r={shape.r} className="pitch__dot" />
          }
        })}
      </g>
    </svg>
  )
})

interface PitchProps extends HTMLAttributes<HTMLDivElement> {
  view: PitchView
  children?: ReactNode
}

/**
 * Campo de fútbol vertical. Los hijos (fichas) se colocan en % sobre él:
 * left = x%, top = y%.
 */
export const Pitch = forwardRef<HTMLDivElement, PitchProps>(function Pitch(
  { view, children, className = '', ...rest },
  ref,
) {
  return (
    <div ref={ref} className={`pitch pitch--${view} ${className}`} {...rest}>
      <PitchMarkings view={view} />
      <div className="pitch__layer">{children}</div>
    </div>
  )
})
