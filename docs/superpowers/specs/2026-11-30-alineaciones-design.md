# Tiza — app de alineaciones para entrenadores (diseño)

Fecha: 2026-11-30 · Estado: aprobado por el usuario en conversación

## Intención

Herramienta para entrenadores de fútbol: preparar alineaciones de su equipo
(titulares, suplentes y no convocados) moviendo a los jugadores libremente con
el dedo o el ratón, guardar sistemas y alineaciones con el nombre que quieran y
tenerlo todo sincronizado entre el móvil y el ordenador con su cuenta (Google o
email).

**El móvil es el uso principal.** Todo se diseña primero para pantalla vertical
de teléfono y después se amplía a escritorio.

## Objetivos

- Fútbol 11 como modalidad principal; cada equipo puede cambiar a F8, F7 o F5.
- Biblioteca amplia de sistemas predefinidos por modalidad + sistemas propios.
- Alineaciones ilimitadas por equipo, con búsqueda, favoritas, duplicar y
  renombrar.
- Vista de campo completo o medio campo (elegible por alineación).
- Arrastrar y soltar: mover libremente, intercambiar jugadores, sacar al
  banquillo, meter desde el banquillo.
- Deshacer / rehacer.
- Exportar la alineación como imagen y compartirla (WhatsApp, etc.).
- Varios equipos por cuenta.
- Funciona sin conexión (PWA instalable + caché local de Firestore).
- Seguridad: cada entrenador solo puede leer y escribir lo suyo; validación de
  datos en las reglas de Firestore; cabeceras de seguridad en el hosting.
- Legal (España/UE): política de privacidad, términos, aviso legal, información
  de almacenamiento local, exportar datos y borrar cuenta desde la app.

## No-objetivos (v1)

- Equipos compartidos entre varios entrenadores (cada uno edita lo suyo).
- Fotos de jugadores (exigen plan de pago de Firebase y serían fotos de menores
  en fútbol base).
- Pizarra de dibujo con flechas, estadísticas, convocatorias por partido con
  minutos jugados.

## Anti-objetivos

- Que parezca una plantilla genérica hecha por IA (degradados morados, tarjetas
  todas iguales, tipografía por defecto).
- Que en el móvil haya que hacer zoom, que el arrastre haga scroll de la página
  o que los botones sean pequeños.
- Pedir datos personales que no hacen falta.

## Enfoques considerados

| Enfoque | Ventajas | Inconvenientes |
|---|---|---|
| **Web PWA (React + Vite + Firebase)** ✅ | Un solo código para móvil y PC, se instala en la pantalla de inicio, despliegue gratis en Firebase Hosting, sin tiendas de apps | En iOS algunas APIs (vibración) no existen |
| App nativa (React Native / Flutter) | Sensación 100 % nativa | Dos tiendas, cuentas de desarrollador de pago, y aun así haría falta la web para el PC |
| Web sin PWA | Más simple | No se instala ni funciona sin conexión en el campo |

Elegido: **PWA** (decisión técnica mía; el usuario delegó el cómo).

## Decisiones técnicas

- **Front:** React + TypeScript + Vite, React Router. CSS propio con variables
  (tema claro/oscuro), sin framework de componentes.
- **Tipografía autoalojada** (@fontsource: Barlow + Barlow Condensed): cargar
  Google Fonts desde sus servidores tiene problemas con el RGPD.
- **Firebase (plan gratuito Spark):** Authentication (Google + email/contraseña),
  Cloud Firestore (ubicación en la UE), Hosting.
- **Arrastre propio con Pointer Events** (sin librería): funciona igual con
  ratón, dedo y lápiz; `touch-action: none` en las fichas.
- **Coordenadas relativas** (0–100 en ambos ejes, portería propia abajo): la
  misma alineación se ve bien en campo completo y en medio campo.
- **Guardado automático** con retardo (~700 ms) y estado visible
  ("Guardado" / "Sin conexión, se sincronizará").
- **Imagen exportada** dibujada a mano en `<canvas>` (1080×1350) para que sea
  fiable en todos los navegadores.

## Modelo de datos (Firestore)

```
users/{uid}                                perfil mínimo + aceptación de términos
users/{uid}/teams/{teamId}                 nombre, modalidad, colores
users/{uid}/teams/{teamId}/players/{id}    nombre, dorsal, posición, estado, notas
users/{uid}/teams/{teamId}/lineups/{id}    nombre, sistema, vista, huecos, banquillo, notas
users/{uid}/systems/{id}                   sistemas propios (nombre, modalidad, huecos)
```

Los "no convocados" se calculan: jugadores que no están ni en el campo ni en el
banquillo.

## Pantallas

1. **Portada / acceso** (sin sesión): presentación + Google / email.
2. **Equipo** con pestañas inferiores en móvil: Alineaciones · Plantilla ·
   Sistemas · Ajustes. Selector de equipo arriba.
3. **Editor de alineación** a pantalla completa: campo, banquillo, barra de
   herramientas (sistema, vista, convocatoria, exportar), deshacer/rehacer.
4. **Editor de sistema propio**: mismo campo, solo posiciones con etiqueta.
5. **Legal**: privacidad, términos, aviso legal, almacenamiento.

## Lo que queda a criterio del constructor

Nombre de la app ("Tiza", configurable en un único sitio), paleta exacta,
lista concreta de sistemas predefinidos, textos legales (con huecos para los
datos del titular que debe rellenar el usuario).
