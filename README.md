# TizaMister · Alineaciones para entrenadores

Web-app (instalable en el móvil) para preparar alineaciones de fútbol moviendo a
los jugadores con el dedo o el ratón. Fútbol 11 como modalidad principal, con
fútbol 8, fútbol 7 y sala.

**En producción:** https://tizamister.vercel.app (Vercel). Base de datos e inicio de sesión: Firebase.

## Qué incluye

- Inicio de sesión con Google o con email (sincroniza móvil y ordenador).
- Modo invitado (cuenta anónima de Firebase): se usa todo sin registrarse y,
  al crear la cuenta con Google o email, se conserva lo hecho.
- Varios equipos por cuenta, cada uno con su modalidad y sus colores.
- Plantilla: dorsal, posición, demarcación, pie, estado (lesionado, sancionado…)
  y notas. Alta rápida pegando una lista desde WhatsApp o Excel.
- Alineaciones ilimitadas con nombre, rival, fecha, notas y favoritas.
- Editor táctil: mover, intercambiar, meter desde el banquillo, sacar al
  banquillo, capitán, deshacer/rehacer y guardado automático.
- 29 sistemas de F11 (más los de F8, F7 y sala) y sistemas propios.
- Campo entero o medio campo.
- Exportar la alineación como imagen para compartir.
- Funciona sin conexión (PWA + caché local de Firestore).
- Tema oscuro y claro (para usar a pleno sol).
- Privacidad: exportar datos y borrar cuenta desde Ajustes; textos legales.

## Tecnología

React + TypeScript + Vite · Firebase (Authentication, Cloud Firestore en
Madrid `europe-southwest1`) · Web alojada en Vercel · PWA con `vite-plugin-pwa`.

```
src/domain     Lógica pura (sistemas, operaciones de alineación) + pruebas
src/data       Lectura/escritura en Firestore
src/features   Pantallas (editor, equipo, sistemas, acceso, legal)
src/ui         Componentes base
src/styles     Estilos (tokens de diseño, móvil primero)
firestore.rules  Reglas de seguridad (cada usuario solo accede a lo suyo)
```

## Desarrollo

```bash
npm install
npm test               # pruebas de la lógica
npm run dev            # contra el Firebase real
```

Para trabajar sin tocar datos reales, con los emuladores de Firebase
(necesita Java):

```bash
npm run emulators      # en una terminal
npm run dev:emu        # en otra
```

## Publicar

- **Web (Vercel):** se publica sola al subir cambios a GitHub (`git push`).
  La configuración está en `vercel.json` (rutas de la app y cabeceras de
  seguridad). No hace falta ninguna variable de entorno: la configuración web
  de Firebase va en `src/lib/firebase.ts` (no es secreta).
- **Reglas de la base de datos (Firebase):** cuando cambie `firestore.rules`,

  ```bash
  npm run deploy:rules
  ```

- Cada dominio donde esté la web debe estar en Firebase → Authentication →
  Configuración → Dominios autorizados (para entrar con Google).
- `npm run deploy` sigue publicando también en Firebase Hosting
  (tiza-alineaciones.web.app) si se quiere usar como copia.

## Pendiente antes de abrirla al público

0. En Firebase → Authentication → Método de inicio de sesión, activar
   **Google**, **Correo electrónico/contraseña** y **Anónimo** (invitado).
1. Rellenar los datos del titular en `src/config/legal.ts` (nombre, NIF,
   domicilio y correo de contacto) para el aviso legal y la privacidad.
2. (Opcional) Dominio propio en Vercel (y añadirlo a los dominios autorizados de Firebase).
3. (Opcional) Activar App Check para frenar abusos automatizados.
