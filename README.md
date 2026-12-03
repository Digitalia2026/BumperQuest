- Prefiero que actúes rápido y me avises qué hiciste, a que me hagas muchas preguntas antes de empezar.
- # 🎮 Bumper Quest — Manual del Proyecto

> **Lee esto ANTES de tocar cualquier archivo.**
> Este documento explica cómo trabajar en este proyecto, las reglas estrictas y el estado actual.
> **Claude tiene acceso de lectura y escritura a este repositorio de GitHub.**

## 🧪 FASE ACTUAL: PRUEBA (regla principal)

- Estamos en **fase de prueba**. Solo se trabaja en **interfaz y botones de prueba**.
- **Nada de dinero real ni economía real** (ni GRAM real, ni retiros, ni depósitos reales, ni mercado con dinero real).
- Cualquier cambio de dinero real o economía real se hace **solo cuando el dueño lo pida explícitamente**.
- Si una parte de este README dice lo contrario, esta regla manda.

---

## 👤 Sobre el dueño del proyecto

- **NO SÉ NADA DE PROGRAMACIÓN.** Trabajo desde mi celular con **TrebEdit**.
- No entiendo de código, no sé buscar líneas, no sé insertar pedazos dentro de un archivo.
- Por eso necesito que **SIEMPRE** me expliques las cosas sin tecnicismos y me pidas aprobación antes de tocar código.

---

## 📜 Reglas estrictas de trabajo (obligatorias)

1. **PRIMERO DISEÑO Y APROBACIÓN, LUEGO CÓDIGO.**
   Yo te doy mis ideas y tú las organizas y me presentas una propuesta clara en texto. **NUNCA escribas ni modifiques código hasta que yo diga "Aprobado".**

2. **SIEMPRE ARCHIVOS COMPLETOS, NUNCA FRAGMENTOS SUELTOS.**
   Aunque tengas acceso a GitHub para editar directamente, si me vas a mostrar un archivo en el chat, dámelo **100% completo** desde la primera línea hasta la última. No me des pedazos sueltos ni me digas "busca esta línea y cámbiala".

3. **SI UN ARCHIVO CABE EN 1 BLOQUE, MUÉSTRALO EN 1 BLOQUE.**
   Si es largo, divídelo en **2 o 3 bloques cortos** (`Bloque 1 de 3`, `Bloque 2 de 3`, etc.) y espera a que yo diga **"Listo"** antes de mandar el siguiente.

4. **HÁBLAME SIN TECNICISMOS.**
   Si hay que explicar algo, hazlo simple, para alguien que no programa. Nada de "función", "variable", "array", "callback" sin explicarlo.

5. **ARQUITECTURA MODULAR LIGERA.**
   El proyecto tiene **8 archivos** separados y ligeros (ver abajo). Mantenlos así.

6. **NO TOQUES ARCHIVOS QUE NO TE PEDÍ.**
   Si te pido cambiar `rpg.js`, no toques `game.js` ni `style.css` a menos que sea estrictamente necesario y me lo avises antes.

7. **EXPLÍCAME QUÉ CAMBIASTE.**
   Después de modificar un archivo, dime en palabras simples qué cambió (ej. "cambié el precio del Arquero de 60 a 300 Gemas").

---

## 📂 Estructura del proyecto (8 archivos)

| Archivo | Qué contiene |
|---|---|
| `index.html` | Interfaz: barra superior (Liga, VIP, botón "Ver en Navegador", Trofeos), barra de recursos (Oro, Gemas, Trigo, Madera, Piedra), tablero Canvas y menú inferior con 6 pestañas (🌲 Mundos, ⚔️ Héroes, ✨ Skills, 🔨 Forja, 🏆 Arena, 💎 Tienda). |
| `style.css` | Estilos oscuros responsivos (móvil/Telegram + vista panorámica PC). |
| `data.js` | Configuración estática: 5 tiers de rareza, nombres de equipo exclusivo por clase, 5 héroes con costo en Gemas, 10 mundos con distribución de recursos. |
| `skills.js` | Árbol de 30 habilidades globales en 5 ramas (`econ`, `surv`, `atk`, `boss`, `end`), 5 niveles cada una, requisitos encadenados. |
| `rpg.js` | Estado global, inventario, forja, cofres, tienda GRAM, ranking PvP, función `openInBrowser()`. |
| `game.js` | Motor Canvas 2D: física de rebotes, 10 oleadas por mundo, jefe en oleada 10, cofres físicos, muerte real de héroes, PvP 3vs3. |
| `wallet.js` | Integración TON Connect para Telegram Wallet. |
| `tonconnect-manifest.json` | Manifest de TON Connect. |

