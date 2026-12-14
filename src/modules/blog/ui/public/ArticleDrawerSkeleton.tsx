/* Mientras llega el articulo, el panel ya entro: el clic tiene respuesta
   inmediata aunque el servidor tarde. */
export const ArticleDrawerSkeleton = () => (
  <div className='blog-drawer-skeleton' aria-hidden='true'>
    <span className='sk sk-cover' />
    <span className='sk sk-title' />
    <span className='sk sk-line' />
    <span className='sk sk-line' />
    <span className='sk sk-short' />
  </div>
);

export default ArticleDrawerSkeleton;
