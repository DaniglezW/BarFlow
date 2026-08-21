# BarFlow — arquitectura TPV offline-first

Estado: Fase 7 implementada. Pendiente Fase 8.

## 1. Decisión arquitectónica

BarFlow será una PWA estática y completamente local:

- React y TypeScript para interfaz y aplicación.
- Vite para desarrollo y build.
- `vite-plugin-pwa` para manifest, service worker y precache del app shell.
- Dexie sobre IndexedDB como única fuente de verdad persistente.
- React Router para las secciones principales.
- Tailwind CSS y componentes táctiles propios.
- Lucide React para iconos.
- `date-fns` solo donde aporte claridad a periodos y filtros.
- Vitest, Testing Library y `fake-indexeddb` para pruebas.

No habrá backend, API, autenticación, sincronización ni dependencia de red en
ningún caso de uso crítico.

Flujo de dependencias:

```text
pages/features -> hooks -> services -> repositories -> Dexie/IndexedDB
       |                       |
       +---- components -------+---- utils/types
```

Reglas:

- Los componentes no importan la instancia de Dexie.
- Los repositorios encapsulan consultas, índices y transacciones.
- Los servicios contienen reglas de negocio.
- IndexedDB contiene el estado durable.
- React conserva únicamente estado efímero de interfaz.
- No se añadirá un store global en la primera versión. Context se limitará a
  tema, avisos y coordinación visual.
- `dexie-react-hooks` es aceptable para hooks de lectura reactiva.

## 2. Estructura de carpetas

```text
src/
  app/
    App.tsx
    AppRouter.tsx
    AppShell.tsx
    ErrorBoundary.tsx
    providers/
  components/
    ui/
    feedback/
    layout/
  db/
    database.ts
    schema.ts
    migrations.ts
    seed.ts
  types/
    models.ts
    domain.ts
    backup.ts
    errors.ts
  repositories/
    accountRepository.ts
    categoryRepository.ts
    productRepository.ts
    settingsRepository.ts
  services/
    accountService.ts
    paymentService.ts
    statisticsService.ts
    backupService.ts
    csvExportService.ts
  features/
    sale/
      components/
      hooks/
      pages/
    accounts/
      components/
      hooks/
      pages/
    catalog/
      products/
      categories/
    payments/
    statistics/
    settings/
  hooks/
    useConnectionStatus.ts
    usePwaUpdate.ts
    usePersistentStorage.ts
  utils/
    money.ts
    dates.ts
    ids.ts
    files.ts
    validation.ts
  test/
    factories/
    setup.ts
public/
  icons/
e2e/
```

Rutas:

- `/venta`
- `/cuentas`
- `/cuentas/:accountId`
- `/catalogo/productos`
- `/catalogo/categorias`
- `/estadisticas`
- `/configuracion`
- `/configuracion/copias`

`/venta` será la ruta inicial.

Despliegue: PWA estática. No hay backend. Un hosting HTTPS (Vercel) es
suficiente; los datos viven en IndexedDB del dispositivo.

## 3. Modelo persistido

Todos los timestamps se almacenarán como milisegundos Unix. Esto facilita
ordenación en IndexedDB y serialización controlada en backups.

Todos los importes serán enteros en céntimos y deberán cumplir
`Number.isSafeInteger`.

### Product

```text
id: string
name: string
priceCents: number
categoryId: string
active: boolean
sortOrder: number
createdAt: number
updatedAt: number
```

### Category

```text
id: string
name: string
sortOrder: number
active: boolean
createdAt: number
updatedAt: number
```

### Account

```text
id: string
number: number
status: OPEN | PAID
totalCents: number
createdAt: number
updatedAt: number
paidAt: number | null
paymentMethod: CASH | CARD | null
amountReceivedCents: number | null
changeGivenCents: number | null
```

El número se guarda como entero único y se presenta con padding: `#001`.

### AccountItem

```text
id: string
accountId: string
productId: string
productNameSnapshot: string
unitPriceCents: number
quantity: number
subtotalCents: number
createdAt: number
```

El snapshot es obligatorio. Los cambios posteriores del catálogo nunca
modificarán ventas existentes.

### AppSettings

Singleton con `id = "app"`:

```text
id: "app"
barName: string
currencyCode: string
theme: SYSTEM | LIGHT | DARK
nextAccountNumber: number
lastBackupAt: number | null
createdAt: number
updatedAt: number
```

La versión de esquema Dexie no se mezclará con la versión del formato de
backup.

## 4. Esquema Dexie v1

Índices propuestos:

