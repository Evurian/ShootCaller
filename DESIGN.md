---
name: Shotcaller
description: Marcador de estadio nocturno para un minijuego de stand que se juega de pie, en pantalla táctil.
colors:
  night-pitch: "#0e1522"
  scoreboard-panel: "#17223a"
  panel-edge: "#2a3858"
  broadcast-white: "#e9eefb"
  muted-slate: "#8d9bbd"
  ally-cyan: "#4ab3e8"
  call-gold: "#f0c35c"
  win-green: "#3fbf7f"
  loss-red: "#e0584f"
  caution-amber: "#e8a93a"
typography:
  display:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 8vw, 5rem)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0.12em"
  headline:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif"
    fontSize: "1.7rem"
    fontWeight: 700
    lineHeight: 1.1
  body:
    fontFamily: "Barlow, system-ui, 'Segoe UI', sans-serif"
    fontSize: "1.25rem"
    fontWeight: 500
    lineHeight: 1.5
  label:
    fontFamily: "Barlow, system-ui, 'Segoe UI', sans-serif"
    fontSize: "0.85rem"
    fontWeight: 500
rounded:
  sm: "8px"
  md: "12px"
  lg: "14px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.call-gold}"
    textColor: "#1a1405"
    typography: "{typography.headline}"
    rounded: "{rounded.md}"
    padding: "14px 36px"
    height: "56px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.broadcast-white}"
    typography: "{typography.headline}"
    rounded: "{rounded.md}"
    padding: "14px 36px"
    height: "56px"
  option-card:
    backgroundColor: "{colors.scoreboard-panel}"
    textColor: "{colors.broadcast-white}"
    rounded: "{rounded.lg}"
    padding: "14px"
    height: "170px"
  stat-chip:
    backgroundColor: "{colors.scoreboard-panel}"
    textColor: "{colors.broadcast-white}"
    rounded: "10px"
    padding: "8px 12px"
---

# Design System: Shotcaller

## Overview

**Creative North Star: "El marcador del estadio"**

Shotcaller se ve como una retransmisión deportiva nocturna. Un fondo azul marino profundo sostiene paneles de marcador, números grandes en tipografía condensada y una sola luz dorada que señala dónde actuar. La pantalla se lee de pie, a dos metros y sin instrucciones. Cada pantalla tiene una jerarquía clara: situación, dos opciones y un temporizador.

El sistema es denso en información, pero escaso en ornamento. Las estadísticas, la barra de probabilidad de victoria y los riesgos se muestran como lecturas de marcador, nunca como decoración. La energía viene de la tipografía condensada en mayúsculas espaciadas y del movimiento del mapa, no de texturas ni degradados de fondo.

**Key Characteristics:**
- Modo oscuro único sobre azul marino (`color-scheme: dark`).
- Tipografía condensada para números y títulos, y sans humanista para el texto.
- Un solo acento de acción (dorado) y un acento de equipo (celeste).
- Verde, rojo y ámbar se reservan para resultado y riesgo, y siempre van con texto.
- Componentes grandes, redondeados y con respuesta física al toque.

## Colors

Paleta de retransmisión nocturna: fondos azul marino, un celeste aliado, un dorado de acción y tres colores semánticos.

### Primary
- **Dorado de llamada** (`#f0c35c`): acción y foco. Botón principal, anillo de foco, relleno del temporizador y resaltado de la estadística clave. Marca dónde actuar.
- **Celeste aliado** (`#4ab3e8`): identidad del equipo del jugador. Letras A/B de las opciones, pips de aliados, barras de estadística y rangos.

### Neutral
- **Noche de cancha** (`#0e1522`): fondo de página.
- **Panel de marcador** (`#17223a`): superficie de tarjetas, chips, situación y pistas.
- **Borde de panel** (`#2a3858`): contorno de tarjetas y pistas de barras.
- **Blanco de emisión** (`#e9eefb`): texto principal.
- **Pizarra apagada** (`#8d9bbd`): texto secundario, etiquetas y pie de página.

### Semantic
- **Verde de victoria** (`#3fbf7f`): ventajas, éxito, objetivos propios.
- **Rojo de derrota** (`#e0584f`): desventajas, fallo, enemigo.
- **Ámbar de cautela** (`#e8a93a`): riesgo equilibrado y tiempo agotado.

### Named Rules
**The One Gold Rule.** El dorado señala acción o foco, nunca decoración. Si dos elementos compiten por el dorado en una misma pantalla, uno sobra.
**The Never Color Alone Rule.** Verde, rojo y ámbar siempre acompañan a una etiqueta de texto (`seguro`, `arriesgado`, `+`, `−`). El significado no depende del color.

## Typography

**Display Font:** Barlow Condensed (con Arial Narrow, system-ui)
**Body Font:** Barlow (con system-ui, Segoe UI)

**Character:** Una condensada seca para cifras y títulos, como el rótulo de un marcador, junto a una sans cálida y legible para la lectura corrida.

