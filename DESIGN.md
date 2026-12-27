---
name: "MiTinta"
description: "Nocturna de Android en la web de MiTinta, con tema claro opcional."
colors:
  accent: "#87f3fa"
  accent-hover: "#bbfcff"
  accent-soft: "#0c394f"
  on-accent: "#032336"
  gold: "#ffd696"
  paper: "#030e24"
  surface: "#0a1a34"
  surface-raised: "#102846"
  ink: "#fff8ed"
  muted: "#b3c5df"
  line: "#2a4366"
  line-bright: "#526c91"
  success: "#80e7bd"
  success-soft: "#123c38"
  danger: "#ffadb4"
  danger-soft: "#452235"
  light-accent: "#663699"
  light-accent-hover: "#5d3288"
  light-accent-soft: "#f2edfc"
  light-on-accent: "#ffffff"
  light-gold: "#845318"
  light-paper: "#ffffff"
  light-surface: "#ffffff"
  light-surface-raised: "#f4f4fa"
  light-ink: "#191e35"
  light-muted: "#555d72"
  light-line: "#dce0eb"
  light-line-bright: "#b0b9cf"
  light-success: "#206347"
  light-success-soft: "#edf6f1"
  light-danger: "#a32d3d"
  light-danger-soft: "#fbedef"
typography:
  display:
    fontFamily: "Crimson Pro, Georgia, serif"
    fontSize: "clamp(60px,6.85vw,96px)"
    fontWeight: 550
    lineHeight: 0.97
    letterSpacing: "-.03em"
  headline:
    fontFamily: "Crimson Pro, Georgia, serif"
    fontSize: "clamp(32px,3.2vw,45px)"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-.025em"
  album:
    fontFamily: "Crimson Pro, Georgia, serif"
    fontSize: "clamp(21px,1.9vw,28px)"
    fontWeight: 600
    lineHeight: 1.02
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0"
  price:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "14px"
    fontWeight: 650
  total:
    fontFamily: "Crimson Pro, Georgia, serif"
    fontSize: "clamp(25px,2.1vw,32px)"
    fontWeight: 600
    lineHeight: 1
rounded:
  chip: "7px"
  sm: "10px"
  cover: "12px"
  md: "14px"
  lg: "16px"
  action: "23px"
  circle: "50%"
  search-dialog: "20px"
  pill-lg: "28px"
  panel: "22px"
spacing:
  chip-gap: "6px"
  compact-gap: "8px"
  control-gap: "10px"
  heading-gap: "12px"
  mobile-gutter: "16px"
  album-gap: "18px"
  row-gap: "24px"
  landing-gutter: "clamp(16px,3.8vw,60px)"
  app-gutter: "clamp(18px,3vw,48px)"
components:
  button-landing:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.pill-lg}"
    height: "46px"
    padding: "0 20px"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.action}"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "{colors.on-accent}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.action}"
    padding: "0 15px"
    height: "46px"
  button-secondary-active:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
  input-search:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill-lg}"
    padding: "0 10px 0 17px"
    height: "46px"
  chip-active:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
    rounded: "{rounded.chip}"
    padding: "4px 10px"
    height: "34px"
  navigation-active:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
    rounded: "{rounded.sm}"
    height: "48px"
  card-title:
    textColor: "{colors.ink}"
    typography: "{typography.title}"
  card-price:
    textColor: "{colors.accent}"
    typography: "{typography.price}"
  counter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    height: "40px"
  search-dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.search-dialog}"
    width: "590px"
  viewer:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
  theme-toggle:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.circle}"
    size: "44px"
  album-cover:
    rounded: "{rounded.cover}"
    padding: "19px 21px"
    typography: "{typography.album}"
---

# Design System: MiTinta

## Overview

**Creative North Star: "Nocturna, el libro de MiTinta"**

