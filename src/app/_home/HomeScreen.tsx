'use client';

import { SiteShell } from '@/app/_site/SiteShell';
import { PendingApprovalNotice } from '@/modules/auth';
import { HomeNews } from '@/modules/blog';
import { CategoryPanels, FeaturedProducts } from '@/modules/products';
import { HomePage } from '@/modules/site';

import HomeRedirect from './HomeRedirect';

/* La portada. Vive aqui y no en page.js porque tambien es el fondo del
   registro y de recuperar la contraseña cuando se abren por su URL: un modal
   sobre la tienda, igual que si se hubiera llegado desde ella.

   Reune varios modulos —auth, blog, productos, sitio— y por eso esta en app y no
   en uno de ellos. */
export default function HomeScreen() {
  return (
    <SiteShell>
      {/* Con sesion, cada rol se va a su area; sin ella se queda esta portada. */}
      <HomeRedirect />
      <PendingApprovalNotice />
      <HomePage
        renderCategories={(props) => <CategoryPanels {...props} />}
        renderProducts={(props) => <FeaturedProducts {...props} />}
        news={<HomeNews />}
      />
    </SiteShell>
  );
}
