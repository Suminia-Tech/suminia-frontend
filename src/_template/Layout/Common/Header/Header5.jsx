import { useState } from 'react';
import { Col, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Row } from 'reactstrap';
import { useHeaderScroll } from '@/_template/Utils/HeaderScroll';
import HeadingLogo from '@/_template/Layout/Element/HeadingLogo';
import AllCategories from '@/_template/Layout/Element/AllCategories';
import SearchForVegitable from '@/_template/Layout/Element/SearchForVegitable';
import ThreeBarToggle from '@/_template/Layout/Element/ThreeBarToggle';
import SearchBarWithBgColor from '@/_template/Layout/Element/SearchBarWithBgColor';
import { CartWidget } from '@/modules/cart';
import { NotificationBell } from '@/modules/notifications';
import { DeliveryCityPicker } from '@/modules/organizations';
import NavBar from '@/_template/Layout/Element/NavBar';
import { useAuth } from '@/modules/auth';
import { useMounted } from '@/shared/hooks/useMounted';
import { useSessionHint } from '@/shared/ui';
import { getAccountLabel, getAccountPath, getUserArea } from '@/modules/auth';
import { LOGINMODAL } from '@/_template/ReduxToolkit/Reducers/ModalReducer';
import { useDispatch } from 'react-redux';

const Header5 = ({ noStyle, isCategories }) => {
  const UpScroll = useHeaderScroll(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const { user, isAuthenticated: conSesion, hydrated, logout } = useAuth();
  /* El servidor no ve la sesion: hasta hidratar no se sabe quien es. Si la
     cookie dice que hay alguien dentro, ese hueco se queda vacio en lugar de
     ofrecer "Iniciar sesión" y cambiarlo un instante despues. Ver useMounted y
     shared/lib/sessionHint. */
  const mounted = useMounted();
  const isAuthenticated = mounted && conSesion;
  const sesionPrevista = useSessionHint();
  const leyendoSesion = sesionPrevista && !(mounted && hydrated);
  const dispatch = useDispatch();

  const handleLogout = () => {
    logout();
    setLoginOpen(false);
  };

  return (
    <header id='home' className={`${!noStyle ? `${UpScroll ? 'nav-down nav-up' : ''}` : ''}`}>
      <div className='main-header search-header navbar-searchbar'>
        <div className='container-fluid-lg'>
          <Row>
            <Col lg='12'>
              <div className='main-menu'>
                <div className='menu-left'>
                  <HeadingLogo />
                  <AllCategories isCategories={isCategories} />
                  {/* A donde se compra: solo quien compra a nombre de una
                      institucion tiene sedes. */}
                  {isAuthenticated && getUserArea(user) === 'buyer' && <DeliveryCityPicker />}
                </div>
                <SearchForVegitable />
                <div className='menu-right'>
                  <ul>
                    <li>
                      <ThreeBarToggle />
                    </li>
                    <SearchBarWithBgColor customeClass={'d-lg-none d-block'} />
                    <NotificationBell variant='store' />
                    <CartWidget />
                  </ul>
                </div>
              </div>
            </Col>
          </Row>
        </div>
      </div>

      <div className='main-header'>
        <div className='container-fluid-lg'>
          <Row>
            <Col lg='12'>
              <div className='main-menu'>
                <nav>
                  <NavBar />
                </nav>
                <div className='menu-right'>
                  <ul>
                    <li>
                      {leyendoSesion ? (
                        <span className='header-session-pending' aria-hidden='true' />
                      ) : isAuthenticated ? (
                        <Dropdown className='top-header-dropdown' isOpen={loginOpen} toggle={() => setLoginOpen(!loginOpen)}>
                          <DropdownToggle tag='a' href='#javascript' className='nav-link menu-title' style={{ cursor: 'pointer' }}>
                            <span>{user?.name}</span>
                            <i className='fas fa-chevron-down ms-1'></i>
                          </DropdownToggle>
                          <DropdownMenu end>
                            {/* A la cuenta, no a la portada del area: para el
                                comprador `getHomePath` es la tienda, de modo que
                                esta entrada recargaba la misma pagina. */}
                            {getAccountPath(user) && (
                              <DropdownItem href={getAccountPath(user)}>{getAccountLabel(user)}</DropdownItem>
                            )}
                            {/* Los datos y la contraseña de quien entra: son de
                                la persona y no de la empresa, por eso van aqui y
                                no en el menu de la cuenta. */}
                            {getAccountPath(user) && (
                              <DropdownItem href={`${getAccountPath(user)}/profile`}>Perfil y seguridad</DropdownItem>
                            )}
                            <DropdownItem onClick={handleLogout}>Cerrar sesión</DropdownItem>
                          </DropdownMenu>
                        </Dropdown>
                      ) : (
                        /* Un boton y no un enlace de menu: entre Inicio,
                           Productos y Blog se leia como una seccion mas, y no
                           como la accion de entrar. */
                        <button type='button' className='btn btn-solid-default header-login' onClick={() => dispatch(LOGINMODAL())}>
                          Iniciar sesión
                        </button>
                      )}
                    </li>
                  </ul>
                </div>
              </div>
            </Col>
          </Row>
        </div>
      </div>
    </header>
  );
};
export default Header5;
