import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { LIMITS } from '../domain/limits'
import type { Modality, SystemSlot } from '../domain/types'
import { track } from '../lib/errors'
import { systemSlotsForSave, toSystem } from './convert'
import { systemRef, systemsCol } from './refs'
import { useLiveList } from './useLive'

export interface SystemInput {
  name: string
  modality: Modality
  slots: SystemSlot[]
}

const clean = (input: SystemInput) => ({
  name: input.name.trim().slice(0, LIMITS.systemName) || 'Mi sistema',
  modality: input.modality,
  slots: systemSlotsForSave(input.slots),
})

/** Sistemas creados por el entrenador (todas las modalidades) */
export function useCustomSystems(uid: string) {
  const list = useLiveList(`systems:${uid}`, () => systemsCol(uid), toSystem)
  return { ...list, items: [...list.items].sort((a, b) => a.name.localeCompare(b.name, 'es')) }
}

export function createSystem(uid: string, input: SystemInput): string {
  const ref = doc(systemsCol(uid))
  void track(setDoc(ref, { ...clean(input), createdAt: serverTimestamp(), updatedAt: serverTimestamp() }))
  return ref.id
}

export function updateSystem(uid: string, systemId: string, input: SystemInput): void {
  void track(updateDoc(systemRef(uid, systemId), { ...clean(input), updatedAt: serverTimestamp() }))
}

export function deleteSystem(uid: string, systemId: string): void {
  void track(deleteDoc(systemRef(uid, systemId)), 'No se pudo borrar')
}