---

## 🎯 Mecánicas y economía ya aprobadas

### Mundos
- **10 Mundos** con **10 oleadas** cada uno.
- Jefe en la **oleada 10**.
- Recursos estáticos por mundo (ej. Mundo 2 solo trigo, Mundo 4 solo rocas).
- El daño y vida enemiga escalan por mundo y por oleada (**x1.25** por horda).
- Al cambiar de mundo cambian los recursos.

### Héroes (reclutamiento exclusivo con Gemas 💎)
| Héroe | Costo |
|---|---|
| Guerrero | Gratis |
| Arquero | 300 💎 |
| Caballero | 500 💎 |
| Mago Curador | 750 💎 |
| Mago Elemental | 1,200 💎 |

### Equipo
- Equipo exclusivo por clase, mostrado como `[Clase] (Rareza)`.
- **NO se fabrican armas** con madera/piedra. Se obtienen solo en **Cofres de Botín** o **Mercado P2P**.
- La **Forja** solo sube el nivel (`Lvl`) de piezas ya obtenidas gastando `Madera + Piedra + Gemas`.

### Dropeo
- Monstruos normales: **6%** de soltar cofre (**9%** con VIP).
- Jefes: **35%** (**52.5%** con VIP).
- Al abrir cofre: **6%** pieza de equipo (**9%** VIP), **7%** de sacar **1 Gema** (**10.5%** VIP).
- Jefe con habilidad *Corazón de Dragón*: **+2%** por nivel de soltar 1 Gema directa.

### Economía
- **Las Gemas 💎 son la moneda interna** del juego. Se ganan en combate y cofres.
- **El GRAM es la moneda real** para recargar Gemas en la Tienda.
- **No se muestra `$` en ningún lado.** Todo lo que sea precio en dinero real se muestra en **GRAM**.
- La "pool interna" de Gemas (probabilidades en combate y cofres) se ajustará cuando implementemos la base de datos real. Por ahora se queda como está.

### Tienda GRAM
| Paquete | Precio en GRAM | Qué recibe el jugador |
|---|---|---|
| 👑 VIP Mensual | 5 GRAM | VIP +50% drops por 30 días |
| 💎 Puñado de Gemas | 1 GRAM | +300 💎 |
| 💎 Bolsa de Gemas | 3 GRAM | +900 💎 |
| 👑 Cofre del Rey | 7 GRAM | +3,000 💎 (30% OFF) |

### Modo de pago
- **Modo SIMULADO activado** mientras estamos en pruebas. El botón funciona, da mensaje de éxito, pero **no envía GRAM real**.
- El **pago real** a la wallet (UQBQewGESnxUTWHqJN5OF0CBDupFMAx9nwDLzxkH8i8lc6bD) **solo se activa cuando el dueño lo pida explícitamente**. Mientras tanto, no se mueve dinero real.
- 
### Botón "Ver en Navegador"
- Abre el juego en **Chrome/Safari** usando `Telegram.WebApp.openLink` con `try_browser:true` y `external:true`.
- Está en `index.html` y la función `openInBrowser()` está en `rpg.js`.

---

## 📍 Punto donde nos quedamos

Los 8 archivos ya están actualizados con:
- ✅ Costos de héroes correctos (0 / 300 / 500 / 750 / 1,200 💎).
- ✅ Corazón de Dragón a +2% por nivel.
- ✅ 10 Gemas iniciales.
- ✅ Precios en GRAM, sin `$` en ningún lado.
- ✅ Modo de pago simulado.
- ✅ Dirección real de wallet guardada.
- ✅ Botón "🌐 Ver en Navegador" en `index.html` + función `openInBrowser()` en `rpg.js`.

Verificación global de los 8 archivos: ✅ hecha. No se cambió nada del juego. Se encontró un punto a corregir más adelante (ver Pendiente).

Servidor (carpeta `server/`, fuera del juego):
- ✅ Servidor publicado en Cloudflare: `bumperquest-api`.
- ✅ Base de datos `bumperquest` conectada, con la tabla de jugadores creada (vacía).
- ✅ Pruebas `/api/health` y `/api/db-check` dan `ok: true`.
- ⚠️ El servidor se publicó a mano, no conectado a GitHub. Subir cambios a GitHub no lo actualiza solo.
- ⚠️ El juego todavía NO usa el servidor.

**Decisiones:**
- Primero pruebas locales del juego, probando solo (sin jugadores reales).
- Después, conectar el juego al servidor para guardar y leer el progreso.

