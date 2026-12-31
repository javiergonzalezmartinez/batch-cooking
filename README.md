# Batch cooking

Juego de gestionar la comida de una semana para tres: dos adultos y un peque de 16 meses. Un domingo de fogones, siete días de comer y una nevera que no perdona. Al final, el informe dice cuántas horas de cocina te has ahorrado y cuánto te han costado.

**Jugar:** https://javiergonzalezmartinez.github.io/batch-cooking/

También funciona sin servidor: descarga el repositorio y abre `index.html`.

## Cómo va

**1. La compra.** Eliges entre 18 platos. Cada uno lleva ingredientes, minutos y días de nevera. La cesta se monta sola y se compra por paquetes: si dos platos llevan cebolla, compras una malla y no dos, así que juntar platos que comparten base abarata la compra. La compra de fondo (leche, pan, fruta, aceite, limpieza) son 30 € fijos, y hay una oferta de la semana que es la misma para todo el mundo porque sale de la semana del año.

**2. El domingo.** Tienes 240 minutos y dos cacharros. Horno y fuego a la vez, o dos fuegos; dos platos de horno no caben. Cada tanda cuesta 5 minutos de montaje más lo que tarde el plato más lento, así que emparejar un guiso largo con uno corto es la diferencia entre llegar o no. Lo que no te dé tiempo a cocinar se pierde con los ingredientes ya comprados. En la nevera caben 8 táperes: ni uno más.

**3. La semana.** Cada día hay un aviso (el peque se despierta a las 5:40, comida de equipo, la abuela con croquetas, la nevera abierta, el pescadero con oferta) y tres salidas. Cada tarjeta enseña lo que cuesta de verdad: euros, minutos, agobio, raciones, potitos. Comes de táper mientras haya; el orden importa, porque lo que caduca antes se tira si no te lo comes. El peque come de lo que cocines si el plato es suyo (sin sal, textura); si no, potito.

**4. El informe.** Comidas caseras de 14, horas en la cocina, horas ahorradas frente a cocinar todos los días desde cero, y lo que duele: cuánto te ha costado cada hora ahorrada en comida de fuera y potitos, y cuántas raciones has tirado.

## Capturas

![Portada](capturas/portada.png)
![La compra](capturas/compra.png)
![El domingo de fogones](capturas/cocina.png)
![Un día de la semana](capturas/dia.png)
![El resultado del día](capturas/resultado.png)
![El informe](capturas/informe.png)

## Controles

Todo se toca. En el ordenador, `1`, `2` y `3` eligen la opción del día. No hay nada que instalar ni cuenta que crear.

## Qué hay dentro

- **18 platos** con raciones, minutos, caducidad y si valen para el peque.
- **22 ingredientes** en cinco secciones del súper, con precio y formato inventados.
- **18 avisos** de semana, cada uno con tres salidas y condiciones para que salgan cuando tienen sentido.
- **8 medallas** y un récord que se queda en el navegador.
- **La semana del día**: la oferta y los avisos salen de la semana del año, iguales para todos.

## Cómo está hecho

JavaScript sin bibliotecas, sin compilar y sin imágenes: la nevera de la portada es un SVG escrito a mano y el resto es CSS. Lo único externo son dos tipos de letra de Google Fonts.

| Archivo | Qué hace |
|---|---|
| `js/datos.js` | Platos, ingredientes, avisos, medallas y textos. Lo primero que tocar para añadir contenido |
| `js/motor.js` | Las reglas: cesta, tandas, caducidades, semana, puntuación. No toca la pantalla y se ejecuta en Node |
| `js/juego.js` | Pantallas, controles y guardado en `localStorage` |

## Pruebas

```sh
node --test tests/motor.test.js
```

Comprueban que el contenido está completo, que la cesta compra paquetes enteros y comparte ingredientes, que una tanda cuesta lo que el plato más lento, que la nevera nunca pasa de 8 táperes, que las raciones cuadran (cocinadas = comidas + tiradas + las que quedan), que un táper caducado se tira y no se come, que el peque come potito salvo que haya plato suyo, que la misma semilla da la misma semana y que 300 semanas al azar no rompen ningún número.

## Lo que no hace

- No lleva la compra a ninguna tienda ni mira precios de verdad.
- No cuenta calorías ni si el peque come lo suficiente.
- No guarda nada en ningún servidor: la partida vive en el navegador.

## Créditos

Humor doméstico. Ningún súper, marca ni persona real aparece en el juego: los platos son de casa y los precios son inventados, del orden de lo normal para que las decisiones duelan un poco.