```text
categories:
  &id, sortOrder, [sortOrder+name]

products:
  &id, categoryId, sortOrder, [categoryId+sortOrder], updatedAt

accounts:
  &id, &number, status, createdAt, paidAt,
  [status+createdAt], [status+paidAt]

accountItems:
  &id, accountId, productId, createdAt,
  [accountId+createdAt], [productId+createdAt]

settings:
  &id
```

`active` seguirá siendo booleano, pero no será índice. Los booleanos no son
claves válidas de IndexedDB. El catálogo es pequeño, por lo que se consultará
por categoría/orden y después se filtrará en memoria.

### Migraciones

- Cada cambio publicado añade `db.version(n)`.
- Nunca se modifica una versión ya distribuida.
- Las transformaciones se ejecutan mediante `upgrade` transaccional.
- No se borra IndexedDB si una migración falla.
- Los tests abrirán fixtures de versiones antiguas, migrarán, cerrarán y
  reabrirán la base.

## 5. Transacciones e invariantes

### Numeración y creación

No se creará una cuenta vacía al entrar en `/venta`. Al añadir el primer
producto se ejecutará una transacción que:

1. Lee `nextAccountNumber`.
2. Crea la cuenta `OPEN`.
3. Crea el primer `AccountItem`.
4. Incrementa `nextAccountNumber`.
5. Actualiza el total.

Así no se consumen números por abrir y abandonar pantallas. La restricción
única sobre `Account.number` añade una segunda defensa contra colisiones.

### Modificación de líneas

Cada cambio de cantidad actualiza o elimina la línea y recalcula
`Account.totalCents` en la misma transacción.

Aunque el total está denormalizado para lecturas rápidas, nunca se acepta como
verdad sin comprobar los items durante operaciones críticas.

### Cobro

El servicio de pago:

1. Relee cuenta e items.
2. Verifica `status === OPEN`.
3. Recalcula el total.
4. Valida el método y el importe.
5. Actualiza todos los campos de pago en una transacción.

La interfaz se bloquea mientras se confirma. Una segunda pulsación no puede
cobrar dos veces porque el servicio vuelve a comprobar el estado.

Las cuentas `PAID` son inmutables. Una futura anulación debe ser un caso de uso
administrativo separado con registro propio; no se editará silenciosamente una
venta pagada.

## 6. Dinero

`money.ts` será la única puerta para:

- analizar cadenas monetarias;
- convertir euros a céntimos;
- formatear céntimos;
- sumar y restar;
- calcular cambio;
- detectar pago insuficiente.

No se utilizará `parseFloat(value) * 100` para persistir dinero. Se analizarán
la parte entera y hasta dos decimales de forma explícita.

Invariantes:

- importes enteros seguros;
- precios y totales no negativos;
- cantidad entera mayor que cero;
- `subtotalCents === unitPriceCents * quantity`;
- total igual a la suma de subtotales;
- efectivo recibido mayor o igual que el total;
- cambio igual a recibido menos total;
- tarjeta recibida igual al total y cambio igual a cero.

## 7. PWA y offline-first

El service worker precacheará:

- HTML de entrada;
- bundles JS y CSS;
- iconos;
- fuentes locales, si se usan;
- demás assets generados por Vite.

No se usarán fuentes, iconos, estilos o scripts desde CDN.

Manifest:

- `name` y `short_name`;
- `display: standalone`;
- `start_url` y `scope` estables;
- `theme_color` y `background_color`;
- iconos 192, 512 y 512 maskable;
- orientación no bloqueada para soportar horizontal y vertical.

### Actualizaciones

Se usará actualización mediante aviso, no una recarga automática:

- mostrar “Nueva versión disponible”;
- no activar mientras exista un cobro o guardado en curso;
- aplicar al confirmar el usuario en un momento seguro;
- las migraciones Dexie conservan datos;
- nunca usar una actualización para limpiar IndexedDB.

### Disponibilidad y durabilidad

`navigator.onLine` será informativo y nunca bloqueará operaciones.

La aplicación:

- solicitará `navigator.storage.persist()` en un contexto comprensible;
- mostrará si el almacenamiento persistente fue concedido;
- podrá mostrar cuota con `navigator.storage.estimate()`;
- advertirá que borrar datos del sitio o cambiar de origen elimina el acceso;
- no considerará modo incógnito un entorno soportado.

El origen HTTPS de producción debe ser estable. Cambiar dominio, subdominio,
protocolo o puerto implica otra IndexedDB.

La UI mostrará un estado verificable “Disponible sin conexión” una vez que el
service worker haya terminado de preparar los recursos. Una primera visita no
implica que el precache ya haya finalizado.

