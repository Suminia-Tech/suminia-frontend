import { CookieBar } from "@/shared/ui";
import Footers from './Common/Footer';
import Header3 from './Common/Header/Header3';
import StarterLoader from './Common/Loader';
import TapTop from './Common/TapTop';

const Layout3 = ({ children }) => {
  return (
    <>
      <StarterLoader />
      <Header3 />
      {children}
      <CookieBar />
      <TapTop />
      <Footers />
    </>
  );
};

export default Layout3;
