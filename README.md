# MenuQR

Carta digital para restaurantes: el cliente escanea un QR y ve la carta; el dueño cambia precios o marca platos agotados desde el celular.

- `/` carta pública por categorías (foto, precio, descripción, agotado, botón de WhatsApp)
- `/admin` panel del dueño: login, negocio, categorías, platos, fotos y QR

Stack: Vite + React + React Router + Supabase (Auth, Postgres, Storage). Despliegue en Cloudflare Pages.

## 1. Supabase

1. Crea un proyecto en supabase.com.
2. Ve a **SQL Editor**, pega el contenido de `supabase/schema.sql` y dale **Run**. Esto crea las 3 tablas, las políticas RLS (todos leen, solo el dueño escribe) y el bucket público `menu-fotos`.
3. En **Authentication > Sign In / Providers > Email**, puedes desactivar "Confirm email" para probar más rápido.
4. Copia la URL y la anon key desde **Project Settings > API**.

## 2. Correr en tu computador

```powershell
Copy-Item .env.example .env
```

Edita `.env` con tu URL y anon key, y luego:

```powershell
npm install
```

```powershell
npm run dev
```

Abre http://localhost:5173/admin, crea tu cuenta, crea el negocio, las categorías (Bebidas, Platos, Postres) y los platos.

**Importante:** cuando ya tengas tu cuenta del dueño creada, desactiva los registros nuevos en Supabase (**Authentication > Sign In / Providers > "Allow new users to sign up"**) para que nadie más cree cuentas.

## 3. Cloudflare Pages

1. Sube el repo a GitHub (`menuqr`).
2. En Cloudflare: **Workers & Pages > Create > Pages > Connect to Git** y elige el repo.
3. Build command: `npm run build` · Output directory: `dist`.
4. En **Environment variables** agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
5. Deploy. El archivo `public/_redirects` hace que `/admin` funcione al recargar.
6. Entra a `https://tu-sitio.pages.dev/admin`, descarga o imprime el QR **desde la URL publicada** (si lo generas en localhost apunta a tu computador) y pruébalo con el celular.

## Cómo funciona

- MVP de un negocio por app: la carta muestra el primer negocio creado.
- Las fotos se guardan en `menu-fotos/<id del dueño>/...`; al cambiar o borrar un plato se borra la foto vieja.
- El botón "Disponible / Agotado" cambia al instante; en la carta el plato aparece en gris con la etiqueta "Agotado".

## Mejoras para después

- Carta en español e inglés con un botón.
- Varios negocios en la misma app con enlace `/n/nombre-negocio` (agregar columna `slug` a `menu_negocio`).
