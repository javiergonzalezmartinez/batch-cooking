# Batch cooking

Juego de gestionar la comida de una semana para tres: dos adultos y un peque de 16 meses. Un domingo de fogones, siete días de comer y una nevera que no perdona. Al final, el informe dice cuántas horas de cocina te has ahorrado y cuánto te han costado.

**Jugar:** https://javiergonzalezmartinez.github.io/batch-cooking/

También funciona sin servidor: descarga el repositorio y abre `index.html`.

## Cómo va

**1. La compra.** Eliges hasta ocho platos de 34. La cesta se compra por paquetes: si dos platos llevan cebolla, compras una malla y no dos. La tira de días de abajo enseña qué comidas quedan cubiertas (hacen falta 28 raciones) y la agenda avisa de dos compromisos que ya se conocen. 30 € se van en la compra de fondo y hay un plato de oferta.

**2. El domingo.** 240 minutos, dos cacharros y un solo horno. Cada tanda cuesta 5 minutos de montaje más lo que tarde el plato más lento. La tarde se va dibujando en dos carriles, así que se ve cuánto rato ha estado parado un cacharro. Lo que no dé tiempo a cocinar se pierde.

**3. El congelador.** En la nevera nada aguanta más de cuatro días. Lo que se congela se para; al sacarlo dura ese día y el siguiente, y no se vuelve a congelar. Algunos platos no se dejan.

**4. La semana.** Cada día hay un aviso con tres salidas y su coste a la vista. Después decides qué táper va a la comida y cuál a la cena: repetir plato agobia y los platos muy ricos alivian. El peque come si hoy hay en la mesa un plato suyo; si no, potito. Con el agobio en 80 o más no se puede cocinar entre semana.

**5. El informe.** Puntos sobre 1.000 (comer de casa, calma, bolsillo y no tirar nada), las cuentas en un tique, pistas concretas para la próxima y un resumen para compartir.

## Tipos de semana

Normal, Fin de mes (82 €), Cumpleaños a las siete (150 minutos), Nevera de piso (5 táperes), Semana sin carne y Huelga de potitos. El **reto de la semana** fija tipo, oferta, agenda y sorteos: es el mismo para todo el mundo hasta que cambia la semana.

## Capturas

![Portada](capturas/portada.png)
![La compra](capturas/compra.png)
![El domingo de fogones](capturas/cocina.png)
![La nevera y el congelador](capturas/nevera.png)
![Un día de la semana](capturas/dia.png)
![El informe](capturas/informe.png)

## Controles

Todo se toca. En el ordenador, `1`, `2` y `3` eligen la opción del día y `Esc` cierra las hojas. No hay nada que instalar ni cuenta que crear.

## Qué hay dentro

- **34 platos** con raciones, minutos, caducidad, si se congelan y si valen para el peque.
- **31 ingredientes** en cinco secciones del súper, con precio y formato inventados.
- **32 avisos** de semana con tres salidas cada uno.
- **16 medallas**, un recetario que se va llenando y un récord por tipo de semana, guardados en el navegador.

## Cómo está hecho

JavaScript sin bibliotecas, sin compilar y sin imágenes: todo lo que se ve es SVG y CSS. Lo único externo son tres tipos de letra de Google Fonts.

| Archivo | Qué hace |
|---|---|
| `js/datos.js` | Platos, ingredientes, avisos, tipos de semana y medallas. Lo primero que tocar para añadir contenido |
| `js/motor.js` | Las reglas. No toca la pantalla y se ejecuta en Node |
| `js/dibujo.js` | Los dibujos: comida, táperes, personajes, cocina y portada |
| `js/juego.js` | Pantallas, controles, sonido y guardado en `localStorage` |

Al cambiar un archivo de `js/` o `css/`, sube el `?v=` de `index.html` para que el navegador no sirva la copia vieja.

## Pruebas

```sh
node --test tests/motor.test.js
```

Comprueban, entre otras cosas, que el contenido está completo, que las raciones cuadran, que lo congelado no caduca, que lo que enseña la pantalla antes de pasar el día es lo que pasa, que la agenda se cumple, que cada tipo de semana puede llegar a 700 puntos, que todas las medallas se pueden ganar y que 300 semanas al azar no rompen ningún número.

## Lo que no hace

- No lleva la compra a ninguna tienda ni mira precios de verdad.
- No cuenta calorías ni si el peque come lo suficiente.
- No guarda nada en ningún servidor: la partida vive en el navegador.

## Créditos

Humor doméstico. Ningún súper, marca ni persona real aparece en el juego: los platos son de casa y los precios son inventados, del orden de lo normal para que las decisiones duelan un poco.
