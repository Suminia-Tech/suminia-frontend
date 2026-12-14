import Link from 'next/link';
import { FileText } from 'react-feather';

import { formatDateTime } from '@/shared/lib/dates';

import type { PublicArticleCard } from '../../model/blog.types';
import { ReadingTime } from './ReadingTime';

/* Un articulo en la lista del blog y en "Artículos relacionados". */
export const BlogCard = ({ article }: { article: PublicArticleCard }) => (
  <Link href={`/blog/${article.slug}`} className='blog-card'>
    <span className='blog-card-cover'>
      {article.cover?.url ? (
        /* eslint-disable-next-line @next/next/no-img-element --
           imagen de S3 ya optimizada por el backend. */
        <img src={article.cover.url} alt={article.cover.alt} loading='lazy' />
      ) : (
        <FileText size={28} />
      )}
    </span>
    <span className='blog-card-body'>
      {article.category && <span className='blog-card-category'>{article.category}</span>}
      <strong className='blog-card-title'>{article.title}</strong>
      {article.excerpt && <span className='blog-card-excerpt font-light'>{article.excerpt}</span>}
      <span className='blog-card-meta'>
        <span className='font-light'>{formatDateTime(article.publishedAt)}</span>
        <ReadingTime minutes={article.readingMinutes} />
      </span>
    </span>
  </Link>
);

export default BlogCard;
