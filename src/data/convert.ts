import { Timestamp, type DocumentData, type DocumentSnapshot } from 'firebase/firestore'
import { DEFAULT_RIVAL_COLOR } from '../domain/board'
import { isModality } from '../domain/modalities'
import type {
  Foot,
  Lineup,
  Player,
  PlayerStatus,
  PositionGroup,
  Rival,
  Slot,
  SystemDef,
  SystemSlot,
  Team,
} from '../domain/types'

// Convierte documentos de Firestore en objetos del dominio con valores por
// defecto seguros: si un campo falta o viene mal, la app no se rompe.

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback)
const num = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
const date = (v: unknown): Date | null => (v instanceof Timestamp ? v.toDate() : null)
const color = (v: unknown, fallback: string): string =>
  typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback

function readData(snap: DocumentSnapshot): DocumentData {
  // "estimate": mientras el servidor no confirma la hora, usa la local
  return snap.data({ serverTimestamps: 'estimate' }) ?? {}
}

export function toTeam(snap: DocumentSnapshot): Team {
  const d = readData(snap)
  return {
    id: snap.id,
    name: str(d.name, 'Mi equipo'),
    modality: isModality(d.modality) ? d.modality : 'f11',
    shirtColor: color(d.shirtColor, '#c8102e'),
    numberColor: color(d.numberColor, '#ffffff'),
    gkColor: color(d.gkColor, '#f2c200'),
    createdAt: date(d.createdAt),
    updatedAt: date(d.updatedAt),
  }
}

const POSITIONS: PositionGroup[] = ['POR', 'DEF', 'MED', 'DEL']
const STATUSES: PlayerStatus[] = ['ok', 'doubt', 'injured', 'suspended', 'unavailable']

export function toPlayer(snap: DocumentSnapshot): Player {
  const d = readData(snap)
  return {
    id: snap.id,
    name: str(d.name, 'Sin nombre'),
    number: typeof d.number === 'number' ? d.number : null,
    position: POSITIONS.includes(d.position) ? d.position : 'MED',
    role: str(d.role),
    status: STATUSES.includes(d.status) ? d.status : 'ok',
    foot: (['R', 'L', 'B'].includes(d.foot) ? d.foot : null) as Foot,
    notes: str(d.notes),
    createdAt: date(d.createdAt),
    updatedAt: date(d.updatedAt),
  }
}

function toSystemSlots(value: unknown): SystemSlot[] {
  if (!Array.isArray(value)) return []
  return value.map((raw) => ({
    x: num(raw?.x, 50),
    y: num(raw?.y, 50),
    label: str(raw?.label, 'MC').slice(0, 4),
  }))
}

function toSlots(value: unknown): Slot[] {
  if (!Array.isArray(value)) return []
  return value.map((raw, i) => ({
    id: str(raw?.id, `s${i}`),
    x: num(raw?.x, 50),
    y: num(raw?.y, 50),
    label: str(raw?.label, 'MC').slice(0, 4),
    playerId: typeof raw?.playerId === 'string' ? raw.playerId : null,
  }))
}

function toRivals(value: unknown): Rival[] {
  if (!Array.isArray(value)) return []
  return value.map((raw, i) => ({
    id: str(raw?.id, `r${i}`),
    x: num(raw?.x, 50),
    y: num(raw?.y, 30),
    number: typeof raw?.number === 'number' ? raw.number : null,
  }))
}

export function toLineup(snap: DocumentSnapshot): Lineup {
  const d = readData(snap)
  return {
    id: snap.id,
    name: str(d.name, 'Alineación'),
    modality: isModality(d.modality) ? d.modality : 'f11',
    systemName: str(d.systemName),
    view: d.view === 'half' ? 'half' : 'full',
    rivals: toRivals(d.rivals),
    rivalColor: color(d.rivalColor, DEFAULT_RIVAL_COLOR),
    slots: toSlots(d.slots),
    bench: Array.isArray(d.bench) ? d.bench.filter((id: unknown) => typeof id === 'string') : [],
    captainId: typeof d.captainId === 'string' ? d.captainId : null,
    opponent: str(d.opponent),
    matchDate: str(d.matchDate),
    notes: str(d.notes),
    favorite: d.favorite === true,
    createdAt: date(d.createdAt),
    updatedAt: date(d.updatedAt),
  }
}

export function toSystem(snap: DocumentSnapshot): SystemDef {
  const d = readData(snap)
  return {
    id: snap.id,
    name: str(d.name, 'Mi sistema'),
    modality: isModality(d.modality) ? d.modality : 'f11',
    slots: toSystemSlots(d.slots),
    custom: true,
    group: 'Mis sistemas',
  }
}

/** Huecos listos para guardar (solo los campos permitidos) */
export function slotsForSave(slots: Slot[]) {
  return slots.map(({ id, x, y, label, playerId }) => ({ id, x, y, label, playerId }))
}

export function rivalsForSave(rivals: Rival[]) {
  return rivals.map(({ id, x, y, number }) => ({ id, x, y, number }))
}

export function systemSlotsForSave(slots: SystemSlot[]) {
  return slots.map(({ x, y, label }) => ({ x, y, label }))
}
