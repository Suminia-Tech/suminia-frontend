/* La URL de un articulo a partir de su titulo: minusculas, sin tildes ni
   signos, palabras unidas con guion. "Guía de compras: 2027" queda en
   "guia-de-compras-2027".

   La misma regla que aplica el backend al guardar; esta copia existe para que
   el campo muestre la URL mientras se escribe, sin esperar al guardado. Si
   difieren, manda la del backend. */
export const slugify = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/ñ/g, 'n')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
    .replace(/-+$/, '');

/* Los articulos nacen con una URL provisional, "borrador-xxxxxx", hasta que
   tienen titulo. */
export const isProvisionalSlug = (slug: string): boolean => /^borrador-[a-z0-9]+$/.test(slug);

/* Mientras se escribe la URL a mano: la misma limpieza sin recortar el
   final, para que se pueda escribir el guion de la palabra siguiente. El
   guardado aplica la regla completa. */
export const slugInput = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/ñ/g, 'n')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '')
    .slice(0, 120);