## 8. UX horizontal y vertical

### Horizontal

Tres regiones simultáneas:

- categorías: ancho aproximado de 140–180 px;
- productos: región flexible;
- cuenta: ancho aproximado de 320–420 px.

La cuenta, total y botón Cobrar permanecen visibles. El grid de productos usa
columnas `minmax` para conservar tamaños táctiles en vez de escalar la interfaz
completa.

### Vertical

No será una versión reducida del layout horizontal:

- categorías en lista horizontal superior;
- productos en el área principal;
- cuenta editable debajo;
- barra sticky inferior con resumen, total y Cobrar;
- padding inferior reservado para que la barra no tape contenido.

Añadir productos no desplazará al camarero fuera del grid. El contador y el
total ofrecerán feedback inmediato.

### Reglas táctiles

- Objetivos táctiles principales de al menos 48 × 48 px.
- Productos con altura objetivo mínima de 72 px.
- Estados `pressed` breves, sin animaciones largas.
- `+` y `−` separados de eliminar.
- Vaciar cuenta separado y con confirmación.
- Cobrar deshabilitado en cuentas vacías.
- No depender solo del color para comunicar selección o error.
- Evitar múltiples scrolls anidados siempre que sea posible.

## 9. Teclado numérico y cobro

El importe recibido no será un `input` enfocable. Se mostrará en un display
controlado por botones, evitando el teclado del sistema.

Estado del teclado:

- cadena decimal normalizada;
- separador opcional;
- máximo dos decimales;
- retroceso elimina un carácter;
- limpiar reinicia el importe;
- el parser produce céntimos enteros.

Los botones 5/10/20/50 establecen el importe, no lo suman. `Pago exacto`
establece el total.

En efectivo:

- mostrar total, entregado, cambio o cantidad que falta;
- actualizar al pulsar cada tecla;
- deshabilitar confirmación si falta dinero.

En tarjeta:

- no mostrar teclado ni pedir importe;
- recibido = total;
- cambio = 0.

## 10. Backup

### Formato

Envelope JSON controlado:

```text
format: "barflow-backup"
formatVersion: number
appVersion: string
schemaVersion: number
createdAt: string ISO
counts: recuentos por tabla
payload:
  categories
  products
  accounts
  accountItems
  settings
checksum: SHA-256 opcional
```

El checksum detecta corrupción accidental; no autentica el archivo.

### Exportación

1. Leer todas las tablas desde una vista consistente.
2. Construir y validar el envelope.
3. Serializar.
4. Descargar `backup-bar-YYYY-MM-DD-HH-mm.json`.
5. Actualizar `lastBackupAt` solo después de generar correctamente el archivo.

Se avisará de que un archivo en Descargas del mismo dispositivo no es una
copia física externa.

### Importación segura

Toda validación ocurre antes de modificar IndexedDB:

- límite razonable de tamaño;
- JSON válido;
- formato y versión compatibles;
- estructura y tipos exactos;
- IDs únicos;
- enteros seguros y enums válidos;
- relaciones válidas;
- subtotales y totales coherentes;
- campos de pago coherentes;
- `nextAccountNumber` mayor que cualquier número existente.

Después se muestra un resumen y se solicita confirmación explícita.

La restauración ejecuta `clear` y `bulkAdd` de todas las tablas dentro de una
única transacción Dexie. Si cualquier escritura falla, la transacción aborta y
los datos anteriores permanecen intactos.

Tras el commit se verifican recuentos y se refrescan las consultas.

## 11. CSV

Una fila por `AccountItem` pagado:

- fecha;
- hora;
- número de cuenta;
- producto snapshot;
- cantidad;
- precio unitario;
- subtotal;
- total de cuenta;
- método de pago.

El exportador:

- usa UTF-8 con BOM para Excel;
- escapa comillas, separadores y saltos;
- formatea importes para consumo humano;
- permite un separador compatible con configuración regional;
- funciona mediante Blob y descarga local, sin red.

## 12. Estadísticas

Se calculan desde cuentas `PAID` y sus items; no se mantienen acumuladores
duplicados.

Los repositorios consultan cuentas por índices `[status+paidAt]`. Los servicios
agrupan:

- total vendido;
- cuentas pagadas;
- cuentas pendientes;
- unidades vendidas;
- ticket medio;
- unidades e ingresos por producto snapshot;
- periodos día, semana y mes.

La agrupación por producto debe definir si usa `productId` o snapshot. Se usará
`productId` como identidad y el último snapshot del periodo como etiqueta,
conservando los importes históricos.

## 13. Errores y recuperación

