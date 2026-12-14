/* Pedir que se abra el selector "Entregar en" de la cabecera desde otra
   pantalla, como el "Cambiar destino" de la ficha del producto. El selector
   vive en organizations y la ficha en products, y un modulo no importa otro:
   se encuentran aqui. */

type Listener = () => void;

const listeners = new Set<Listener>();

export const deliveryPicker = {
  open: () => listeners.forEach((listener) => listener()),
  onOpen: (listener: Listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
