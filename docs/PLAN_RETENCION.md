# Shotcaller: plan de retención

Estado: **en curso.** Hecho: idiomas, rangos recalibrados, recuento final y botón "Otra vez". Fecha: 16-12-2026. Entrega del hackathon: 12-01-2027.

## 1. Objetivo

Que quien empiece una partida la termine y quiera repetirla. Para un juego de stand, el abandono a mitad de partida y la falta de revancha son los dos fallos que más pesan.

Lo que no sabemos: no encontré datos independientes sobre el "efecto TikTok" en juegos como este. Las fuentes sobre los primeros 60 segundos son sobre todo blogs de empresas, de juegos móviles. Se toman como hipótesis y se validan probando con personas (sección 6).

## 2. Diagnóstico del juego actual

| # | Hallazgo | Dónde | Riesgo |
|---|---|---|---|
| D1 | Cada decisión muestra de media **54 palabras** (47–61) entre título, situación, opciones y un pro y un contra de cada una, sin contar marcador, mapa ni etiquetas. El reloj da 8 s. A unas 240 palabras por minuto, leer eso lleva unos 13 s | `src/data/templates.ts`, `showDecision` | Muy alto |
| D2 | La primera partida empieza directamente con el reloj de 8 s, sin decisión de práctica | `startMatch` | Alto |
| D3 | La pantalla de resultado apila veredicto, relato, cambios, probabilidad, otra opción, porcentaje de jugadores, puntos y lección, y exige pulsar para seguir. Son 10 pantallas así por partida | `showOutcome` | Muy alto |
| D4 | La pantalla final **no tiene botón de revancha**: pide iniciales y "Guardar" vuelve al inicio | `showSummary` | Muy alto |
| D5 | Hay una pantalla intermedia ("Empuje final") antes del resultado | `showFinale` | Medio |
| D6 | No hay puntuación total ni racha visibles durante la partida | `showDecision` | Alto |
| D7 | No se dice cuánto faltó para el siguiente título o el récord | `showSummary` | Alto |
| D8 | El diseño dice que se reinicia tras 25 s sin actividad; el código usa 30 s | `IDLE_RESET_MS` | Bajo |

Lo que ya funciona y se mantiene: dos opciones, reto diario, rankings locales, títulos, porcentaje de jugadores por opción y efectos en el mapa.

## 3. Comparaciones

