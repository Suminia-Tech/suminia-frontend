'use client';

import { countryName } from '@/shared/lib/countries';
import { formatDate } from '@/shared/lib/dates';
import { Panel } from '@/shared/ui';

import { describeOperations } from '../../lib/supplierDeclaration';
import type { IdentificationType, SupplierDeclaration } from '../../model/organization.types';
import { CRITERION_LABEL } from './BeneficialOwnersFields';

const ID_LABEL: Record<IdentificationType, string> = {
  CC: 'CC',
  CE: 'CE',
  NIT: 'NIT',
  PASSPORT: 'Pasaporte',
  OTHER: 'Otro',
};

/* Lo que quedo firmado, para leer. Las declaraciones aceptadas se resumen en
   una linea con la fecha: repetir los cuatro parrafos no dice nada nuevo. */
const DeclarationSummaryPanel = ({
  declaration,
  title,
  showCommercialCommitments = false,
  ownersInDocument = false,
}: {
  declaration: SupplierDeclaration;
  title: string;
  /** Los beneficiarios finales se informaron en el documento adjunto. */
  ownersInDocument?: boolean;
  /* Solo del proveedor: el comprador no firma compromisos comerciales. */
  showCommercialCommitments?: boolean;
}) => (
  <Panel
    title={title}
    /* La fecha en que se firmo, no la ultima modificacion: aceptar despues
       los compromisos comerciales no reenvia la declaracion. */
    description={`Enviada el ${formatDate(declaration.declarationsAcceptedAt)}.`}
  >
    <ul className='data-list'>
      <li>
        <span className='font-light'>Declaraciones</span>
        <span>
          Origen lícito, uso lícito de recursos, listas y verificaciones, e información
          veraz: aceptadas el {formatDate(declaration.declarationsAcceptedAt)}
        </span>
      </li>
      <li>
        <span className='font-light'>Origen de fondos</span>
        <span>{declaration.fundsOrigin}</span>
      </li>
      <li>
        <span className='font-light'>PEP</span>
        <span>{declaration.isPep ? 'Sí' : 'No'}</span>
      </li>
      <li>
        <span className='font-light'>Operaciones internacionales</span>
        <span>
          {declaration.internationalOperations
            ? describeOperations(
                declaration.internationalOperationTypes,
                declaration.otherOperation,
              )
            : 'No'}
        </span>
      </li>
      {declaration.internationalOperations && (
        <>
          <li>
            <span className='font-light'>Países</span>
            <span>{declaration.operationCountries}</span>
          </li>
          <li>
            <span className='font-light'>Monedas</span>
            <span>{declaration.currencies.join(', ')}</span>
          </li>
        </>
      )}
      {showCommercialCommitments && (
        <li>
          <span className='font-light'>Compromisos comerciales</span>
          <span>
            {declaration.commercialCommitmentsAcceptedAt
              ? `Aceptados el ${formatDate(declaration.commercialCommitmentsAcceptedAt)}`
              : 'Sin aceptar'}
          </span>
        </li>
      )}
      <li>
        <span className='font-light'>Tratamiento de datos</span>
        <span>Aceptado el {formatDate(declaration.dataPolicyAcceptedAt)}</span>
      </li>
      <li>
        <span className='font-light'>Comunicaciones de Suminia</span>
        <span>{declaration.marketingConsent ? 'Sí' : 'No'}</span>
      </li>
    </ul>

    {/* Quien esta detras de la empresa. Si el servidor no manda el dato —uno
        anterior a este cambio— no se afirma nada: la seccion no aparece.
        Una fila firmada antes de que se pidieran nacionalidad, criterio y
        PEP muestra lo que trae: la sociedad de la que era accionista. */}
    {declaration.beneficialOwners !== undefined && (
      <>
        <h3 className='order-subhead mt-4'>Beneficiarios finales</h3>
        {declaration.beneficialOwners.length > 0 ? (
          <div className='catalog-table-scroll'>
            <table className='catalog-table'>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Identificación</th>
                  <th>Nacionalidad</th>
                  <th>Criterio</th>
                  <th className='num'>% participación</th>
                  <th>PEP</th>
                </tr>
              </thead>
              <tbody>
                {declaration.beneficialOwners.map((owner, index) => (
                  <tr key={`${owner.idNumber}-${index}`}>
                    <td>{owner.name}</td>
                    <td>
                      {ID_LABEL[owner.idType]} {owner.idNumber}
                    </td>
                    <td>{countryName(owner.nationality) || '—'}</td>
                    <td>
                      {owner.criteria?.length
                        ? owner.criteria.map((criterion) => CRITERION_LABEL[criterion]).join(', ')
                        : owner.companyName
                          ? `Accionista de ${owner.companyName}`
                          : '—'}
                    </td>
                    <td className='num'>
                      {owner.ownership == null
                        ? '—'
                        : `${String(owner.ownership).replace('.', ',')} %`}
                    </td>
                    <td>{owner.isPep === undefined ? '—' : owner.isPep ? 'Sí' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : ownersInDocument ? (
          <p className='font-light mb-0'>
            Se informaron en el documento adjunto Soporte de beneficiarios finales.
          </p>
        ) : (
          <p className='review-missing mb-0'>
            Todavía no hay beneficiarios finales registrados. Se agregan desde la
            declaración.
          </p>
        )}
      </>
    )}
  </Panel>
);

export default DeclarationSummaryPanel;