- Error Boundary global con opción de reintentar o volver a venta.
- Errores de dominio tipados y mensajes comprensibles.
- Manejo específico de `QuotaExceededError`.
- Las excepciones nunca limpian la base.
- Las operaciones críticas muestran estado en curso y evitan doble pulsación.
- Los formularios validan antes de guardar.
- Los estados vacíos distinguen “sin datos” de “error al cargar”.
- Logs detallados solo en desarrollo; no se guardan datos sensibles
  innecesarios.

## 14. Seed

El seed se ejecutará únicamente si:

- `import.meta.env.DEV` es verdadero; y
- una variable explícita como `VITE_ENABLE_DEMO_SEED` está activa; y
- la base no contiene la marca de seed.

Producción nunca insertará datos ficticios automáticamente.

## 15. Pruebas

### Unitarias

- parseo y formato monetario;
- suma, resta y cambio;
- pago exacto, superior e insuficiente;
- subtotal y total;
- estado del teclado numérico;
- periodos y estadísticas;
- serialización y validación de backup;
- escape CSV.

### Servicios y persistencia

Con `fake-indexeddb`:

- numeración sin colisiones;
- creación de cuenta con primera línea;
- incremento, reducción y eliminación;
- actualización atómica de total;
- pago efectivo y tarjeta;
- rechazo de doble cobro;
- snapshots históricos;
- importación transaccional;
- fallo de importación sin pérdida;
- migraciones entre versiones.

### Componentes

- targets y acciones principales;
- estados deshabilitados;
- confirmaciones destructivas;
- navegación por cuentas;
- modal de cobro sin teclado del sistema.

### PWA/E2E

La prueba offline se realiza contra un build de producción servido por
localhost o HTTPS. El servidor de desarrollo no demuestra el comportamiento
final del service worker.

Se verificará:

1. Instalar y esperar “Disponible sin conexión”.
2. Crear catálogo, cuentas y ventas.
3. Cerrar todas las ventanas.
4. Desconectar la red.
5. Abrir desde el icono.
6. Operar, cobrar, consultar estadísticas y exportar.
7. Cerrar y reabrir.
8. Desplegar una nueva versión.
9. Confirmar que IndexedDB y ventas siguen presentes.

## 16. Casos límite

- Pulsaciones rápidas sobre productos y Cobrar.
- Cuenta abierta en dos pestañas de la misma PWA.
- Cierre durante una escritura.
- Espacio de almacenamiento agotado.
- Reloj o zona horaria del dispositivo incorrectos.
- Producto o categoría desactivados con cuentas abiertas.
- Producto eliminado de catálogo pero presente en un backup antiguo.
- Importes extremadamente altos fuera de entero seguro.
- Backup válido pero de una versión futura.
- CSV con acentos, comillas, comas y saltos de línea.
- Actualización disponible durante un cobro.
- Limpieza manual de datos del navegador.

Para una única tablet no se diseñará sincronización, pero las transacciones y
restricciones únicas seguirán protegiendo frente a dos pestañas o pulsaciones
duplicadas.

## 17. Fases y puertas de salida

### Fase 1

Base, PWA, Dexie v1, rutas, shell, orientación y errores.

Salida: build limpio y app shell comprobado offline.

### Fase 2

Catálogo y grid de venta.

Salida: persistencia tras recarga y UX táctil en ambas orientaciones.

### Fase 3

Cuentas, items, cantidades y listados.

Salida: transacciones, snapshots y totales probados.

### Fase 4

Efectivo, tarjeta, keypad y cierre.

Salida: suite monetaria completa y protección contra doble cobro.

### Fase 5

Estadísticas.

Salida: resultados verificados contra fixtures conocidos.

### Fase 6

Backup, restore y CSV.

Salida: round-trip completo y archivos corruptos rechazados sin pérdida.

### Fase 7

Instalación, actualización y ciclo offline real.

Salida: criterio offline completo superado con build de producción.

### Fase 8

Accesibilidad, orientación, feedback y pulido.

Salida: criterio final de aceptación completo.

## 18. Riesgos y decisiones pendientes

Antes de implementar conviene fijar:

1. Nombre final, colores e icono de la aplicación.
2. Política administrativa de anulación de ventas.
3. Separador CSV preferido para Excel español.
4. Monedas permitidas. La v1 puede mostrar configuración, pero operar con EUR
   evita mezclar monedas en el mismo histórico.
5. Caducidad del recordatorio de backup, por ejemplo siete días.

Ninguna de estas decisiones bloquea la Fase 1 salvo los assets definitivos de
icono, que pueden incorporarse antes de la validación final de PWA.
