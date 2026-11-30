import { describe, expect, it } from 'vitest'
import { buildFormation, findPreset, presetsFor } from './formations'
import { MODALITIES, MODALITY_ORDER } from './modalities'

describe('buildFormation', () => {
  it('F11 4-4-2 genera 11 huecos con el portero primero', () => {
    const slots = buildFormation('f11', '4-4-2')
    expect(slots).toHaveLength(11)
    expect(slots[0].label).toBe('POR')
  })

  it('todas las coordenadas están entre 0 y 100', () => {
    for (const slot of buildFormation('f11', '3-4-2-1')) {
      expect(slot.x).toBeGreaterThanOrEqual(0)
      expect(slot.x).toBeLessThanOrEqual(100)
      expect(slot.y).toBeGreaterThanOrEqual(0)
      expect(slot.y).toBeLessThanOrEqual(100)
    }
  })

  it('en 4-4-2 el lateral izquierdo está a la izquierda del derecho', () => {
    const slots = buildFormation('f11', '4-4-2')
    const li = slots.find((s) => s.label === 'LI')!
    const ld = slots.find((s) => s.label === 'LD')!
    expect(li.x).toBeLessThan(ld.x)
  })

  it('los delanteros están más arriba que los defensas y el portero abajo del todo', () => {
    const slots = buildFormation('f11', '4-3-3')
    const dc = slots.find((s) => s.label === 'DC')!
    const dfc = slots.find((s) => s.label === 'DFC')!
    expect(dc.y).toBeLessThan(dfc.y)
    expect(Math.max(...slots.map((s) => s.y))).toBe(slots[0].y)
  })

  it('3-5-2 usa carrileros en la línea de cinco', () => {
    const labels = buildFormation('f11', '3-5-2').map((s) => s.label)
    expect(labels).toContain('CAI')
    expect(labels).toContain('CAD')
  })

  it('acepta etiquetas explícitas', () => {
    const slots = buildFormation('f5', '1-2-1', [['CIE'], ['ALA', 'ALA'], ['PIV']])
    expect(slots.map((s) => s.label)).toEqual(['POR', 'CIE', 'ALA', 'ALA', 'PIV'])
  })

  it('lanza un error si el código no suma los jugadores de la modalidad', () => {
    expect(() => buildFormation('f11', '4-4-3')).toThrow()
  })
})

describe('biblioteca de sistemas', () => {
  it.each(MODALITY_ORDER)('cada sistema de %s tiene los jugadores de su modalidad', (modality) => {
    for (const preset of presetsFor(modality)) {
      expect(preset.slots).toHaveLength(MODALITIES[modality].players)
    }
  })

  it('los identificadores son únicos', () => {
    const ids = MODALITY_ORDER.flatMap((m) => presetsFor(m).map((p) => p.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('fútbol 11 tiene una biblioteca amplia', () => {
    expect(presetsFor('f11').length).toBeGreaterThanOrEqual(25)
  })

  it('encuentra un sistema por su nombre', () => {
    expect(findPreset('f11', '4-2-3-1')?.slots).toHaveLength(11)
    expect(findPreset('f11', 'no-existe')).toBeUndefined()
  })
})
