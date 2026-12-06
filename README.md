# Dónde Hay

Buscador de centros de estética de Argentina: elegís varios tratamientos y tu ubicación, y te muestra el centro más cerca que hace todo.

## Fase 1: laboratorio visual

`/lab` tiene tres direcciones visuales, cada una con su paleta, su par tipográfico, su logotipo y un hero 3D funcionando:

- `/lab/nacar`: A, Nácar
- `/lab/vidrio`: B, Vidrio
- `/lab/cera`: C, Cera
- `/lab/mezcla`: A + B, Nácar y vidrio (la elegida)

Las capturas están en `docs/lab/`.

Para probar el 3D en una computadora sin GPU (o forzar un modo), sumá `?tier=full`, `?tier=lite` o `?tier=static` a la URL.

## Desarrollo

```bash
npm install
npm run dev
```

Stack: Next.js 16 (App Router), TypeScript, Tailwind v4, React Three Fiber + drei, GSAP (ScrollTrigger, SplitText) y Lenis. Las fuentes se sirven desde el propio sitio (`app/fonts`).

Copiá `.env.example` como `.env.local` y completá las variables.

El contorno de Argentina (con Malvinas) se genera desde Natural Earth con `node scripts/build-argentina-geo.mjs`.

## Publicación

Netlify publica desde la rama `main` con la configuración de `netlify.toml`. Los pasos para publicar, y la lista para el día que se compre el dominio, están en [`docs/dia-del-dominio.md`](docs/dia-del-dominio.md).
