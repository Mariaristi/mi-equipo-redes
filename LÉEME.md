# Mi equipo de redes

Tu panel para TikTok, Instagram y LinkedIn, con diez agentes que buscan, escriben y miden. Ninguno publica por su cuenta: te muestran y tú decides.

## Abrirlo

Doble clic en **ABRIR MI EQUIPO**. Se abre en tu navegador, en http://localhost:4545.

Lo primero que ves es tu oficina: cada quien en su sala, con lo que hace escrito al lado. Toca a alguien para saber qué necesita, qué te deja y en qué anda, o para pedirle algo.

Queda una ventana negra abierta: es el panel funcionando. Déjala ahí mientras lo uses y ciérrala cuando termines. Todo vive en este computador.

## Tu primera media hora

1. **Dime cómo suenas** (Mi libreta). Diez pares de frases: eliges la que dirías tú.
2. **Confirma lo que ya sé de ti** (Mi libreta). Lo que está a lápiz es una suposición mía; ponle tu sello si es verdad.
3. **Trae tus referentes** (Estilos). Pega los enlaces de los videos que te gustan y las cuentas de tu competencia. Si subes el archivo del video, Greta lo desarma corte por corte.
4. **Conecta Buffer** (Conexiones, en el menú de tu nombre). Es gratis y con eso ya puedes programar, traer comentarios y ver números.
5. **Pide tu primer guion** (Nueva idea). Cuéntale el tema a Tomás. El teleprompter y la referencia te esperan en Guionista.

## Qué hay en cada pantalla

| Pantalla | Para qué |
|---|---|
| **Mi oficina** | Qué hace cada quien, en qué anda y qué le pediste |
| **Hoy** | Lo del día: qué grabar, qué aprobar y qué responder |
| **Estratega** | Tus números y qué vale la pena repetir |
| **Guionista** | Tus guiones, toma por toma, con teleprompter |
| **Editor** | Tu corte al lado de la referencia, con lo que hay que arreglar |
| **Ganchos** | El mismo video con tres primeras frases, para elegir |
| **Carruseles** e **Historias** | Se diseñan aquí y salen como imagen |
| **Comunidad** | Los comentarios, con una respuesta propuesta |
| **LinkedIn** | Lo que hiciste, contado con tu voz |
| **Tendencias** | Novedades de herramientas y redes, ya revisadas |
| **Calendario** y **Material** | Lo que sale cada día y los videos que grabaste |
| **Mi libreta** y **Estilos** | Lo que tu equipo sabe de ti y los videos que te gustan |

En el menú de tu nombre, abajo a la izquierda, están las notificaciones, las conexiones y el **modo cámara**, que muestra tu oficina a pantalla completa para grabarla sin que se vean tus datos.

## Pedirles cosas

Toca a alguien en tu oficina, usa **Nueva idea** o los botones de cada pantalla. Los pedidos quedan en cola, al final de Mi oficina.

El panel empieza en cero: nadie te propone temas hasta que los pidas. Si estás en blanco, en Nueva idea toca "Que el equipo me proponga ideas".

Para que los hagan, abre un chat de Claude en esta carpeta y escribe `/atender`. La primera vez, Claude te pregunta si confías en el conector **mi-equipo**: dile que sí.

También puedes pedir directo en ese chat:

| Escribe | Y te ayuda |
|---|---|
| `/semana` | Abril arma la semana |
| `/guion lo nuevo de Claude` | Tomás escribe el guion, con la edición de cada toma |
| `/comentarios` | Pipe propone respuestas |
| `/linkedin conecté mi calendario con Claude` | Julia escribe la publicación |
| `/historias` | Luna prepara las de mañana |
| `/metricas` | Iris te dice qué repetir |
| `/referencia` | Greta desarma un video |
| `/mi-estilo` | Olmo te ayuda a encontrar tu voz |

Si instalas Claude Code (Conexiones te muestra cómo), los botones trabajan solos y no hace falta `/atender`. Usa el cupo de tu plan de Claude, sin costo aparte.

## Conectar dos chats de Claude

Sí se puede. En un chat de esta carpeta escribe, por ejemplo:

    /aprender-de-otro-chat NOMBRE DE TU OTRO CHAT

Claude lee ese otro chat, saca lo que sirve para tu estilo y lo deja a lápiz en Mi libreta, para que tú lo selles.

## Qué conectar

| Conexión | Para qué | Costo |
|---|---|---|
| **Buffer** | Publicar y programar en las tres redes, comentarios y números | Gratis: 3 redes y 10 publicaciones en cola por red |
| **Instagram directo** | Alcance, guardados y tiempo visto, y los comentarios de lo que subes tú desde el celular | Gratis |
| **LinkedIn directo** | Publicar sin gastar un cupo de Buffer | Gratis |
| **Perplexity** | Investigar desde Tendencias, con fuentes | Unos 5 dólares por cada mil búsquedas |
| **Claude Code** | Que los botones trabajen solos | Incluido en tu plan |

Los pasos de cada una están en la pantalla Conexiones. Pega las llaves solo ahí, nunca en un chat.

Si conectas Instagram a Buffer entrando con Facebook, además puedes elegir audios en tendencia para tus reels desde el panel.

## Qué sale solo y qué no

De fábrica, nada sale sin tu clic. En Conexiones puedes cambiarlo por tipo a "Solo, con freno": el panel te avisa, espera el tiempo que elijas y lo aprueba por ti si no lo detienes. Lo que escribes, cambias o detienes siempre espera tu clic.

Lo que programas por Buffer sale aunque apagues el computador. Los comentarios, las estadísticas y el radar se actualizan mientras el panel esté abierto.

## Lo que no hace

- **No maneja tu TikTok ni tu Instagram con un robot.** Sus reglas lo prohíben y te pueden cerrar la cuenta. Usa las entradas oficiales, que también son gratis.
- **No pone stickers en las historias**, ni audio en tendencia en TikTok. Eso solo se puede dentro de la app. Con "Me avisa y la subo yo" te llega al celular con todo listo.
- **No ve los videos de otras cuentas de TikTok.** Trae los enlaces tú.

## Si algo falla

- **"El panel está cerrado":** abre otra vez ABRIR MI EQUIPO.
- **Una publicación no salió:** aparece en Notificaciones con la razón. Suele ser una cuenta que hay que reconectar en Buffer.
- **No llegan comentarios:** en Conexiones toca "Ajustar" y "Probar" en Buffer. Ojo: Buffer no trae los de un video que terminaste de subir tú desde el celular. Para Instagram, conéctalo también directo; para TikTok, usa "Pegar comentarios".
- **Quieres mirar sin tocar lo tuyo:** en el menú de tu nombre, elige "Ver con datos de ejemplo". Nada de eso es real ni sale a tus redes.

## Tus cosas

Todo está en la carpeta `datos`, y tus llaves en el archivo `.env`. Nada de eso se sube a GitHub: para tener copia, guarda los dos en otro disco. No los compartas.
