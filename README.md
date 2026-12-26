# Cerro a Fondo

![Taxi en la plaza, con el ascensor y los cerros de colores al fondo](docs/foto.jpg)

Juego de manejo en el navegador, en una ciudad portuaria original inspirada en Valparaíso: seis circuitos contrarreloj, un modo de micrero en la 604, manejo libre y siete vehículos. Hecho con three.js, sin compilar nada.

## Jugar

Necesitas Node e internet (three.js se carga desde un CDN).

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
