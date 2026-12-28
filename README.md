# Canal Obrero · Noticias del trabajo

App para el celular que junta las noticias laborales de los medios chilenos en un solo lugar.

- **Cómo se actualiza:** GitHub Actions corre `scripts/actualizar.mjs` cada 30 minutos. Lee los feeds de Google Noticias (por tema y por medio) y el feed de CIPER, junta las noticias repetidas, les pone un puntaje para post y publica `docs/noticias.json`.
- **La app:** `docs/` (página + funciona sin conexión). Se publica con GitHub Pages.
- **Agregar o quitar medios o temas:** editar `scripts/fuentes.mjs`.
- **Actualizar a mano:** pestaña *Actions* → *Actualizar noticias* → *Run workflow*.

Puntaje (0–10), aproximado al filtro del plan editorial: toca el bolsillo o la pega (+2), leyes (+1), gobierno de Kast (+1), cita o frase (+1), cifra en el titular (+1), qué tan reciente es (hasta +2), cuántos medios la cubren (hasta +2).
