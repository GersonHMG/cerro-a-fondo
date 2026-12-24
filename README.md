# Cerro a Fondo

![Auto en la plaza, con el ascensor y el cerro al fondo](docs/foto.jpg)

Sandbox de manejo libre en el navegador, en una ciudad portuaria original inspirada en Valparaíso. Hecho con three.js, sin compilar nada.

## Jugar

Necesitas Node e internet (three.js se carga desde un CDN).

```
node .claude/serve.cjs
```

Abre http://localhost:5178, pulsa **T** para traer el auto y maneja con **WASD**. **C** abre el panel para crear rampas y objetos.

## Archivos

- `mapa.js` y `mapa.json`: terreno, calles e hitos
- `vehiculo.js`: autos y física
- `sonido.js`: sonido sintetizado
- `juego.js`: controles, sandbox y pantalla
- `.claude/geo/`: generador y mediciones del mapa

## Créditos

Calles y edificios: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL. Relieve: SRTM.
