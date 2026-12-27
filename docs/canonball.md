# Análisis técnico de "Cañonball" (laps.racing)

URL: https://laps.racing/games/canonball

Analizado desde fuera el 27-12-2026 (HTML, cabeceras, bundle JS y JSON públicos).

## Preguntas

1. Con qué stack técnico está hecha la página.
2. De dónde salen los modelos 3D de los coches.

## 1. Stack

Resumen: juego 3D con Three.js y JavaScript sin framework de interfaz.

### Confirmado

- Three.js r187 sobre WebGL, con shaders propios e instancing.
- Interfaz en HTML/CSS/SVG sobre un `<canvas>`. Sin rastro de React, Vue ni Svelte.
- Bundle único de ~1,3 MB sin comprimir.
- Sonido: Web Audio con AudioWorklet propio (`altavoz.worklet`), sin Howler.
- Recursos en formato propio `.bin` + `.json` (no glTF), rutas divididas en trozos (`trozo_01.bin`...), texturas WebP, retratos AVIF.
- Usa localStorage.
- Proxy Caddy, HTTP/3, Brotli.
- El código llama a `/api/games/canonball/{times,competitions,liveries,drafts}`. GET a `/times` dio 404; no se vio ninguna respuesta de la API.
- La portada de laps.racing es HTML + `site.css` + `site.js`, sin framework.
- Mapas: IGN / PNOA / IGR-RT, CC BY 4.0 (scne.es).

### Deducido, sin confirmar

- Build con Vite (nombres `assets/index-[hash].js` y modulepreload).
- Backend ASP.NET Core (por el formato de los ETag).
- Física propia (no aparecen Rapier, cannon-es ni Ammo).
- Balanceo con sesión fija (cookie `lb`).
- La CSP permite Mapbox y el CDN de Tailwind, pero el juego no los carga.

### No se sabe

Base de datos ni hosting.

## 2. Modelos de los coches

Conclusión probable, no confirmada: modelos propios hechos en Blender a partir de fotos de coches concretos, no descargados de una tienda.

Ficheros por coche, en `/games/canonball/coches/<id>/`: `coche.json`, `modelo.json`, `modelo.bin`, `cuadro.svg`, `retrato.avif`.

Ids: `scorpio`, `restomod`, `coche` (500 E), `gt3`, `c997`, `m5`, `e38`, `b5`, `s8`, `clio`, `xr3`, `furgo`.

### Referencias según el campo "notas" de cada coche.json

| Coche | Referencia |
| --- | --- |
| Mercedes 500 E | Blanco de 1993, subasta de Sotheby's |
| Restomod 500 E | Inventado, a partir de cuatro imágenes |
| Porsche 911 GT3 | "El de las fotos" |
| Porsche 911 Carrera S (997) | De 2005, fotos de Barcelona |
| BMW M5 E39 | De 2002, de subasta; era violeta, aquí azul Le Mans |
| BMW 750i E38 | El de "Vettiger" |
| Alpina B5 GT | Anuncio de AutoScout24 |
| Audi S8 ABT | Anuncio de AutoScout24 |
| Clio Williams | De 1994, subasta británica |
| Escort XR3 | De 1981, fotos de uno británico |
| GMC Vandura (Equipo A) | Réplica subastada por Bonhams |
| Ford Scorpio | No lo dice |

### Indicios de que son propios

- Todos comparten nombres de piezas y materiales, mezclando español e inglés (`llanta`, `pilotohumo`, `faronegro`, `lampred`).
- El código cita scripts de Blender (`blender/calzada_n6.py`, `calzada_bu.py`, `calzada_lu.py`), pero son del asfalto, no de los coches.
- Solo se encontraron créditos de los mapas, ninguno de modelos 3D.

Detalle: entre ~470.000 y ~1,5 millones de triángulos por coche, más versiones simplificadas (niveles de detalle).

### No se sabe

Si se modelaron a mano, con scripts o con IA, ni si alguno partió de una base comprada.
