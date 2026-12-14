import { Col, Row } from 'reactstrap';

/* La cuadricula de tarjetas mientras carga el catalogo. Con las mismas clases
   y columnas que ProductCard, para que al llegar los productos cada tarjeta
   ocupe el hueco de su esqueleto: las filas sueltas que habia antes no se
   parecian a lo que aparecia despues. */

interface ProductCardSkeletonProps {
  count?: number;
  /** Las columnas de la cuadricula real, que cambian entre pantallas. */
  xl?: string;
  xxl?: string;
}

export const ProductCardSkeleton = ({ count = 8, xl = '4', xxl = '3' }: ProductCardSkeletonProps) => (
  <div className='catalog-card-skeleton' aria-busy='true'>
    <span className='visually-hidden'>Cargando los productos</span>
    <Row className='g-3' aria-hidden='true'>
      {Array.from({ length: count }).map((_, index) => (
        <Col key={index} xs='6' md='4' xl={xl} xxl={xxl}>
          <div className='catalog-card'>
            <div className='catalog-card-media'>
              <span className='sk sk-media' />
            </div>
            <div className='catalog-card-body'>
              <span className='sk sk-category' />
              <span className='sk sk-name' />
              <span className='sk sk-name is-short' />
              <span className='sk sk-meta' />
              <div className='catalog-card-foot'>
                <span className='sk sk-presentation' />
                <span className='sk sk-price' />
                <span className='sk sk-meta' />
              </div>
            </div>
          </div>
        </Col>
      ))}
    </Row>
  </div>
);

export default ProductCardSkeleton;
