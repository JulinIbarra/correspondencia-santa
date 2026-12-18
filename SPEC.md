# Especificación Técnica — La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web interactiva con temática navideña que permite a los usuarios escribir y enviar una carta al Polo Norte indicando su nombre, ciudad y mensaje, recibir de inmediato una respuesta personalizada de Santa Claus, pero un Santa Claus Developer, en formato de postal, y consultar las cartas enviadas recientemente en un buzón compartido.

La aplicación está diseñada con una arquitectura limpia y lista para contenedorizarse y desplegarse en **Google Cloud Run**.

---

## 2. Stack técnico

- **Framework**: Next.js 15 (App Router) con salida `standalone`
- **Lenguaje**: TypeScript (`strict: true`)
- **Estilos**: Tailwind CSS v3 + CSS personalizado para el borde de correo aéreo y tipografías de Google Fonts (`Lora` y `Plus Jakarta Sans`)
- **Backend**: Route Handlers de Next.js (`src/app/api/carta/route.ts`)
- **Empaquetado y despliegue**: Docker multi-etapa (`node:20-alpine`), configurado para escuchar en `0.0.0.0:8080` en Google Cloud Run

---

## 3. Funcionalidades

### Formulario de envío (Panel izquierdo)
- Tres campos obligatorios: **"Tu nombre"**, **"Tu ciudad"** y **"Tu carta para Santa"**.
- Contador de caracteres en vivo con un límite máximo de **500 caracteres** (`MAX_CARTA_LENGTH`).
- **Chips de sugerencias rápidas** para rellenar el mensaje de la carta con un clic.
- Validación tanto en cliente como en servidor para evitar campos vacíos o textos que superen los 500 caracteres.
- Botón **"Enviar carta al Polo Norte"** con estado de carga visible: `"Los elfos están entregando tu carta..."`.

### Postal de Santa (Panel derecho — Pestaña *"Postal de Santa"*)
- Muestra la respuesta generada por Santa en formato de postal navideña:
  - Borde decorativo estilo correo aéreo (`.airmail-border`).
  - Etiqueta *"Polo Norte · Correo Aéreo"*, estampilla decorativa y destinatario (`nombre` y `ciudad`).
  - Cuerpo de la carta de respuesta y cita de la carta original enviada.
- Estado inicial invitando a escribir la primera carta cuando aún no se ha enviado ninguna.

### Cartas recientes (Panel derecho — Pestaña *"Cartas recientes"*)
- Consulta `GET /api/carta` para listar las cartas enviadas recientemente en orden cronológico inverso.
- Muestra el nombre del remitente, su ciudad, la fecha/hora de envío y un extracto de la carta.
- Permite abrir cualquier carta de la lista para visualizar su postal correspondiente en la pestaña *"Postal de Santa"*.

---

## 4. Estructura de archivos

```text
correspondencia-santa/
├── public/
│   └── .gitkeep
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── carta/
│   │   │       └── route.ts      # Endpoints GET y POST /api/carta
│   │   ├── globals.css           # Directivas de Tailwind y .airmail-border
│   │   ├── layout.tsx            # Layout raíz, metadatos y fuentes
│   │   └── page.tsx              # Interfaz principal de dos paneles
│   └── lib/
│       └── santa.ts              # generarRespuesta(), tipos y almacén en memoria
├── .dockerignore                 # Exclusiones para build de Docker
├── .gcloudignore                 # Exclusiones para despliegue en Google Cloud
├── .gitignore                    # Exclusiones estándar de Next.js y .env*
├── Dockerfile                    # Imagen multi-etapa para Cloud Run (puerto 8080)
├── next.config.ts                # Configuración con output: 'standalone'
├── package.json
├── postcss.config.mjs
├── SPEC.md                       # Este documento
├── tailwind.config.ts
└── tsconfig.json
```

---

## 5. Cómo correr en local

Requisitos previos: **Node.js 20+** y **npm**.

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Iniciar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
3. Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

Para compilar y probar la versión de producción localmente:
```bash
npm run build
npm run start
```

---

## 6. Cómo desplegar en Cloud Run

El proyecto incluye `output: 'standalone'` en `next.config.ts` y un `Dockerfile` multi-etapa que expone el servidor en `0.0.0.0:8080`.

### Despliegue directo desde el código fuente
Con Google Cloud CLI (`gcloud`) autenticado y el proyecto configurado:

```bash
gcloud run deploy correspondencia-santa \
  --source . \
  --region us-central1 \
  --port 8080 \
  --allow-unauthenticated
```

### Construcción y ejecución local con Docker (opcional)
```bash
docker build -t correspondencia-santa .
docker run -p 8080:8080 correspondencia-santa
```

---

## 7. Decisiones tomadas

- **Respuestas prediseñadas sin IA por ahora**: La función `generarRespuesta({ nombre, ciudad, carta })` en `src/lib/santa.ts` selecciona de forma determinista una entre varias plantillas cálidas y festivas en español que mencionan a los elfos, a Rodolfo o al trineo. Se aisló en su propio módulo para poder sustituirla por una llamada a un LLM sin modificar la API ni la interfaz.
- **Almacenamiento en memoria del servidor**: Las cartas recientes se guardan en un arreglo en memoria anclado a `globalThis` (limitado a las últimas 50 cartas), evitando dependencias de base de datos en esta primera etapa. Al reiniciar el servidor o escalar a múltiples instancias en Cloud Run, la lista se reinicia o no se comparte entre réplicas.
- **Validación compartida y robusta**: El límite de 500 caracteres (`MAX_CARTA_LENGTH`) y la validación de campos no vacíos se aplican tanto en el formulario del cliente como en el endpoint `POST /api/carta`.
- **`output: 'standalone'` + Docker multi-etapa**: Reduce el tamaño final de la imagen para Cloud Run copiando únicamente los artefactos compilados necesarios y ejecutando la aplicación con un usuario sin privilegios (`nextjs`).
- **Iconografía con SVG en línea**: Se optó por SVGs en línea en lugar de librerías externas de iconos para mantener las dependencias mínimas y el bundle ligero.

---

## 8. Pendientes

- **Conectar un modelo de IA para las respuestas de Santa**: Reemplazar la lógica de plantillas en `generarRespuesta` (`src/lib/santa.ts`) por una integración con un modelo generativo (por ejemplo, Gemini API) que responda de forma personalizada al contenido específico de cada carta, manteniendo manejo de errores y fallback.
- **Persistencia permanente de las cartas**: Migrar el almacenamiento en memoria hacia una base de datos gestionada (como Cloud Firestore, Cloud SQL o Supabase) para conservar las cartas entre reinicios y entre múltiples instancias en Cloud Run.
- **Pruebas automatizadas**: Añadir pruebas unitarias para `generarRespuesta` y pruebas de integración para `GET`/`POST /api/carta`.
- **Moderación y control de abuso**: Incorporar rate limiting o moderación de contenido en `POST /api/carta` antes de abrir el buzón público con respuestas generadas por IA.
