# Chanti Brows — Chat de preguntas frecuentes

Chat público (sin login) que responde preguntas de clientas buscando por
similitud de palabras en una base de ~150 preguntas y respuestas cargadas
desde `DUDAS_COMUNES.docx`. Si no encuentra respuesta, cualquiera puede
cargar la correcta ahí mismo y queda disponible al instante para la próxima
persona que pregunte algo parecido.

**Stack**: Next.js 16 + Supabase + Tailwind, pensado para embeberse vía
`iframe` en una página de WordPress (mismo patrón que `chanti-brows-tasks`).

## 1. Base de datos (Supabase)

Podés usar el mismo proyecto Supabase de `chanti-brows-tasks` (ya está
configurado en `.env.local`) o uno nuevo.

1. Abrí el **SQL Editor** de tu proyecto Supabase.
2. Ejecutá `supabase-schema.sql` (crea la tabla `faqs` y sus políticas).
3. Ejecutá `seed.sql` (carga las ~150 preguntas del documento).

**Importante**: la pregunta interna sobre financiación (que incluía un
usuario y contraseña de `getalma.eu`) se excluyó a propósito de la carga
pública — nunca debe estar en una base que responde a cualquier visitante.
Te recomendamos cambiar esa contraseña si el documento circuló.

## 2. Desarrollo local

```bash
npm install
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000).

## 3. Cómo funciona el matching

No usa IA: normaliza y compara palabras clave entre la pregunta del
visitante y las preguntas/respuestas/categorías guardadas (`lib/search.ts`),
con tolerancia a errores de tipeo, plurales y algunos sinónimos coloquiales
(“turno” → “cita”, “cuesta”/“caro” → “precio”, “doler” → “duele”, etc.).
Si ninguna entrada supera el umbral de similitud, no inventa: muestra el
formulario para cargar la respuesta correcta.

Para agregar más sinónimos a futuro, editá el objeto `SYNONYMS` en
`lib/search.ts`.

## 4. Moderar respuestas cargadas por visitantes

Como cualquiera puede cargar una respuesta sin login, revisá de vez en
cuando la tabla `faqs` desde el dashboard de Supabase (Table Editor →
`faqs`, filtrando por `source = user_submitted`) para borrar o corregir
contenido inapropiado. La app no tiene un panel de administración propio
para esto todavía.

## 5. Deploy en Vercel

1. Subí el proyecto a un repo (GitHub/GitLab) o usá `vercel` desde la CLI.
2. Importá el proyecto en [vercel.com/new](https://vercel.com/new).
3. Configurá las variables de entorno `NEXT_PUBLIC_SUPABASE_URL` y
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (los mismos valores de tu `.env.local`).
4. Deploy.

## 6. Embeber en WordPress

En la página de WordPress donde quieras mostrar el chat (con el slug que
elijas, ej. `/preguntas-frecuentes`), agregá un bloque HTML personalizado:

```html
<iframe
  src="https://TU-PROYECTO.vercel.app"
  style="width: 100%; height: 600px; border: none; border-radius: 12px;"
  title="Chat de preguntas frecuentes Chanti Brows"
></iframe>
```

Ajustá `height` según el espacio disponible en la página.
