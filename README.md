# Homeseed

Planeador de homeschool con IA. Next.js, Supabase y DeepSeek.

## Correr en local

1. `cp .env.example .env.local` y completa los valores.
2. `npm install && npm run dev`

Sin `DEEPSEEK_API_KEY` la app funciona, pero los planes usan una guía base y lo avisa.
El acceso con Google solo vuelve a `*.jelyx.app` (lista de redirecciones de Supabase), así que en local no se completa.

## Base de datos

Comparte proyecto de Supabase con Jelyx. Todo lo de Homeseed lleva el prefijo `homeseed_`
(tablas, funciones) y el bucket privado `homeseed-photos`. El esquema está en `supabase/migrations`.

Compartir planes con enlace (`/p/<código>`) necesita la migración `20261231000000_homeseed_shares.sql`.
Sin ella, compartir como imagen funciona igual.

## Límites de IA

`homeseed_use_ai()` permite 40 llamadas por usuaria y 1500 en total al día. Un plan mensual usa hasta 5.
