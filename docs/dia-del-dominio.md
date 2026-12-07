# Publicación en Netlify y día del dominio

## Hoy: publicar sin dominio

1. En Netlify: **Add new project → Import an existing project → GitHub**, elegir `donde-hay`.
2. **Branch to deploy:** `main`. El resto (comando de build, carpeta, versión de Node) ya lo trae `netlify.toml`: no tocar nada.
3. En **Site configuration → Environment variables**, cargar:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITIO_URL`: no cargarla todavía, o dejarla vacía.
4. Publicar. El sitio queda en `https://<nombre>.netlify.app`. Hoy está en https://dondehay-mas.netlify.app.
5. Apagar el cartel "Powered by Netlify": Project configuration → General → Powered by Netlify badge. Los proyectos nuevos del plan gratis lo traen prendido y en el celular tapa la barra del buscador. No hace falta volver a publicar.

Cada publicación gasta créditos del plan gratis de Netlify: los cambios se juntan en otra rama y se suben a `main` todos juntos.

Mientras `NEXT_PUBLIC_SITIO_URL` esté vacía:

- El sitio **no se indexa**: `robots.txt` bloquea todo y todas las páginas llevan `noindex`.
- Los links absolutos (canonical, sitemap, vistas previas para compartir) usan la dirección de Netlify, que Netlify pasa sola en la variable `URL`.

Así Google no guarda la dirección de prueba y después no aparecen páginas duplicadas.

Antes de dar a conocer el sitio, revisar la lista "Antes de lanzar" de abajo.

## El día del dominio

1. **Comprar el dominio**, por ejemplo en NIC Argentina para un `.com.ar`.
2. **Conectarlo en Netlify:** Domain management → Add a domain. Netlify indica qué DNS poner donde se compró (lo más simple es usar los DNS de Netlify). El certificado HTTPS se hace solo.
3. **Elegir la dirección principal** (con o sin `www`) y marcarla como *primary domain*. Netlify redirige sola la otra y la `.netlify.app`.
4. **Cargar la variable** en Netlify: `NEXT_PUBLIC_SITIO_URL=https://www.tudominio.com.ar`, con `https://`, sin barra al final, y la misma dirección que quedó como principal.
5. **Volver a publicar:** Deploys → Trigger deploy → *Clear cache and deploy site*. Hace falta porque la variable se fija al compilar. Desde ese deploy el sitio se indexa.
6. **Supabase → Authentication → URL Configuration:**
   - Site URL: `https://www.tudominio.com.ar`
   - Redirect URLs: sumar `https://www.tudominio.com.ar/**`
7. **Google Search Console:**
   - Agregar una propiedad de tipo **Dominio** con `tudominio.com.ar`.
   - Verificarla con el registro TXT que da Google, cargado en Netlify → Domains → DNS records, o donde estén los DNS.
   - Ir a **Sitemaps** y enviar `https://www.tudominio.com.ar/sitemap.xml`.
8. **Comprobar:**
   - `https://www.tudominio.com.ar/robots.txt` tiene que decir `Allow: /` y nombrar el sitemap.
   - El código de una página no tiene que tener `noindex`.
   - Al compartir un link por WhatsApp, la vista previa tiene que mostrar el dominio nuevo.

## Antes de lanzar

- ~~Borrar los centros de ejemplo y las búsquedas de prueba.~~ Hecho el 7/12/2026: queda solo Estetica Plena Forma, con su mail de dueña cargado.
- Mail de contacto publicado: proyeccia.ar@gmail.com (pie de página, consentimiento de `/sumate` y Mi local; se cambia en `lib/sitio.ts`). Si con el dominio nuevo se crea un mail propio, cambiarlo ahí.
- Entrar a `/admin` con el usuario admin y probar aprobar un centro.
- Supabase → Authentication → Sign In / Providers: "Allow new users to sign up" y "Confirm email" PRENDIDOS. Los centros crean su cuenta de Mi local solos; sin confirmar el mail no entran, y para editar un centro el mail de la cuenta tiene que coincidir con el del centro.
- Supabase → Authentication → URL Configuration: Site URL y Redirect URLs con el dominio nuevo (`https://www.tudominio.com.ar` y `https://www.tudominio.com.ar/**`). Sin esto, los links de "Confirmar" y "Olvidé mi contraseña" llevan a la dirección vieja.
- Supabase → Authentication → Emails → SMTP Settings: un servidor de mail propio (Resend con el dominio, o Brevo). El de Supabase solo manda mails a las personas del equipo y muy pocos por hora.
- Probar Mi local de punta a punta: sumar un centro con un mail real, confirmar, entrar, cambiar un horario, "Olvidé mi contraseña".
