# Cerro a Fondo

![Taxi junto al mar al atardecer, con la universidad en el cerro](docs/foto.jpg)

Juego de manejo en el navegador, en una ciudad portuaria original inspirada en Valparaíso: seis circuitos contrarreloj, un modo de micrero en la 604, manejo libre y siete vehículos. Hecho con three.js, sin compilar nada.

| Micrero de la 604 | Primera persona | Circuitos de noche |
|---|---|---|
| ![Micro roja y crema en un paradero con pasajeros](docs/micrero.jpg) | ![Interior de la micro, con volante, relojes y caja de boletos](docs/interior.jpg) | ![Sedán tuneado de noche, con las ventanas de los cerros encendidas](docs/noche.jpg) |

## Jugar

**[Jugar en línea](https://gersonhmg.github.io/cerro-a-fondo/)**

Para correrlo en tu PC necesitas Node e internet (three.js se carga desde un CDN).

```
node .claude/serve.cjs
```

Abre http://localhost:5178, elige **Manejar libre**, **Micrero de la 604** o **Circuitos** y maneja con **WASD**. **V** cambia a primera persona y **Esc** abre el menú, donde están los demás controles.

## Archivos

- `mapa.js` y `mapa.json`: terreno, calles e hitos
- `vehiculo.js` y `carrocerias.js`: autos y física
- `interior.js`: vista en primera persona, con tablero y volante
- `circuitos.js` y `circuitos.json`: carreras, medallas y récords
- `micrero.js`: pasajeros, pasajes, moral y sal de la 604
- `musica.js`: música original sintetizada
- `menu.js`: menú
- `sonido.js`: sonido sintetizado
- `juego.js`: controles, sandbox y pantalla
- `.claude/geo/`: generador y mediciones del mapa y los circuitos

## Créditos

Calles y edificios: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL. Relieve: SRTM.
