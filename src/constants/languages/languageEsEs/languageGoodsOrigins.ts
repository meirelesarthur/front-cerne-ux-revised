// src/constants/languages/languageEsEs/languageGoodsOrigins.ts
// Decisión del dueño del 21/12 ("B") — pantalla "Origen de la mercadería" (como la tabla ORIGEM_MERCADORIA del ERP).
// Misma forma que la fuente pt-BR (`ModuleGoodsOrigins`).
import type { ModuleGoodsOrigins } from '@/@types/language/module-goods-origins';

export const languageGoodsOrigins: ModuleGoodsOrigins = {
  title: 'Origen de la mercadería',
  help: 'Indica si cada origen de la NF-e cuenta como mercadería nacional o importada, como en el ERP. Todavía no entra en el cálculo del ICMS (el ICMS está por ítem).',
  readOnly: 'Puede consultar los orígenes, pero no modificarlos.',
  noAccess: {
    title: 'Sin acceso al origen de la mercadería',
    reason: 'No tiene permiso para consultar esta tabla. Pida acceso a quien administra su cuenta.',
  },
  loading: 'Cargando los orígenes de la mercadería',
  loadError: 'No fue posible cargar los orígenes de la mercadería.',
  retry: 'Intentar de nuevo',
  empty: 'Ningún origen de la mercadería registrado.',
  tableLabel: 'Orígenes de la mercadería',
  columns: {
    code: 'Código',
    description: 'Descripción',
    flag: 'Marca',
    actions: 'Acciones',
  },
  flags: {
    N: 'Nacional',
    I: 'Importado',
  },
  overrideBadge: 'Modificado por la empresa',
  defaultHint: 'Estándar: {flag}',
  actions: {
    edit: 'Modificar',
    editAria: 'Modificar la marca del origen {code}',
    restore: 'Restaurar estándar',
    restoreAria: 'Restaurar el estándar del origen {code}',
    rowActions: 'Acciones del origen {code}',
  },
  dialog: {
    editTitle: 'Modificar la marca del origen {code}',
    restoreTitle: 'Restaurar el estándar del origen {code}',
    flagLabel: 'Marca',
    restoreInfo: 'El origen vuelve a la marca estándar: {flag}.',
    reasonLabel: 'Motivo',
    reasonPlaceholder: '¿Por qué cambia la marca?',
    cancel: 'Cancelar',
    confirmEdit: 'Guardar',
    confirmRestore: 'Restaurar estándar',
  },
  toast: {
    saved: 'Marca del origen {code} guardada.',
    restored: 'Estándar del origen {code} restaurado.',
  },
  errors: {
    reasonRequired: 'Informe el motivo del cambio.',
    notFound: 'Este origen ya no existe. Actualice la lista.',
    flagInvalid: 'Elija Nacional o Importado.',
    forbidden: 'No tiene permiso para este cambio.',
    generic: 'No fue posible guardar. Intente de nuevo.',
  },
};
