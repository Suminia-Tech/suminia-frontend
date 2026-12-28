"use client";
import { CookieBar, SiteFooter } from "@/shared/ui";
import Header5 from "./Common/Header/Header5";
import TapTop from "./Common/TapTop";
const Layout6 = ({ children, isCategories }) => {
  return (
    <>
      <Header5 isCategories={isCategories} />
      {children}
      <CookieBar />
      <TapTop />
      <SiteFooter />
    </>
  );
};
export default Layout6;