### Hierarchy
- **Display** (700, `clamp(2.5rem, 8vw, 5rem)`, 1.1): título del juego y veredictos, con espaciado de 0.12em.
- **Headline** (700, 1.7rem, 1.1): nombre de opción y texto de botones grandes.
- **Title** (700, 2rem–4rem): reloj y puntuación total.
- **Body** (500, 1.25rem, 1.5): descripción de la situación.
- **Label** (500, 0.8–0.95rem): chips, riesgos, pros y contras, en pizarra apagada cuando son secundarios.

### Named Rules
**The Scoreboard Numerals Rule.** Toda cifra que el jugador deba leer de un vistazo (reloj, puntos, deltas) usa la condensada en negrita.

## Layout

Una columna central de máximo 1100px con 24px de relleno y 16px entre bloques. La pantalla de juego va en orden: cabecera con reloj, barra de victoria y cifras; chips de estadísticas en rejilla automática (mínimo 110px); situación; temporizador; dos tarjetas lado a lado. Por debajo de 720px las tarjetas se apilan en una columna. El mapa SVG se centra con ancho máximo de 380px. Los objetivos táctiles miden al menos 44px, y los botones principales 56px.

## Elevation & Depth

Sistema plano con capas tonales: la profundidad se expresa por contraste entre `Noche de cancha` y `Panel de marcador`, más un borde fino. No hay sombras de caja. La única elevación es de respuesta: la tarjeta sube 4px al pasar el cursor o recibir foco y se comprime al pulsar.

### Named Rules
**The Flat-Until-Touched Rule.** Las superficies están planas en reposo. El volumen aparece solo como respuesta al toque o al foco.

## Shapes

Esquinas generosas y consistentes: tarjetas y paneles de 14px, botones de 12px, chips de 10px, teclas de 8px, y píldoras completas para la barra de victoria, el medidor final y las etiquetas de riesgo. Las barras de estadística son delgadas (8px). El mapa tiene esquinas de 16px.

## Components

### Buttons
- **Shape:** esquinas de 12px, altura mínima de 56px.
- **Primary:** fondo dorado `#f0c35c` con texto oscuro `#1a1405`, tipografía condensada de 1.7rem.
- **Secondary:** transparente con borde de panel y texto claro.
- **Focus:** anillo dorado de 3px con desplazamiento de 2px, visible en teclado.

### Option Cards
Tarjetas de decisión de 170px de alto mínimo, sobre panel con borde fino y radio de 14px. Llevan una letra A/B en círculo celeste, título condensado, etiqueta de riesgo en píldora, barras de impacto y listas de pros (`+` verde) y contras (`−` rojo).
- **Hover / Focus:** sube 4px y el borde pasa a dorado.
- **Active:** se comprime al 97%.
- **Locked:** tras elegir, las tarjetas se atenúan al 55% y dejan de responder.

### Chips
Cápsula de panel con etiqueta apagada a la izquierda y cifra condensada a la derecha. La estadística relevante para la decisión se resalta con borde y etiqueta dorados.

### Win Probability Bar
Pista de 34px en píldora con relleno en degradado de rojo a ámbar a verde. El porcentaje se centra sobre la barra con sombra de texto para garantizar contraste.

### Timer
Barra de 10px cuyo relleno dorado se vacía durante los 8 segundos de la decisión.

### Delta Tiles
Teselas de cambio de estadística (verde si suben, rojo si bajan) que se voltean en escalera con 130ms de retraso entre una y otra.

### Map and Effects (signature)
Mapa SVG abstracto con torres aliadas (celeste) y enemigas (rojo), objetivos neutros, propios o perdidos. Cada decisión dispara un efecto breve de 1.5s: choque, anillo de defensa, monedas, oleada, ondas de visión o rotación. Los fallos usan rojo y sacuden el mapa. Con `prefers-reduced-motion` todas las animaciones se detienen y los estados finales quedan visibles.

## Do's and Don'ts

### Do:
- **Do** reservar el dorado `#f0c35c` para acción, foco y temporizador.
- **Do** usar la condensada en negrita para toda cifra de marcador.
- **Do** acompañar verde, rojo y ámbar con una etiqueta de texto.
- **Do** mantener objetivos táctiles de al menos 44px, y 56px en botones principales.
- **Do** respetar `prefers-reduced-motion` con un estado final estático legible.
- **Do** usar nombres, arte y símbolos originales, sin elementos de Riot ni de Cloud9.

### Don't:
- **Don't** usar sombras de caja ni degradados decorativos; la profundidad es tonal.
- **Don't** introducir un segundo acento de acción junto al dorado.
- **Don't** transmitir riesgo o resultado solo por color.
- **Don't** añadir texto largo en pantalla de decisión: debe leerse de pie y a dos metros.
- **Don't** usar animaciones que bloqueen la decisión o superen el efecto de ~1.5s.