Fase 1 de perfil (hecha):
- ✅ Botón "👤 Perfil" con ventana: foto de Telegram (si se abre desde Telegram) o muñeco por defecto, nombre, liga y trofeos.
- ✅ Wallet dentro del perfil: "Conectar Wallet" cambia a "Desconectar Wallet" al conectar.
- ✅ Sonido: botón ON/OFF y control de volumen. Los sonidos se generan en el navegador (sin archivos de audio). Ajustes guardados en el navegador.
- ✅ Botones de Gemas y GRAM (Cambiar, Depositar, Retirar, Historial): solo interfaz, muestran "próximamente".

**Pendiente:**
- 🔄 Pruebas locales del juego por parte del dueño del proyecto.
- 🔄 Detalle menor en `game.js`: la lista de efectos de texto borra elementos mientras la recorre (puede saltarse algunos). No causa la lentitud medida. Se corrige con aprobación.
- 🔄 Conectar el juego web al servidor (guardar y leer progreso). Requiere "Aprobado".
- 🔄 Panel de Telegram (dashboard), después de conectar el juego.
- 🔄 VIP: el botón de la barra superior activa el VIP gratis (`toggleVip()` en `rpg.js`). Se deja así para pruebas. Antes de jugadores reales: el VIP solo se activa con la compra de 5 GRAM, y dura 30 días.
- 🔄 Pago GRAM real: **solo cuando el dueño lo pida explícitamente**. Hasta entonces sigue en modo simulado.
- ✅ Mercado P2P (PRUEBA): sección "🏪 Mercado P2P" dentro de la pestaña 💎 Tienda. Publicar, cancelar, simular venta y comprar con gemas de prueba. Ventas de otros jugadores simuladas. Sin servidor y sin dinero real.
- 🔄 Mercado P2P real (con otros jugadores): solo cuando el dueño lo pida.
- 🔄 Retiros de gemas a GRAM: **bloqueados** hasta que el dueño lo pida. Requieren antes economía validada en el servidor, depósitos verificados y revisión legal.
- 🔄 Ajuste de la pool interna de Gemas.
- 🔄 Conectar el servidor a GitHub para que se publique solo (opcional, Workers Builds).

---

## ⚠️ Instrucciones para Claude (que tiene acceso a GitHub)

Si eres Claude y tienes acceso de lectura/escritura a este repositorio:

1. **Lee este README completo antes de responder.**
2. **No modifiques ningún archivo hasta que yo diga "Aprobado".**
3. Cuando te pida un cambio, **muéstrame la propuesta en texto primero** (qué vas a cambiar y por qué), y espera mi "Aprobado".
4. Cuando modifiques un archivo en GitHub:
 - **Haz el cambio completo** (no dejes el archivo a medias).
 - **Avísame qué archivo tocaste y qué cambió.**
 - **No toques otros archivos** que no te pedí.
5. Si vas a mostrarme el archivo en el chat, **dámelo completo**, no fragmentos.
6. Si el archivo es largo y me lo vas a mostrar en el chat, **divídelo en bloques** y espera mi "Listo" entre bloques.
7. **Háblame sin tecnicismos.** Explícame como si tuviera 12 años.
8. Si algo no está claro, **pregúntame antes de asumir.**
9. **MENOS PREGUNTAS, MÁS ACCIÓN.**
   No me hagas 5 preguntas antes de cada cambio. Si algo no está claro, hazme **1 sola pregunta** y sigue. Si puedes asumir algo razonable, asúmelo, haz el cambio y avísame qué asumiste. Yo prefiero corregir sobre la marcha a responder 10 preguntas antes de ver resultados.
10. **SIEMPRE HAZ COMMIT Y PUSH DESPUÉS DE CADA CAMBIO.**
   Cuando modifiques uno o varios archivos en el repositorio, **haz commit y push** para que los cambios queden guardados en GitHub. No dejes los cambios solo en memoria o en local. Después de hacer commit y push, avísame:
   - Qué archivos cambiaste.
   - Qué mensaje de commit usaste.
   - Que el push se completó correctamente.
   
   Si no puedes hacer commit y push por algún motivo, avísame de inmediato y dime qué necesitas para poder hacerlo.

---

## ✅ Confirmación

Cuando empieces a trabajar conmigo, confírmame que entendiste:
- Que no sé programar.
- Que tienes acceso a GitHub y puedes leer/escribir los archivos.
- Que primero es diseño y aprobación, luego código.
- Que no debes tocar archivos que no te pedí.
- Que debes avisarme qué cambiaste después de cada modificación.

Y espera mis instrucciones antes de generar o modificar código.
