import { useUi } from '../ui/UiProvider'
import { leaveGuest, signOutEverywhereLocal } from './actions'
import { useUser } from './AuthProvider'

/**
 * Cerrar sesión. Si es un invitado, avisa antes: al salir se borran sus datos
 * porque ya nadie podría volver a entrar en ellos.
 */
export function useLeave() {
  const user = useUser()
  const ui = useUi()
  return async () => {
    if (!user.isAnonymous) {
      await signOutEverywhereLocal()
      return
    }
    const ok = await ui.confirm({
      title: '¿Salir del modo invitado?',
      message:
        'Se borrarán tus equipos, jugadores y alineaciones de invitado. Si quieres conservarlos, crea antes tu cuenta.',
      confirmLabel: 'Salir y borrar',
      danger: true,
    })
    if (ok) await leaveGuest()
  }
}
