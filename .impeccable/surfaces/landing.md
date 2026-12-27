---
version: 1
slug: "landing"
primary_target: "landing"
related_targets: ["index.html", "landing/Landing.tsx", "landing/landing.css"]
---

## Scope

Portada pública de MiTinta (`/`), modo Persuade. El visitante puede buscar una carta, abrir un álbum o entrar en Mi colección. El trabajo se hace directamente en la web y se comprueba con capturas reales de escritorio y móvil. La aplicación (`/collection/`) y la política (`/privacy/`) comparten identidad y preferencia de tema.

## Direction contract

THESIS: El libro de Android se abre en la web. El coleccionista puede buscar una carta desde la primera pantalla sin pasar por un formulario de registro.

OWN-WORLD: Nocturna combina cielo azul profundo, títulos en Crimson Pro, marfil y oro, acciones cian, pluma y libro iluminado. Claro conserva la composición con fondos blancos y acciones amatista.

STORY: Buscar una carta o explorar las seis tintas, abrir la ficha, recorrer los álbumes por edición y ver cómo se escanea en Android. La descarga conduce a Google Play.

FIRST VIEWPORT: Cabecera con marca, navegación, tema y Mi colección. A la izquierda, «Tu colección de Lorcana», buscador y accesos. A la derecha, tres cartas en abanico sobre el libro, seis tintas y nombre de la carta central. En móvil, el buscador precede al libro.

FORM: El usuario eligió directamente el boceto 1, Nocturna de Android, primero de tres. No se usó clave aleatoria porque la selección fue explícita. Aprobó «Nocturna como la app, con claro opcional» y «Directamente en la web y con capturas reales».

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Guardrails

- Implementación en código. La vista pública abre el catálogo con `?view=catalog&q=…`. Elegir una tinta o una carta lateral cambia el centro del abanico. La carta central y su nombre abren la ficha correspondiente. La selección inicial es Amatista.
- El carrusel enlaza cada portada con su álbum. En móvil permite deslizar y conserva «Ver todos». La sección Android incluye el vídeo a petición, su aviso de datos de prueba y la [ficha de Google Play](https://play.google.com/store/apps/details?id=com.jorge.lorcanalector).
- La primera visita abre Nocturna. `theme.js` aplica el valor guardado de `mitinta-theme` antes de pintar la página y comparte la elección con la aplicación y la política.
- Mantener visibles el aviso de no afiliación, la procedencia de las imágenes y el carácter orientativo de los precios. Conservar los créditos desplegables y el acceso a privacidad. No añadir testimonios ni métricas sin evidencia.
- Reutilizar el cielo y el libro de Android de `shared/art/`, las imágenes de Lorcast declaradas en `Landing.tsx` y los símbolos oficiales de `frontend/public/ink-icons/`. Conservar la procedencia de la grabación en emulador y del fotograma de `landing/escaner.webp`.
- Revisar navegación por teclado, menú compacto, búsqueda, cambio de tinta, contraste y reducción de movimiento en ambos temas. Las capturas privadas de revisión se hacen con datos de ejemplo y se mantienen fuera del sitio público.