| Referencia | Qué hace para retener | Aplicación aquí |
|---|---|---|
| Super Meat Boy ([Game Developer](https://www.gamedeveloper.com/design/gameplay-setbacks-as-a-tool-for-creating-impactful-moments)) | Reintento inmediato, sin pantallas intermedias | Revancha con un toque (D4) |
| Juegos de navegador con reinicio instantáneo ([Dotgg](https://dotgg.gg/the-one-more-try-effect-why-instant-restarts-make-browser-games-so-replayable/)) | El reinicio se siente como la siguiente jugada, no como un menú | Revancha sin pasar por el inicio |
| Balatro ([análisis](https://blakecrosley.com/es/guides/design/balatro)) | Los puntos suben por pasos, con multiplicadores visibles | Contador y racha animados (D6) |
| Reigns ([reseña](https://www.destructoid.com/reigns-is-like-tinder-but-with-tons-of-dead-kings/)) | Decidir con un gesto y pasar a la siguiente carta | Menos texto, transición corta (D1, D3) |
| Hand Daily ([itch.io](https://handdaily.itch.io/hand-daily)) | Baraja diaria, racha y resultado compartible | Tira de 10 cuadros |
| Dice Gambit ([itch.io](https://pxlforge.itch.io/dice-gambit)) | Arriesgar o asegurar, con top 10 | Decisión de alto riesgo que vale doble |
| Guía de onboarding móvil ([Playio](https://blog.playio.co/mobile-game-onboarding-retention)) | Jugar antes que explicar | Primera decisión guiada (D2) |

## 4. Mejoras por fases

### Fase 1: no perder al jugador a mitad de partida

1. **Carta legible de un vistazo (D1).** Situación de 15 palabras como máximo, en una frase. En cada opción: etiqueta, riesgo y un pro y un contra de 3–4 palabras. Objetivo: 30 palabras o menos por decisión.
2. **Resultado exprés (D3).** Veredicto grande, puntos, cambio de probabilidad y efecto en el mapa. Avance automático a los 2,5 s, con toque para saltar. Las lecciones pasan al resumen final.
3. **Primera decisión sin presión (D2).** En la primera partida tras el modo de espera, el reloj arranca con el primer toque o tras unos segundos de gracia.
4. **Sin pantalla intermedia (D5).** La pelea final se anima dentro del resumen.

Hecho cuando: una persona nueva responde la primera decisión sin agotar el tiempo y una partida completa dura menos de 2 minutos.

### Fase 2: que quiera repetir

5. **Revancha con un toque (D4).** "Otra vez" como botón principal. Las iniciales solo se piden si la puntuación entra en el ranking.
6. **"Te faltaron X puntos" (D7).** Distancia al siguiente título, al récord del día y al puesto superior.
7. **Puntuación y racha en vivo (D6).** Total arriba y `x1.1 → x1.3` que crece y se rompe de forma visible. La regla actual sube cada 3 aciertos; probar a subir desde el segundo para que se note antes.

### Fase 3: tensión y difusión

8. **Momento clave.** Una o dos decisiones por partida que valen doble, anunciadas antes.
9. **Ritmo creciente.** El reloj baja de 9 s al principio a 6 s al final, solo después de cumplir la fase 1.
10. **Resultado compartible.** Tira de 10 cuadros, puntuación y un código QR para el móvil (útil en el stand).
11. **Más variedad.** Pasar de 12 plantillas a las 30–40 previstas en `DESIGN.md`, para que la revancha no repita dilemas.

## 4b. Recompensa y logro principal (va con la fase 2)

La partida tiene que terminar con la sensación de haber ganado algo, también cuando se pierde.

### Rangos (recalibrados): antes los dos más altos no se alcanzaban

Simulación del 16-12-2026, 5.000 partidas por tipo de jugador:

| Jugador simulado | Mediana | 10 % mejor desde | Máximo |
|---|---|---|---|
| Elige al azar | 666 | 850 | 966 |
| Acierta a propósito el 75 % (el resto al azar) | 839 | 947 | 1014 |
| Perfecto y con bonus de velocidad máximo | 1050 | 1100 | 1156 |

"Caller de finales" (1400) y "Caller legendario" (1700) no salieron en ninguna partida. Un logro principal imposible no motiva.

Umbrales aplicados: 0 / 550 / 750 / 900 / 1000 / **1080 (legendario)**. Al legendario solo llega un juego casi perfecto. Hay que recalibrar si cambia la puntuación (por ejemplo, con la decisión que vale doble).

### Recuento final, inspirado en Balatro (implementado)

1. Las 10 decisiones se encienden una a una y suman sus puntos al contador.
2. Caen los multiplicadores de racha y velocidad, y después el bonus de victoria (+300).
3. El total sube girando y llena la barra de rangos; cada rango cruzado se celebra.
4. Sello con el título, "récord nuevo" si lo es, y los puntos que faltaron para el siguiente.
5. Botón "Otra vez".

Dura unos 4 s, se salta con un toque y respeta el movimiento reducido. Sonido opcional con silencio y audio propio. Para desglosar los multiplicadores, `DecisionRecord` tiene que guardarlos (hoy solo guarda el total).

### Logro principal e insignias (pendiente)

El logro principal es **Caller legendario**, visible desde la pantalla de inicio, con cuántos lo han conseguido hoy en este dispositivo.

| Insignia | Condición |
|---|---|
| Racha de oro | 5 mejores decisiones seguidas |
| Remontada | Ganar tras bajar del 35 % de probabilidad |
| Reflejos | 10 decisiones sin agotar el tiempo y en la primera mitad del reloj |
| Ojo de halcón | Terminar con visión 80 o más |
| Estratega | 80 % o más de mejores decisiones |

Se muestran en el resumen y las que faltan salen en gris. En el stand duran hasta que el juego se reinicia por inactividad, para que cada visitante empiece de cero. Antes de fijar las condiciones hay que simular cuántas veces se consigue cada una.

## 5. Qué evitar

- Recompensas aleatorias sin relación con la habilidad, urgencia falsa o "casi ganaste" inventado. La distancia mostrada debe ser real.
- Animaciones que no se puedan saltar o que ignoren la opción de movimiento reducido.
- Cambiar la puntuación sin volver a pasar `npm test` y `npm run sim`, ni textos sin `npm run validate`.

## 6. Cómo medir

Registro local en el navegador, sin servicios externos ni datos personales:

| Métrica | Meta inicial |
|---|---|
| Partidas empezadas que se terminan | 80 % o más |
| Decisiones agotadas por tiempo | menos del 10 % |
| Revanchas tras terminar | 30 % o más |
| Duración de la partida | menos de 2 min |

Las metas son propuestas nuestras, no estándares del sector. Primera prueba: 5 personas que no conozcan el juego, antes y después de la fase 1.

## 7. Idiomas

El juego ya está en español, inglés, portugués y francés (`src/i18n/`). Al acortar los textos en la fase 1 hay que hacerlo en los cuatro. El video y la entrega deben ir en inglés (`docs/HACKATHON_RULES.md`, sección 6).
