/* eslint-disable @next/next/no-page-custom-font */
import { cookies } from "next/headers";
import Script from "next/script";

import "../index.scss";
import { I18nProvider } from "@/shared/i18n/i18n-context";
import { detectLanguage } from "@/shared/i18n/server";
import { SESSION_HOME_COOKIE } from "@/shared/lib/sessionHint";
import Providers from "./providers";

/* Metadata API en lugar del antiguo head.js, que era una convencion de Next
   13.0 retirada en la 13.2. Al convivir ambos mecanismos el documento salia
   con dos <title> y dos <link rel="icon">.

   Los iconos no se declaran aqui: Next los detecta por convencion de archivo a
   partir de app/favicon.ico, app/icon.svg y app/apple-icon.png, y genera sus
   etiquetas. Por eso no aparecen nombrados en ningun sitio del codigo — y por
   eso el asterisco rojo de la plantilla sobrevivio tanto tiempo.

   Un favicon suelto en public/ no hace nada: solo cuentan estos tres archivos.
   El icon.svg lo prefieren los navegadores modernos —escala a cualquier
   tamaño—; el .ico queda para los que piden /favicon.ico a secas. */
export const metadata = {
  title: {
    default: "Suminia",
    // Las paginas solo declaran su nombre: "Registrarse" -> "Registrarse | Suminia"
    template: "%s | Suminia",
  },
  description:
    "Marketplace B2B de medicamentos e insumos medicos para clinicas, hospitales, distribuidores y proveedores.",
  manifest: "/manifest.json",
};

export const viewport = {
  themeColor: "#fff",
};

/* `modal` es la ranura app/@modal: el registro abierto como modal encima de
   la pagina en la que se estaba. */
export default async function RootLayout({ children, modal }) {
  const lng = await detectLanguage();
  // Ver shared/lib/sessionHint: la cabecera no ofrece entrar a quien ya entro.
  const conSesion = (await cookies()).has(SESSION_HOME_COOKIE);

  return (
    <I18nProvider language={lng}>
      <html lang={lng}>
        <head>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
          <link href="https://fonts.googleapis.com/css2?family=Rubik:ital,wght@0,300..900;1,300..900&display=swap" rel="stylesheet" />
          <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
        </head>
        <body suppressHydrationWarning>
          <Providers sessionHint={conSesion}>
            {children}
            {modal}
          </Providers>
          <Script src="https://www.paypal.com/sdk/js?client-id=test" strategy="lazyOnload" />
        </body>
      </html>
    </I18nProvider>
  );
}
