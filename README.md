# Lorcana Lector Web

Este repositorio contiene MiTinta en https://mitinta.app, publicada mediante Cloudflare Workers Static Assets. La portada está en `/`, la aplicación en `/collection/` y la privacidad en `/privacy/`. Las fuentes están en `landing/` y `frontend/`; los colores y la tipografía comunes en `shared/tokens.css`. GitHub Pages se conserva temporalmente como web anterior.

## Desarrollo y comprobación

```bash
npm ci
npm test
npm run build
```

`npm run build` genera `collection/` y la portada para GitHub Pages. Usa `npm run dev` para la aplicación y `npm run dev:landing` para la portada. `npx vite preview --config vite.landing.config.ts --port 4173` permite revisar ambas compiladas en `/MiTinta.app-web/`. Para configurar Supabase, copia `.env.example` a `.env` y sustituye los valores de ejemplo por la URL y la clave **publicable**. No publiques una clave `service_role` ni subas `.env` al repositorio. Puedes cambiar la ruta pública con `VITE_BASE_PATH`.

Desde el repositorio Android, `web/` apunta a este repositorio como submódulo.

## Acceso con Google

La pantalla de acceso comprueba que Supabase tenga Google habilitado. El proveedor usa el origen `https://mitinta.app` y la URL de retorno que aparece en Supabase Auth. En Supabase, el primer identificador de cliente debe ser el de la aplicación web. A continuación van los identificadores Android separados por comas. El secreto de Google se configura exclusivamente en el proveedor de Supabase.

La web vuelve a `https://mitinta.app/collection/`. El cliente de Google usa PKCE con S256 y conserva el verificador durante un máximo de 15 minutos en la pestaña que inició el acceso. El cliente habitual de MiTinta recibe únicamente la sesión de Supabase. Los enlaces de confirmación y recuperación por correo mantienen su flujo original. Para probar el retorno desde desarrollo, autoriza la URL exacta del entorno de pruebas en su propio servidor.

Con la sesión abierta, el menú **Acceso con Google** permite comprobar el vínculo o volver a entrar por Google con el mismo correo. Antes de renovar la sesión se comprueba que la cuenta de partida siga abierta y que Supabase haya devuelto el mismo identificador.

La sesión y las colecciones se identifican por el usuario de Supabase. Se recomienda usar el mismo correo verificado en ambos dispositivos. Si el usuario elige otro correo podrá crear una cuenta independiente. Nunca se fusionan colecciones desde el navegador.

