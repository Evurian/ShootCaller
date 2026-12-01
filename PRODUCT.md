# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Visitantes de un stand de evento de Cloud9 que juegan de pie, en pantalla táctil, durante 2-3 minutos y sin tutorial previo. Su tarea: tomar decisiones macro rápidas como "shotcaller" de un equipo de cinco jugadores.

## Product Purpose
Shotcaller es un minijuego de stand (Cloud9 x JetBrains "Sky's The Limit" Hackathon 2026, categoría 3: Event Mini Game). El jugador dirige una partida MOBA abstracta y continua. Cada ~2-3 minutos simulados la partida se pausa y debe elegir entre dos opciones. Tras 10 decisiones la partida se gana o se pierde. El éxito es una sesión corta, comprensible y rejugable en el stand.

## Positioning
Una sola partida continua, no un quiz: cada decisión de dos opciones arrastra estado persistente (oro, torres, objetivos, visión, ritmo, moral). Un validador automático y la simulación de balance rechazan dilemas con una opción casi siempre mejor.

## Operating Context
Stand de evento con pantalla táctil: modo atracción con tabla de clasificación, temporizador de 8 segundos por decisión, reinicio automático por inactividad y reto diario con semilla determinista.

## Capabilities and Constraints
- Motor de partida, probabilidad de victoria, modelo de riesgo y puntuación con RNG determinista (`src/engine/`).
- Decisiones definidas en `src/data/templates.ts`; simulador de balance y validador (`npm run sim`, `npm run validate`).
- Web con Vite + TypeScript; requiere Node.js 20+.

## Brand Commitments
Proyecto fan no oficial, sin afiliación ni respaldo de Riot Games ni de Cloud9. Arte, nombres y presentación originales; mapa y objetivos genéricos.

## Evidence on Hand
Documentación de diseño en `docs/DESIGN.md`, `AI_SHOWCASE.md` y suites de pruebas en `tests/`. No hay testimonios ni métricas de uso reales; no inventarlos.

## Product Principles
1. Cada decisión es un dilema real: dos opciones, ambas con pros y contras.
2. Las decisiones se acumulan: la partida es una sola historia continua.
3. Legible de un vistazo y utilizable sin instrucciones, de pie y con táctil.
4. Equilibrio demostrado por simulación, no por intuición.
5. Resultados reproducibles gracias a la semilla determinista.

## Accessibility & Inclusion
Objetivos táctiles grandes y temporizador de 8 s por decisión; reinicio automático por inactividad. No se estableció un estándar formal adicional.