Nocturna traslada a la web el cielo, el libro y la gema de la app Android. La pluma dorada identifica MiTinta. El libro aparece al presentar la colección y la gema abre la búsqueda rápida. Las cartas conservan su propio marco y sus colores.

El espacio cambia con la tarea. La portada deja sitio a la ilustración, el catálogo acerca los datos a cada carta y privacidad mantiene una columna de lectura. El tema claro conserva los mismos controles, posiciones y recorridos.

**Key Characteristics:**
- Fondo azul noche, texto marfil, detalles dorados y acciones cian.
- Crimson Pro en títulos y totales, tipografía de sistema en controles y datos.
- Cartas a escala, precios tabulares y símbolos oficiales.
- Claro opcional con fondo blanco, detalles ocres y acciones amatista.

## Colors

La paleta de referencia es Nocturna. Las claves sin prefijo describen ese tema y las que empiezan por `light-` describen Claro. En la web ambos usan las mismas variables semánticas de `shared/tokens.css`. El selector aplica la preferencia guardada antes del primer renderizado. Si falta o no puede leerse, abre Nocturna.

### Primary

El acento identifica acciones, enlaces, precios y el destino activo. Su variante suave marca filtros, pestañas y opciones seleccionadas. Al pasar el puntero sobre una acción principal, el cian se aclara en Nocturna y la amatista se oscurece en Claro.

**The Acento de acción Rule.** Empareja siempre el fondo de la acción con su color de texto. En Nocturna el texto sobre cian es azul oscuro y en Claro el texto sobre amatista es blanco.

### Secondary

El oro identifica la marca, el énfasis de los títulos, la edición de una carta y el valor total. En Claro toma un tono ocre. Los pares de éxito y peligro distinguen estados de guardado, disponibilidad y errores, acompañados de texto.

### Neutral

El fondo continuo queda detrás de paneles y controles. La superficie elevada separa opciones y avisos. El texto secundario se reserva para versiones, instrucciones y datos de contexto. La línea tenue divide grupos y la más visible perfila campos.

## Typography

Crimson Pro se sirve localmente con Georgia y serif como alternativas. La interfaz usa la pila de sistema. Los tamaños responden a la función y al ancho disponible.

- **Portada.** El titular usa el peso 550 y dos líneas equilibradas. Hasta 680 px adopta `clamp(46px,12vw,65px)`. Los párrafos de introducción ocupan hasta 42 caracteres de ancho aproximado.
- **Aplicación.** Los títulos de página usan peso 600. En móvil bajan a 34 px y hasta 389 px a 30 px. Las portadas de álbum usan la misma familia con texto equilibrado.
- **Cartas.** La edición precede al nombre en seminegrita. La versión y la rareza tienen menor contraste. El nombre pasa de 15 a 14 px en móvil. El precio destaca al final.
- **Lectura.** Privacidad usa texto de sistema de 16 px con interlineado 1,7. El oro distingue los títulos de sección.

**The Cifras alineadas Rule.** Usa cifras tabulares en precios, cantidades y totales para que un cambio de valor no desplace las columnas.

## Layout

- **Portada.** El contenido alcanza 1280 px. La primera sección reparte el espacio entre texto y cartas en proporción 46 a 54. Hasta 860 px la navegación se recoge en un menú. Hasta 680 px el contenido se apila. El carrusel muestra cuatro, tres o dos álbumes y en móvil deja asomar el siguiente.
- **Aplicación.** El contenido alcanza 1512 px. Los márgenes laterales varían entre 18 y 48 px en escritorio, pasan a 16 px hasta 720 px y a 12 px hasta 389 px. La barra inferior móvil reserva 72 px más el área segura.
- **Catálogo y colección.** Los filtros preceden a las cartas. El catálogo adapta las columnas al espacio, fija tres entre 351 y 465 px y dos hasta 350 px. En la colección interviene también el tamaño elegido por el usuario. La cuadrícula de álbumes da más ancho a cada portada.
- **Mazos.** El editor agrupa vuelta, guardado y opciones. Hasta 850 px el nombre ocupa una fila propia. En móvil se alternan «Añadir cartas» y «Tu lista» sin perder el total.
- **Privacidad.** La columna de lectura alcanza 820 px y deja entre 18 y 36 px de margen interior a cada lado.

