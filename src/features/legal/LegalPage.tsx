import { ArrowLeft } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { Link, NavLink, Navigate, useNavigate, useParams } from 'react-router-dom'
import { APP_NAME } from '../../config/app'
import { LEGAL } from '../../config/legal'

// ---------------------------------------------------------------------------
// Textos legales (España / UE). Revisa los datos de src/config/legal.ts antes
// de publicar la app. Estos textos son una base razonable, no asesoría legal.
// ---------------------------------------------------------------------------

const Owner = () => (
  <ul>
    <li>
      <b>Titular:</b> {LEGAL.ownerName}
    </li>
    <li>
      <b>NIF/CIF:</b> {LEGAL.ownerId}
    </li>
    <li>
      <b>Domicilio:</b> {LEGAL.ownerAddress}
    </li>
    <li>
      <b>Contacto:</b> {LEGAL.contactEmail}
    </li>
  </ul>
)

const DOCS: Record<string, { title: string; body: ReactNode }> = {
  privacidad: {
    title: 'Política de privacidad',
    body: (
      <>
        <p>
          En {APP_NAME} tratamos los mínimos datos necesarios para que puedas preparar y guardar tus alineaciones. No
          vendemos datos, no mostramos publicidad y no usamos herramientas de analítica ni de seguimiento.
        </p>

        <h2>1. Responsable del tratamiento</h2>
        <Owner />

        <h2>2. Qué datos tratamos</h2>
        <ul>
          <li>
            <b>Datos de tu cuenta:</b> correo electrónico, nombre y foto de perfil (si entras con Google) y un
            identificador interno de usuario.
          </li>
          <li>
            <b>Modo invitado:</b> si entras sin cuenta solo se crea un identificador anónimo; no pedimos correo ni
            nombre.
          </li>
          <li>
            <b>Contenido que creas:</b> equipos, jugadores (nombre o apodo, dorsal, posición, estado y notas),
            alineaciones y sistemas.
          </li>
          <li>
            <b>Datos técnicos:</b> los registros de acceso y la dirección IP que nuestros proveedores (Vercel y Google
            Firebase) necesitan para prestar el servicio de forma segura.
          </li>
        </ul>

        <h2>3. Para qué y con qué base legal</h2>
        <ul>
          <li>
            Prestarte el servicio: crear tu cuenta, guardar y sincronizar tus datos entre dispositivos. Base:
            ejecución del contrato (art. 6.1.b RGPD) que aceptas al registrarte.
          </li>
          <li>
            Mantener la seguridad del servicio y evitar abusos. Base: interés legítimo (art. 6.1.f RGPD).
          </li>
        </ul>

        <h2>4. Datos de tus jugadores</h2>
        <p>
          Los datos de los jugadores los introduces tú y tú decides cuáles. Si entrenas a menores, te recomendamos usar
          solo el nombre de pila o un apodo y el dorsal, no subir fotos y no apuntar información médica ni datos
          personales innecesarios. Respecto a esos datos, {APP_NAME} actúa como <b>encargado del tratamiento</b> por
          cuenta del entrenador o del club, que es quien debe contar con la legitimación para tratarlos.
        </p>

        <h2>5. Quién trata tus datos (proveedores)</h2>
        <p>
          Usamos los servicios de Google Firebase (Google Ireland Ltd. y Google LLC) para el inicio de sesión
          (Authentication) y la base de datos (Cloud Firestore), y Vercel Inc. para el alojamiento de la web. La base
          de datos está alojada en la Unión Europea (Madrid). El inicio de sesión y el alojamiento de la web pueden
          implicar transferencias a EE. UU., amparadas en el Marco de Privacidad de Datos UE-EE. UU. y en cláusulas
          contractuales tipo.
        </p>

        <h2>6. Cuánto tiempo los conservamos</h2>
        <p>
          Mientras tengas la cuenta. Si la eliminas, borramos tus datos de la base de datos en ese momento; las copias
          de seguridad del proveedor desaparecen en un plazo limitado.
        </p>
        <p>
          En modo invitado, tus datos se borran cuando sales del modo invitado. Si borras los datos del navegador sin
          haber creado una cuenta, ya no se podrá acceder a ellos.
        </p>

        <h2>7. Tus derechos</h2>
        <p>
          Puedes acceder, rectificar, suprimir, oponerte, limitar el tratamiento y solicitar la portabilidad de tus
          datos. Desde la propia app puedes hacerlo directamente: <b>Ajustes → Descargar mis datos</b> y{' '}
          <b>Ajustes → Eliminar mi cuenta</b>. También puedes escribir a {LEGAL.contactEmail}. Si crees que no hemos
          atendido bien tu solicitud, puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).
        </p>

        <h2>8. Edad mínima</h2>
        <p>Para crear una cuenta debes tener al menos 14 años.</p>

        <h2>9. Seguridad</h2>
        <p>
          Las comunicaciones van cifradas (HTTPS) y las reglas de la base de datos impiden que nadie, salvo tú, pueda
          leer o modificar tu información. Al cerrar sesión se borra la copia de los datos guardada en el dispositivo.
        </p>

        <h2>10. Cambios</h2>
        <p>Si cambiamos esta política te lo indicaremos en la app. Última actualización: {LEGAL.lastUpdate}.</p>
      </>
    ),
  },
  terminos: {
    title: 'Términos de uso',
    body: (
      <>
        <h2>1. Qué es {APP_NAME}</h2>
        <p>
          {APP_NAME} es una herramienta gratuita para que entrenadores de fútbol preparen alineaciones, gestionen su
          plantilla y guarden sistemas de juego. El titular es el indicado en el <Link to="/legal/aviso-legal">Aviso legal</Link>.
        </p>

        <h2>2. Tu cuenta</h2>
        <ul>
          <li>Debes tener al menos 14 años y dar información veraz.</li>
          <li>Eres responsable de mantener seguro el acceso a tu cuenta.</li>
          <li>Puedes eliminar tu cuenta cuando quieras desde Ajustes.</li>
          <li>
            Puedes probar la app como invitado, sin cuenta. Lo que hagas como invitado solo es accesible desde ese
            dispositivo hasta que crees tu cuenta; si borras los datos del navegador antes, se pierde.
          </li>
        </ul>

        <h2>3. Uso aceptable</h2>
        <p>
          No uses el servicio para fines ilícitos, para almacenar contenido ofensivo o para intentar acceder a datos de
          otras personas o sobrecargar el sistema.
        </p>

        <h2>4. Tu contenido</h2>
        <p>
          Lo que creas es tuyo. Solo lo guardamos para prestarte el servicio. Si introduces datos de otras personas
          (por ejemplo, tus jugadores), garantizas que puedes hacerlo y te comprometes a introducir solo lo necesario.
        </p>

        <h2>5. Disponibilidad</h2>
        <p>
          Hacemos lo posible para que el servicio funcione siempre, pero se ofrece “tal cual”, sin garantía de
          disponibilidad ininterrumpida. Te recomendamos descargar de vez en cuando una copia de tus datos.
        </p>

        <h2>6. Responsabilidad</h2>
        <p>
          En la medida que permita la ley, no respondemos de daños indirectos derivados del uso del servicio. Nada de
          esto limita los derechos que te reconoce la normativa de consumidores.
        </p>

        <h2>7. Cambios y ley aplicable</h2>
        <p>
          Podemos actualizar estos términos y te avisaremos en la app. Se rigen por la ley española; si eres
          consumidor, serán competentes los tribunales de tu domicilio. Última actualización: {LEGAL.lastUpdate}.
        </p>
      </>
    ),
  },
  'aviso-legal': {
    title: 'Aviso legal',
    body: (
      <>
        <p>
          En cumplimiento de la Ley 34/2002 de Servicios de la Sociedad de la Información (LSSI-CE), se informa de los
          datos del titular de {LEGAL.website}:
        </p>
        <Owner />
        <h2>Condiciones de uso</h2>
        <p>
          El acceso y uso de la web implica la aceptación de los <Link to="/legal/terminos">Términos de uso</Link> y de
          la <Link to="/legal/privacidad">Política de privacidad</Link>.
        </p>
        <h2>Propiedad intelectual</h2>
        <p>
          El diseño, el código y los textos de {APP_NAME} pertenecen a su titular. Los nombres de equipos y jugadores
          que introduzcan los usuarios son responsabilidad de estos. Las marcas de terceros mencionadas pertenecen a sus
          respectivos titulares.
        </p>
      </>
    ),
  },
  almacenamiento: {
    title: 'Cookies y almacenamiento',
    body: (
      <>
        <p>
          {APP_NAME} <b>no usa cookies de publicidad ni de analítica</b>. Solo guarda en tu dispositivo lo
          estrictamente necesario para funcionar, por lo que no hace falta pedir tu consentimiento (art. 22.2 LSSI):
        </p>
        <ul>
          <li>
            <b>Sesión (Firebase Authentication, IndexedDB):</b> para que no tengas que entrar cada vez.
          </li>
          <li>
            <b>Copia local de tus datos (Cloud Firestore, IndexedDB):</b> para que la app funcione sin cobertura. Se
            borra al cerrar sesión.
          </li>
          <li>
            <b>Archivos de la app (service worker):</b> para cargar rápido e instalarla en el móvil.
          </li>
          <li>
            <b>Preferencias (localStorage):</b> el tema claro/oscuro y el último equipo que abriste.
          </li>
        </ul>
        <p>
          Si entras con Google, la ventana de inicio de sesión es de Google y usa sus propias cookies según su política
          de privacidad.
        </p>
      </>
    ),
  },
}

export function LegalPage() {
  const { doc = '' } = useParams()
  const navigate = useNavigate()
  const page = DOCS[doc]

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [doc])

  if (!page) return <Navigate to="/legal/privacidad" replace />

  return (
    <div className="legal">
      <header className="legal__top">
        <button
          type="button"
          className="link-btn"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
        >
          <ArrowLeft size={18} aria-hidden="true" /> Volver
        </button>
        <nav className="legal__tabs" aria-label="Documentos legales">
          <NavLink to="/legal/privacidad">Privacidad</NavLink>
          <NavLink to="/legal/terminos">Términos</NavLink>
          <NavLink to="/legal/aviso-legal">Aviso legal</NavLink>
          <NavLink to="/legal/almacenamiento">Almacenamiento</NavLink>
        </nav>
      </header>
      <article className="legal__doc">
        <h1>{page.title}</h1>
        {page.body}
      </article>
    </div>
  )
}
