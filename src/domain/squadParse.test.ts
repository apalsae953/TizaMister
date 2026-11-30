import { describe, expect, it } from 'vitest'
import { parseSquadList } from './squadParse'

describe('parseSquadList', () => {
  it('entiende dorsal delante, detrás o sin dorsal', () => {
    const result = parseSquadList('7 Pedro\nLuis 9\n10. Marcos Díaz\n#4 Iker\nJuan (12)\nSergio')
    expect(result.map((p) => [p.number, p.name])).toEqual([
      [7, 'Pedro'],
      [9, 'Luis'],
      [10, 'Marcos Díaz'],
      [4, 'Iker'],
      [12, 'Juan'],
      [null, 'Sergio'],
    ])
  })

  it('detecta la posición si se escribe', () => {
    const result = parseSquadList('1 Unai - Portero\n5 Rubén DFC\n8 Pablo (centrocampista)\nÁlex delantero')
    expect(result.map((p) => [p.name, p.position])).toEqual([
      ['Unai', 'POR'],
      ['Rubén', 'DEF'],
      ['Pablo', 'MED'],
      ['Álex', 'DEL'],
    ])
  })

  it('no confunde apellidos con posiciones', () => {
    const [player] = parseSquadList('3 Vicente Del Bosque')
    expect(player).toMatchObject({ name: 'Vicente Del Bosque', position: null, number: 3 })
  })

  it('ignora líneas vacías y viñetas', () => {
    const result = parseSquadList('\n - 2 Hugo\n• Leo\n\n')
    expect(result.map((p) => p.name)).toEqual(['Hugo', 'Leo'])
  })

  it('recorta nombres demasiado largos', () => {
    const [player] = parseSquadList('A'.repeat(80))
    expect(player.name.length).toBe(40)
  })
})
