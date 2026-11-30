import { Pencil, Plus, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '../../auth/AuthProvider'
import { useCustomSystems } from '../../data/systems'
import { groupSystems, presetsFor } from '../../domain/formations'
import { MODALITIES, MODALITY_ORDER } from '../../domain/modalities'
import type { Modality, SystemDef } from '../../domain/types'
import { Button } from '../../ui/Button'
import { Segmented } from '../../ui/Choice'
import { Sheet } from '../../ui/Sheet'
import { Eyebrow } from '../../ui/bits'
import { SystemGrid } from '../editor/EditorSheets'
import { Pitch } from '../pitch/Pitch'
import { Token } from '../pitch/Token'
import { useTeamContext } from './TeamLayout'

export function SystemsPage() {
  const { team } = useTeamContext()
  const user = useUser()
  const navigate = useNavigate()
  const custom = useCustomSystems(user.uid)
  const [modality, setModality] = useState<Modality>(team.modality)
  const [preview, setPreview] = useState<SystemDef | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  const mine = custom.items.filter((s) => s.modality === modality)
  const presets = presetsFor(modality)
  const base = `/equipo/${team.id}`

  const open = (system: SystemDef) => {
    if (system.custom) {
      navigate(`${base}/sistema/${system.id}`)
      return
    }
    setPreview(system)
    setPreviewOpen(true)
  }

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">Sistemas</h1>
          <p className="page__sub">
            {presets.length} predefinidos · {mine.length} tuyos en {MODALITIES[modality].label.toLowerCase()}
          </p>
        </div>
        <Button
          variant="primary"
          icon={<Plus size={18} />}
          onClick={() => navigate(`${base}/sistema/nuevo?modalidad=${modality}`)}
          className="only-wide"
        >
          Crear sistema
        </Button>
      </div>

      <div className="page__filter">
        <Segmented
          label="Modalidad"
          value={modality}
          onChange={setModality}
          options={MODALITY_ORDER.map((m) => ({ value: m, label: MODALITIES[m].short, ariaLabel: MODALITIES[m].label }))}
        />
      </div>

      <section className="group">
        <Eyebrow
          aside={
            <button
              type="button"
              className="link-btn"
              onClick={() => navigate(`${base}/sistema/nuevo?modalidad=${modality}`)}
            >
              <Plus size={16} aria-hidden="true" /> Crear
            </button>
          }
        >
          Mis sistemas
        </Eyebrow>
        {mine.length === 0 ? (
          <button
            type="button"
            className="create-card"
            onClick={() => navigate(`${base}/sistema/nuevo?modalidad=${modality}`)}
          >
            <Sparkles size={22} aria-hidden="true" />
            <span>
              <b>Diseña tu propio sistema</b>
              <small>Parte de uno conocido, mueve las posiciones y ponle el nombre que quieras.</small>
            </span>
          </button>
        ) : (
          <SystemGrid systems={mine} onPick={open} />
        )}
      </section>

      {groupSystems(presets).map((g) => (
        <section key={g.group} className="group">
          <Eyebrow>{g.group}</Eyebrow>
          <SystemGrid systems={g.items} onPick={open} />
        </section>
      ))}

      <Sheet
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={preview?.name ?? ''}
        subtitle={preview?.nick}
        footer={
          <>
            <Button
              icon={<Pencil size={18} />}
              onClick={() => navigate(`${base}/sistema/nuevo?modalidad=${modality}&base=${encodeURIComponent(preview!.name)}`)}
            >
              Personalizar
            </Button>
            {modality === team.modality && (
              <Button variant="primary" onClick={() => navigate(base, { state: { system: preview!.name } })}>
                Usar en alineación
              </Button>
            )}
          </>
        }
      >
        {preview && (
          <div className="preview-pitch">
            <Pitch view="full">
              {preview.slots.map((slot, i) => (
                <Token key={i} slot={{ ...slot, id: `p${i}`, playerId: null }} player={null} shirt="" ink="" bare />
              ))}
            </Pitch>
          </div>
        )}
        {modality !== team.modality && (
          <p className="sheet__text muted">
            Este equipo juega a {MODALITIES[team.modality].label.toLowerCase()}. Puedes cambiar la modalidad en Ajustes.
          </p>
        )}
      </Sheet>
    </div>
  )
}