El icono de acceso procede de los [recursos oficiales de Google](https://developers.google.com/identity/branding-guidelines). Google Sans Medium se sirve localmente con licencia [SIL OFL](frontend/public/OFL-GoogleSans.txt).

## Conexión con IA

MiTinta ofrece un MCP remoto en **https://lorcana-mcp.mitinta.app/mcp** para consultar la colección, calcular faltantes y gestionar los mazos propios con autorización por usuario. En la cuenta de la web, **Conexiones de IA** permite consultar y revocar accesos. La colección es siempre de solo lectura. Consulta [la integración MCP](mcp/README.md) para herramientas, permisos, pruebas y despliegue.

## Publicación en Cloudflare

`npm run build:cloudflare` compila únicamente archivos públicos en `dist/` y genera `.cloudflare/output/v0/`. `MITINTA_CUSTOM_DOMAINS=1 npm run deploy:cloudflare` publica en `mitinta.app` y `www.mitinta.app` mediante la API oficial de Workers, usando `CLOUDFLARE_API_TOKEN`. El publicador conserva la salida de compilación de `cf`, comprueba los dominios y rechaza bindings adicionales antes de reemplazar el Worker. Sin esa variable no publica en producción. `node scripts/deploy-cloudflare.mjs --dry-run` verifica los artefactos sin acceder a Cloudflare. En PowerShell se define la variable con `$env:MITINTA_CUSTOM_DOMAINS='1'`.

`cloudflare/backend.json` contiene exclusivamente configuración pública: URL autorizada, clave publicable/anónima, versión y mantenimiento. El build rechaza destinos ajenos y claves privilegiadas. Se puede usar `MITINTA_BACKEND_CONFIG_FILE` para un archivo externo. No incluir contraseñas ni claves de servicio. La web verifica esta configuración al arrancar y antes de cada petición a Supabase; un cambio de backend exige nueva sesión. La configuración se sirve sin caché; los documentos HTML se revalidan y no hay fallback HTML para rutas desconocidas.

El workflow `cloudflare.yml` ejecuta pruebas y build de la web y del MCP en cada cambio. Actions publica la web cuando existen `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_DEPLOY_ENABLED=true`. Para Workers Builds, usar `npm run build:cloudflare` y `node scripts/deploy-cloudflare.mjs`, con `MITINTA_CUSTOM_DOMAINS=1` y la credencial de Cloudflare configurada. Usar una sola vía de publicación. El MCP tiene su propia opción `LORCANA_MCP_DEPLOY_ENABLED=true` y requiere aplicar previamente sus migraciones.

La importación de mazos comprados usa las listas de [LorcanaJSON](https://lorcanajson.org/) guardadas en `frontend/src/starterDecks.generated.json`. Cada lista conserva cantidades y acabado foil por carta; las cartas se enlazan al catálogo por set y número de coleccionista. Los iconos de tinta de `frontend/public/ink-icons/` proceden de [Disney Lorcana](https://www.disneylorcana.com/en-US/inks).

## Diseño web

La portada, la colección y la página de privacidad comparten Nocturna con la aplicación Android. Sobre el azul noche se combinan títulos en Crimson Pro, texto de sistema, acentos turquesa y detalles dorados. El libro interactivo permite explorar las tintas. La portada incluye una demostración del escáner y un enlace a [MiTinta en Google Play](https://play.google.com/store/apps/details?id=com.jorge.lorcanalector).

El catálogo y los álbumes se pueden explorar sin cuenta. La gema de búsqueda y el atajo Ctrl/Cmd + K permiten abrir una ficha por nombre o número. Al recorrer las ediciones con Tab o el ratón se mantiene la selección hasta activar un botón. La colección agrupa importación y exportación en «Acciones». Los símbolos de coste del catálogo y de los filtros comparten el recurso oficial.

La primera visita abre Nocturna. El selector conserva el tema claro opcional, guarda `mitinta-theme` en localStorage y sincroniza las pestañas. El arranque del tema se comparte entre `theme.js`, `theme.css` y sus copias de `frontend/public/`. Las paletas están en `shared/tokens.css`. Las transiciones respetan la preferencia del dispositivo de reducir el movimiento.

El catálogo reserva 242 números para Hyperia City (total previsto). Los números ausentes aparecen con ? y no se pueden añadir a la colección ni a los mazos. Los huecos se sustituyen automáticamente cuando el catálogo incorpora sus cartas.

El editor muestra el catálogo a la izquierda y la lista a la derecha. En móvil se cambia entre «Añadir cartas» y «Tu lista». El nombre se edita directamente. «Opciones» agrupa la descripción, la importación, la exportación y la privacidad. «Estado y estadísticas» muestra la disponibilidad, los precios y el análisis. La navegación del catálogo, los álbumes, la colección y los mazos usa la cabecera en escritorio y la barra inferior en móvil.

Mis mazos es una biblioteca independiente del editor: muestra cartas reales, tintas animadas y el set numerado más alto de cada lista. Nuevo mazo exige elegir Core o Infinity antes de abrir el constructor. El botón Mis mazos vuelve a la biblioteca y conserva el borrador local; Continuar borrador permite retomarlo. Los resúmenes y las listas se cargan con paginación.

El visor de cartas permite sumar y restar copias normales o foil mediante un contador. La resta usa una copia existente del acabado y la impresión seleccionados, incluso si está en otro idioma; nunca crea cantidades negativas. El acabado seleccionado se conserva al actualizar la colección y los controles se bloquean mientras se guarda.

El visor incluye un enlace a la impresión seleccionada en Cardmarket, que abre otra pestaña. Los enlaces canónicos proceden de LorcanaJSON y se actualizan con `npm run sync:cardmarket-links`. Si no existe un enlace inequívoco para esa impresión, se ofrece una búsqueda por el nombre completo de la carta.


### Navegación de la aplicación

Las secciones comparten menú y dirección tanto con cuenta como sin ella:
`/collection/?view=catalog`, `?view=albums`, `?view=collection` y `?view=decks`.
Los álbumes conservan la edición con `album=<set>` y los mazos abiertos con
`editor=<id>`. Atrás, Adelante y recargar mantienen estos destinos. Las vistas
personales solicitan acceso y continúan en el destino elegido; cancelar regresa
al punto de exploración anterior. Los enlaces públicos `?deck=<id>` se mantienen.

El constructor identifica el campo «Nombre del mazo», conserva el borrador al
cambiar de sección y permite ampliar el catálogo con «Mostrar más cartas».
