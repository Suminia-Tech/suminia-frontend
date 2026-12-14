'use client';

import Link from 'next/link';
import Slider from 'react-slick';
import { Col, Container, Row } from 'reactstrap';

import { useGetLatestBlogArticlesQuery } from '../../api/blogApi';
import { articlePath } from '../../lib/blogPaths';

/* Las noticias del sector, al pie de la portada: los ultimos articulos
   publicados del blog. Antes era una lista escrita aqui a mano, y lo que se
   publicaba en el blog no llegaba a la portada.

   La forma es la de la plantilla —`product-style-4`, `blog-header`,
   `blog-date`, `blog-footer`—: la foto con la fecha encima y el titulo sobre
   una marca de agua.

   Sin articulos publicados, o si el backend no responde, la seccion no se
   pinta: una cabecera sobre un carrusel vacio se lee como un error. */

const LIMIT = 6;

/* Tres por vista, los mismos que traia el carrusel original. infinite solo
   con mas tarjetas de las que caben: con menos, react-slick las duplica. */
const carousel = (count: number) => ({
  dots: false,
  arrows: false,
  infinite: count > 3,
  slidesToShow: 3,
  slidesToScroll: 2,
  responsive: [
    { breakpoint: 1200, settings: { slidesToShow: 2, slidesToScroll: 2, infinite: count > 2 } },
    { breakpoint: 767, settings: { slidesToShow: 1, slidesToScroll: 1, infinite: count > 1 } },
  ],
});

/* La caja de la fecha: dia y mes en dos lineas, el mes en tres letras. Se
   calcula en la hora de Colombia, no en la del equipo que mira. */
const dateParts = (iso: string | null): { day: string; month: string } | null => {
  if (!iso) return null;
  const date = new Date(iso);
  const day = new Intl.DateTimeFormat('es-CO', { day: 'numeric', timeZone: 'America/Bogota' }).format(date);
  const month = new Intl.DateTimeFormat('es-CO', { month: 'short', timeZone: 'America/Bogota' })
    .format(date)
    .replace('.', '')
    .toUpperCase();
  return { day, month };
};

export const HomeNews = () => {
  const { data } = useGetLatestBlogArticlesQuery(LIMIT);
  const articles = data?.data.data ?? [];

  if (articles.length === 0) return null;

  return (
    <section className='section-b-space home-news'>
      <Container>
        <Row>
          <Col xs='12'>
            {/* La misma cabecera que las demas secciones de la portada. */}
            <div className='title title-2 text-center'>
              <h2>Noticias Del Sector</h2>
              <h5 className='text-color'>Lo que se mueve en salud</h5>
            </div>
          </Col>

          <Col xs='12'>
            <div className='product-wrapper'>
              <Slider {...carousel(articles.length)}>
                {articles.map((article) => {
                  const date = dateParts(article.publishedAt);
                  return (
                    <div className='product-style-4 ratio2_3' key={article.slug}>
                      <div className='blog-header'>
                        <Link href={articlePath(article.slug)} aria-label={article.title}>
                          <div
                            className='blog-image bg-size'
                            role='img'
                            aria-label={article.cover?.alt ?? ''}
                            style={{
                              backgroundImage: article.cover ? `url(${article.cover.url})` : undefined,
                              backgroundSize: 'cover',
                              backgroundPosition: 'center',
                            }}
                          >
                            {/* La caja de la fecha la coloca el tema en absoluto
                                sobre la foto; `gradient-color` es su velo, que
                                aqui se repinta con el degradado de la marca. */}
                            {date && (
                              <div className='blog-date gradient-color'>
                                <div className='date-hover'>
                                  <div>
                                    <h2>{date.day}</h2>
                                    <h3>{date.month}</h3>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </Link>
                      </div>

                      <div className='blog-footer'>
                        {/* `h2` es la marca de agua: el tema la pinta a 70px con
                            un 7% de opacidad y encima, en absoluto, coloca el `h5`. */}
                        <h2 className='theme-color'>Suminia</h2>
                        <h5 className='theme-color home-news-title'>{article.title}</h5>
                        {article.category && <h6>{article.category}</h6>}
                        <p className='brand-name home-news-summary'>{article.excerpt}</p>
                        <Link href={articlePath(article.slug)} className='btn btn-primary btn-sm'>
                          Leer más
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </Slider>
            </div>
          </Col>
        </Row>
      </Container>
    </section>
  );
};

export default HomeNews;
