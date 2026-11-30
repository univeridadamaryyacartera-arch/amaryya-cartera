# Universidad AmarYYa · Cartera & Comisiones

Aplicación web para llevar y analizar la cartera de la Universidad AmarYYa: estudiantes, pagos, comisiones de closers, apoyo closer y terapeutas, sesiones personalizadas, Alberto (10 % del Neto AmarYYa) y liquidación en COP con la TRM de la fecha de pago.

- **Versión:** 4.22
- **Repositorio:** `univeridadamaryyacartera-arch/amaryya-cartera`
- **Publicación:** Netlify, sitio `eclectic-druid-25fab1`

## Archivos del repositorio

```
amaryya-cartera/
├── index.html                  ← la app completa
├── netlify.toml                ← configuración de Netlify
├── package.json                ← dependencia de la base (@netlify/blobs)
├── .gitignore
├── README.md
└── netlify/
    └── functions/
        └── datos.mjs           ← base de datos compartida (responde en /api/datos)
```

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La app completa (un solo archivo). Incluye los datos base embebidos (`SEED_DATA`: exportación 2026-11-05, 65 estudiantes y 69 pagos). |
| `netlify/functions/datos.mjs` | La base de datos compartida del equipo, guardada en Netlify Blobs. **Debe quedar exactamente en la carpeta `netlify/functions/`.** |
| `package.json` | Le indica a Netlify que instale `@netlify/blobs`, que usa la función. |
| `netlify.toml` | Configuración de Netlify: publica la carpeta raíz, sin compilación, y usa la carpeta de funciones. |
| `.gitignore` | Evita subir archivos de datos (Excel, copias JSON) y archivos del sistema. |

## Cómo subir los archivos a GitHub (desde el navegador)

1. Entra a <https://github.com/univeridadamaryyacartera-arch/amaryya-cartera>.
2. Oprime **Add file → Upload files**.
3. Descomprime `amaryya-cartera.zip` y arrastra **todo el contenido** a la página de GitHub, incluida la carpeta `netlify`. GitHub conserva las carpetas cuando arrastras una carpeta completa (en Chrome, Edge o Firefox).
4. Escribe una descripción, por ejemplo `v4.22 · Base compartida en Netlify`, y oprime **Commit changes**.
5. Revisa que en el repositorio aparezca la ruta `netlify/functions/datos.mjs`.

**Si la carpeta no se sube bien:** oprime **Add file → Create new file** y escribe como nombre `netlify/functions/datos.mjs`. Al escribir cada `/` GitHub crea la carpeta. Pega el contenido del archivo `datos.mjs` y oprime **Commit changes**.

En Mac, `.gitignore` está oculto. Usa **Cmd + Shift + .** en Finder para verlo.

## Cómo conectar Netlify con GitHub (una sola vez)

1. En Netlify abre el sitio **eclectic-druid-25fab1** y ve a **Project configuration → Build & deploy → Continuous deployment → Repository → Link repository**.
2. Elige **GitHub**. Si te pide permiso, elige la cuenta **univeridadamaryyacartera-arch** y dale acceso al repositorio `amaryya-cartera`. Luego selecciónalo, rama `main`.
3. Deja vacío el comando de compilación y usa `.` como carpeta de publicación (el `netlify.toml` ya lo define).
4. Oprime **Deploy**. Desde ahí, cada vez que subas cambios a GitHub, Netlify publica la nueva versión sola en uno o dos minutos.
5. Para comprobar que la base quedó activa, abre `https://eclectic-druid-25fab1.netlify.app/api/datos?ping=1`. Debe mostrar `{"ok":true}`.

Netlify Blobs viene incluido en Netlify: no hay que crear otra cuenta ni configurar nada más.

## Dónde se guardan los datos

| Dónde se abre la app | Dónde quedan los datos |
|---|---|
| **Netlify** (eclectic-druid-25fab1.netlify.app) | En la **base compartida de Netlify**: los 3 usuarios ven la misma información. Los cambios de otra persona aparecen en máximo 30 segundos, o al oprimir 🔄 Actualizar. |
| Enlace de Claude (artifact) | En la base compartida de Claude, que es **otra base distinta**. |
| Archivo abierto desde el computador | Solo en ese navegador. La app muestra un aviso. |

La primera vez que se abre la app en Netlify, la base está vacía y se cargan automáticamente los datos base (65 estudiantes y 69 pagos).

### Pasar a Netlify los datos que ya están en Claude

1. Abre la app **desde el enlace de Claude** y ve a **Ajustes → Exportar → ⬇ Copia de seguridad (JSON)**. Guarda el archivo.
2. Abre la app **en Netlify** y ve a **Ajustes → Restaurar copia de seguridad**. Elige el archivo, oprime **Revisar copia** y confirma.
3. La copia no incluye la configuración. Revisa el panel **Fechas de pago** y vuelve a escribir las fechas que hayas personalizado.
4. Desde ese momento trabajen todos en Netlify, para no tener datos repartidos en dos bases.

### Seguridad

La app no tiene inicio de sesión: cualquier persona con el enlace de Netlify puede ver y editar la cartera. Comparte el enlace solo con el equipo. Si más adelante se quieren dos tipos de ingreso (lectura y edición), se pueden agregar sobre esta misma base.

## Funciones principales

- **Panel Gerencial:** indicadores, gráficas y alertas.
- **Estudiantes:** ficha, pagos, programas adicionales y semáforo de pago.
- **Registro de Pagos:** comisiones de plataforma, closer, apoyo closer, terapeuta, bono, bolsillo, Neto AmarYYa, Alberto y Neto Final. Incluye el botón **💱 Recalcular**, que aplica la TRM de la fecha de pago y muestra los valores en COP.
- **Sesiones personalizadas:** todos los terapeutas las ven.
- **Análisis por Closer y Terapeutas.**
- **Configuración:**
  - Closers y comisiones
  - Plataformas de cobro
  - Programas
  - **Fechas de pago:** una por año y mes. Por defecto es el último día del mes y el administrador la puede cambiar.
  - Histórico TRM
  - Ajustes: exportar, importar y copias de seguridad

## Reglas de negocio clave

- La **fecha de pago** es la fecha en que se paga a closers, apoyo y terapeutas, no la de los estudiantes. Los pagos de estudiantes de cada mes se liquidan en COP con la TRM de la fecha de pago de ese mes, a partir del Valor USD. Si esa fecha no tiene TRM, se usa la última registrada antes.
- **Alberto** es el 10 % del Neto AmarYYa (antes se llamaba "Ahorro").
- Desde noviembre de 2026 los pagos nuevos ya no calculan bolsillo. Los bolsillos ya registrados se conservan.
- En cada pago nuevo se toman el % del closer, el apoyo closer y su % del primer pago del estudiante.
- La app no tiene inicio de sesión ni roles: quien la abre puede leer, registrar, editar y eliminar.

## Historial reciente

- **4.22:** base compartida en Netlify (Netlify Blobs + función `/api/datos`). En Netlify todo el equipo ve la misma información.
- **4.21:** botón **Recalcular** en Registro de Pagos, con valores en COP y total en COP según la TRM de la fecha de pago.
- **4.20:** nuevo panel **Fechas de pago**, que reemplaza el antiguo "Día de pago" de Ajustes.
- **4.19:** liquidación en COP con la TRM del día de pago. Ya no se calcula bolsillo en pagos nuevos.
- **4.18:** acceso libre, sin usuarios ni roles.
- **4.17:** el apoyo closer y su % se toman del primer pago del estudiante.
