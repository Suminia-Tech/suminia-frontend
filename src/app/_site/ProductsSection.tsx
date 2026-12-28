'use client';

import { useState } from 'react';

import { FeaturedProducts } from '@/modules/products';

/* Los productos destacados con su filtro, para las paginas donde nadie mas
   necesita saber que categoria esta elegida. */
export const ProductsSection = () => {
  const [category, setCategory] = useState<string | null>(null);
  return <FeaturedProducts category={category} onCategory={setCategory} />;
};

export default ProductsSection;