## Elevation & Depth

La textura del cielo queda detrás del contenido. La cabecera fija de la aplicación y la barra inferior difuminan el fondo. Los menús, los filtros y el visor emplean la sombra suave. La búsqueda rápida oscurece el fondo y eleva el cuadro de resultados. Las sombras se suavizan en Claro.

**The Marco de la carta Rule.** Aplica la sombra a la imagen. Deja los datos debajo, sobre el fondo de la página.

Con puntero preciso, la carta sube 4 px y recibe un contorno dorado. El libro, el cielo y la gema se mueven lentamente. La preferencia de movimiento reducido desactiva estas animaciones y las transiciones de la interfaz. El visor conserva el tratamiento foil por perfil.

## Shapes

Los buscadores y las acciones principales tienen extremos redondeados. Las pestañas y los filtros activos tienen esquinas más pequeñas. Tema, cuenta y cierre usan controles circulares. En la cuadrícula, la imagen de carta conserva la proporción 63:88 y un radio proporcional a sus lados. Las portadas de álbum son apaisadas, con esquinas de 12 px y un degradado oscuro que da contraste al texto en ambos temas.

## Components

### Buttons

La acción de portada mide al menos 46 px de alto en escritorio. La acción principal de la aplicación parte de 44 px. Los botones secundarios usan superficie y borde. El foco general traza un contorno de acento de 2 px con 3 px de separación. La pulsación reduce brevemente la escala.

### Inputs / Fields

El buscador de la aplicación une lupa dorada y campo en una sola superficie. El foco rodea el conjunto. En móvil el texto de entrada sube a 16 px. En la portada, una flecha circular envía la consulta al catálogo.

### Chips

Los accesos rápidos muestran «Todas» y las seis tintas. La selección combina borde, fondo y estado accesible. Los filtros aplicados se pueden retirar individualmente o limpiar en conjunto. La hoja de filtros admite ordenación y elección explícita de edición cuando la vista lo permite.

### Cards / Containers

Cada carta muestra imagen, edición, número, nombre, versión y datos disponibles. La colección añade controles de cantidad. El visor permite seleccionar una impresión y consultar su acabado. Las portadas de álbum reutilizan la imagen de la edición con un encuadre propio, nombre y recuento.

### Navigation

Catálogo, Álbumes, Mi colección y Mis mazos aparecen en la barra superior de escritorio. Hasta 720 px pasan al pie con la gema de búsqueda en el centro. El destino activo combina fondo, línea, texto destacado y `aria-current`. Tema y cuenta permanecen arriba.

### Búsqueda rápida y filtros

La gema o Ctrl/Cmd + K abren un cuadro de hasta 590 px. Las flechas recorren coincidencias, Intro abre la ficha y Escape permite salir. Los filtros se abren en un panel derecho de hasta 480 px o en una hoja inferior de hasta 88 dvh. El foco se mantiene dentro del diálogo y vuelve al control de origen al cerrarlo.

## Do's and Don'ts

### Do:
- Do reutilizar la pluma, el cielo, el libro, la gema y los símbolos oficiales de las tintas según su función.
- Do mantener la edición y el número junto al nombre de la carta y distinguir las copias normales de las foil.
- Do comprobar el foco, el contraste y los controles táctiles en Nocturna y Claro.

### Don't:
- Don't sustituir la preferencia guardada al volver a la web o cambiar de ruta.
- Don't aplicar el recorte panorámico de una portada de álbum a una carta del catálogo.
- Don't depender solo del color, del movimiento o del paso del puntero para indicar una selección.
