# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Coleccionistas de Disney Lorcana que hablan español. Abren sobres y escanean cartas en Android. En el móvil o el ordenador buscan una edición concreta, revisan qué les falta para completar un álbum y preparan mazos con las cartas que tienen.

## Product Purpose

MiTinta mantiene una colección personal sincronizada entre Android y la web. El coleccionista puede identificar una carta, registrar copias normales y foil, consultar su valor orientativo y saber qué necesita para completar una edición o un mazo.

## Positioning

Una carta escaneada en Android puede aparecer en la web en tiempo real, con aviso y sonido para cartas valiosas. El reconocimiento se realiza en el dispositivo. El visor web reproduce el acabado foil con máscaras específicas de cada perfil.

## Operating Context

- La portada está en `/`, la aplicación en `/collection/` y la política en `/privacy/`. El sitio principal es [mitinta.app](https://mitinta.app/).
- [MiTinta para Android](https://play.google.com/store/apps/details?id=com.jorge.lorcanalector) está disponible en Google Play. El 27 de diciembre de 2026 a las 11:28, hora peninsular española, Play Console mostraba la versión 1.0.24 (código 25) en producción al 100 %.
- Android reconoce las cartas mediante OCR sin guardar ni enviar imágenes de la cámara. Supabase gestiona el acceso por correo y contraseña y la sincronización en tiempo real de `collection_entries`.
- Lorcast aporta datos e imágenes de las cartas. Los archivos públicos de Cardmarket proporcionan precios orientativos en euros. Las listas de mazos iniciales proceden de LorcanaJSON.

## Capabilities and Constraints

- Catálogo y Álbumes se consultan sin cuenta. La web abre el catálogo al entrar en `/collection/` sin especificar vista. Mi colección y Mis mazos requieren iniciar sesión para gestionar datos propios. Un mazo compartido se puede consultar mediante su enlace público.
- El buscador rápido abre la ficha de una carta. En las cartas con varias impresiones, el usuario elige la edición antes de modificar las copias.
- La colección se consulta por cartas o por ediciones, con progreso y objetivo de colección completa o *master set*. Admite importar mazos iniciales, exportar CSV para Dreamborn y copiar o descargar listas de faltantes para Cardmarket.
- Colección, Catálogo y el selector de cartas de Mazos comparten búsqueda, tintas, rarezas, tipos, costes de 1 a 8 y 9+, precio y ordenación. Basta con cumplir una opción dentro de cada grupo y deben cumplirse todos los grupos activos. Cada vista conserva su propio estado.
- La cuenta permite gestionar conexiones de IA y solicitar el borrado de la cuenta. El producto es gratuito, sin anuncios, suscripciones ni compras.

## Brand Commitments

- La marca es **MiTinta**. Lorcana Lector es el nombre anterior y sigue presente en el identificador de Android. Se conserva el contenido de la política de privacidad.
- **Nocturna**, elegida por el propietario a partir de la app Android, es la identidad de la web. La portada, la aplicación y la política abren en Nocturna en la primera visita. Claro es opcional. Se respeta la preferencia guardada incluso si precede al rediseño.
- La web reutiliza el cielo, el libro y la gema de Android, además de los símbolos oficiales de tinta, rareza y coste. Se mantienen los créditos de Disney Lorcana TCG y el aviso visible de herramienta gratuita de fans sin afiliación a Disney ni a Ravensburger.
- El español es directo y concreto. Se distinguen las cifras personales, los datos de prueba y los precios orientativos.

## Evidence on Hand

- Las imágenes de Lorcast, los perfiles foil y los 23 mazos iniciales proceden del catálogo y los archivos generados en `frontend/src/`.
- La portada usa cartas de Lorcast y una grabación real del escáner Android en emulador. La demostración identifica las cartas y los precios de prueba.
- Las capturas de la web deben proceder del sitio renderizado. Las vistas privadas de revisión emplean datos de ejemplo. No se presentan como una colección real del usuario ni como prueba de sincronización.
- No hay testimonios, cifras de usuarios, valoraciones ni prensa que respalden afirmaciones promocionales.

## Product Principles

1. Registrar una carta con el menor número de pasos posible.
2. Mantener a la vista la carta, su edición y los datos necesarios para decidir.
3. Explicar qué se procesa en el móvil y qué se sincroniza.
4. Mantener filtros y controles coherentes al cambiar de vista o tema.
5. Identificar con claridad los ejemplos, los precios orientativos y el carácter no oficial de la herramienta.

## Accessibility & Inclusion

El objetivo es contraste WCAG AA en ambos temas, controles cómodos en móvil, navegación por teclado, foco visible y respeto de `prefers-reduced-motion`. La búsqueda, el cambio de edición y el acceso a la colección deben funcionar sin depender del color ni de pasar el puntero.
