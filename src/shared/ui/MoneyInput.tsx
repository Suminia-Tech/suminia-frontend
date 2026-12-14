'use client';

/* Campo de un valor en pesos, escrito como se lee: "$ 14.000.000".

   Un input numerico pelado mostraba "14000000", y entre seis y ocho ceros
   seguidos es facil escribir uno de mas o de menos sin notarlo. Aqui se ve
   con el signo y los puntos de miles mientras se escribe.

   El valor que entra y sale es el numero sin formato ("14000000", o
   "17200.5" con decimales), el mismo que antes daba el input numerico: quien
   lo usa no cambia su forma de guardar. Los decimales, si se permiten, se
   escriben con coma, como en Colombia. */

interface MoneyInputProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  placeholder?: string;
  'aria-label'?: string;
  /* Centavos: hasta dos, solo donde el valor los admite, como un precio. */
  decimals?: boolean;
  disabled?: boolean;
  className?: string;
}

const conMiles = (entero: string) => entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export const formatMoneyInput = (valor: string): string => {
  if (valor === '') return '';
  const [entero, decimales] = valor.split('.');
  return `$ ${conMiles(entero)}${decimales !== undefined ? `,${decimales}` : ''}`;
};

/* Lo escrito, de vuelta a numero sin formato. Los puntos se ignoran: son los
   de miles. */
const aValor = (texto: string, decimals: boolean): string => {
  const limpio = texto.replace(/[^\d,]/g, '');
  const [entero, ...resto] = limpio.split(',');
  const sinCeros = entero.replace(/^0+(?=\d)/, '');
  if (!decimals || resto.length === 0) return sinCeros;
  return `${sinCeros || '0'}.${resto.join('').slice(0, 2)}`;
};

const MoneyInput = ({
  value,
  onChange,
  decimals = false,
  className,
  placeholder,
  ...rest
}: MoneyInputProps) => (
  <input
    {...rest}
    type='text'
    inputMode={decimals ? 'decimal' : 'numeric'}
    autoComplete='off'
    className={`form-control${className ? ` ${className}` : ''}`}
    placeholder={placeholder ? formatMoneyInput(placeholder) : undefined}
    value={formatMoneyInput(value)}
    onChange={(event) => onChange(aValor(event.target.value, decimals))}
  />
);

export default MoneyInput;
