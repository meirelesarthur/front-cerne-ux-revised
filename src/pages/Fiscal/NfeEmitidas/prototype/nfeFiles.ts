// src/pages/Fiscal/NfeEmitidas/prototype/nfeFiles.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar: na produção, o DANFE, o XML e os comprovantes vêm da API) —
// arquivos da NF-e gerados no navegador a partir da nota gravada (ESP-17, regra 5: comprovante a um clique):
//   - DANFE em HTML (imprimível), com a marca de homologação quando o emissor está em teste (C-09);
//   - XML no leiaute da NF-e (`nfeProc` com `protNFe`), com as mensagens de cada item em `infAdProd` e o
//     complemento em `infCpl`;
//   - comprovante de cada evento (autorização, cancelamento, carta de correção) e da inutilização.
// Funções puras (texto pronto) + o download (`downloadBlob`).
// -----------------------------------------------------------------------------

import { downloadBlob } from '@/utils/downloadBlob';
import { payableDiffers } from '@/utils/nfePayable';

import type { ModuleNfeEmission } from '@/@types/language/module-nfe-emission';

import type {
  NfeDetail,
  NfeEvent,
  NfeFreight,
  NfeResolvedItem,
  NfeVoidRange,
} from '@/pages/Fiscal/prototype/nfeService';

import { dateBr, dateTimeBr, fill, money, quantityBr } from './nfeView';

/** Rótulos que vêm de outros módulos (impostos e marca de homologação). */
export interface NfeFileLabels {
  taxField: Record<string, string>;
  homologation: string;
}

const esc = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const digits = (value: string | null | undefined) => String(value ?? '').replace(/\D/g, '');

const decimal = (value: number, places = 2) => (Number(value) || 0).toFixed(places);

const FREIGHT_CODE: Record<NfeFreight, string> = {
  issuer: '0',
  recipient: '1',
  third_party: '2',
  none: '9',
};

const SCOPE_CODE = { dentro: '1', fora: '2', exterior: '3' } as const;

function taxValue(item: NfeResolvedItem, field: string): string {
  const found = item.taxes.find((t) => t.field === field);
  return found && found.value !== null && found.value !== '' ? String(found.value) : '';
}

const tag = (name: string, value: unknown) =>
  value === '' || value === null || value === undefined ? '' : `<${name}>${esc(value)}</${name}>`;

const PAGE_STYLE =
  'body{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#1f2937;margin:24px}' +
  'h1{font-size:16px;margin:0 0 4px}h2{font-size:13px;margin:16px 0 6px;text-transform:uppercase}' +
  'table{border-collapse:collapse;width:100%}th,td{border:1px solid #9ca3af;padding:4px 6px;text-align:left;vertical-align:top}' +
  'th{background:#f3f4f6;font-size:11px}td.num{text-align:right}.mark{border:2px solid #b45309;color:#b45309;padding:6px 10px;font-weight:bold;margin:8px 0}' +
  '.muted{color:#6b7280}';

function page(title: string, body: string): string {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${PAGE_STYLE}</style></head><body>${body}</body></html>`;
}

type Row = [string, unknown];

function rows(pairs: Row[]): string {
  return `<table>${pairs.map(([label, value]) => `<tr><th>${esc(label)}</th><td>${esc(value)}</td></tr>`).join('')}</table>`;
}

// ---- DANFE ---------------------------------------------------------------------------------------------------------

export function danfeHtml(
  detail: NfeDetail,
  text: ModuleNfeEmission,
  labels: NfeFileLabels
): string {
  const { resolved, authorization } = detail;
  const issuer = resolved.issuer;
  const recipient = resolved.recipient;
  const F = text.fields;
  const X = text.files;
  const homologation = (authorization?.environment ?? issuer?.environment) === 'homologacao';

  const header = [
    `<h1>${esc(X.danfeTitle)}</h1>`,
    homologation ? `<div class="mark">${esc(labels.homologation)}</div>` : '',
    rows([
      [
        F.number,
        authorization
          ? `${authorization.number} · ${fill(text.void.seriesOption, { number: authorization.series })}`
          : (detail.number ?? ''),
      ],
      [F.accessKey, authorization?.access_key ?? ''],
      [
        F.protocol,
        authorization
          ? `${authorization.protocol} · ${dateTimeBr(authorization.authorized_at)}`
          : '',
      ],
      // Campo legal do DANFE: o único lugar da tela, fora da ajuda, com o termo antigo (ESP-07, aceite 1).
      [X.legalNature, resolved.operation?.name ?? ''],
      [F.cfop, resolved.operation_cfop ?? ''],
    ]),
  ].join('');

  const parties = [
    `<h2>${esc(X.issuer)}</h2>`,
    rows([
      [issuer?.legal_name ?? '', issuer?.document ?? ''],
      [F.issuerRegistration, issuer?.state_registration ?? ''],
      ['', [issuer?.city, issuer?.uf].filter(Boolean).join(' — ')],
    ]),
    `<h2>${esc(X.recipient)}</h2>`,
    rows([
      [recipient?.name ?? '', recipient?.document ?? recipient?.country ?? ''],
      [
        F.stateRegistration,
        recipient?.state_registration ?? (recipient?.foreign ? F.foreign : F.notContributor),
      ],
      ['', [recipient?.city, recipient?.uf].filter(Boolean).join(' — ')],
      [F.departureDate, dateBr(detail.draft.departure_date)],
    ]),
  ].join('');

  const items = [
    `<h2>${esc(X.items)}</h2>`,
    '<table><thead><tr>',
    [
      X.code,
      F.product,
      text.details.product.ncm,
      F.cfop,
      labels.taxField.icms_cst ?? 'CST',
      F.quantity,
      F.unitPrice,
      F.itemTotal,
    ]
      .map((h) => `<th>${esc(h)}</th>`)
      .join(''),
    '</tr></thead><tbody>',
    resolved.items
      .map(
        (item) =>
          `<tr><td>${esc(item.product_code)}</td><td>${esc(item.product_name)}</td><td>${esc(item.fiscal.ncm ?? '')}</td>` +
          `<td>${esc(item.cfop.value ?? '')}</td><td>${esc(taxValue(item, 'icms_cst') || taxValue(item, 'icms_csosn'))}</td>` +
          `<td class="num">${esc(`${quantityBr(item.quantity)} ${item.fiscal.tax_unit ?? ''}`.trim())}</td>` +
          `<td class="num">${esc(money(item.unit_price))}</td><td class="num">${esc(money(item.total))}</td></tr>`
      )
      .join(''),
    '</tbody></table>',
  ].join('');

  const totals = [
    `<h2>${esc(X.taxes)}</h2>`,
    rows([
      [text.emission.products, money(resolved.totals.products)],
      [text.emission.icmsBase, money(resolved.totals.icms_base)],
      [text.emission.icms, money(resolved.totals.icms)],
      [text.emission.pis, money(resolved.totals.pis)],
      [text.emission.cofins, money(resolved.totals.cofins)],
      // Notas gravadas antes de 29/12/2026 não têm IPI, IBS e CBS.
      ...(resolved.totals.ipi ? [[text.emission.ipi, money(resolved.totals.ipi)] as Row] : []),
      ...(typeof resolved.totals.ibs === 'number'
        ? [[text.emission.ibs, money(resolved.totals.ibs)] as Row]
        : []),
      ...(typeof resolved.totals.cbs === 'number'
        ? [[text.emission.cbs, money(resolved.totals.cbs)] as Row]
        : []),
      [text.emission.total, money(resolved.totals.total)],
      ...(payableDiffers(resolved.totals.total, resolved.totals.payable)
        ? [[text.payable.amount, money(resolved.totals.payable)] as Row]
        : []),
      [F.freight, text.freight[detail.draft.freight]],
    ]),
  ].join('');

  const messages = complementLines(detail);
  const extra = messages.length
    ? `<h2>${esc(X.messages)}</h2><p>${messages.map(esc).join('<br>')}</p>`
    : '';
  const footer = `<p class="muted">${esc(fill(X.generatedAt, { date: dateTimeBr(new Date().toISOString()) }))}</p>`;

  return page(X.danfeTitle, header + parties + items + totals + extra + footer);
}

/** Mensagens de todos os itens (sem repetir) e o complemento, na ordem da nota. */
export function complementLines(detail: Pick<NfeDetail, 'resolved' | 'draft'>): string[] {
  const lines: string[] = [];
  for (const item of detail.resolved.items) {
    for (const message of item.messages) if (!lines.includes(message)) lines.push(message);
  }
  const complement = detail.draft.complement.trim();
  if (complement) lines.push(complement);
  return lines;
}

// ---- XML ------------------------------------------------------------------------------------------------------------

export function nfeXml(detail: NfeDetail): string {
  const { resolved, authorization } = detail;
  const issuer = resolved.issuer;
  const recipient = resolved.recipient;
  const key = authorization?.access_key ?? '';
  const amb = (authorization?.environment ?? issuer?.environment) === 'homologacao' ? '2' : '1';
  const docTag = (doc: string | null | undefined) => {
    const d = digits(doc);
    if (!d) return '';
    return d.length === 14 ? tag('CNPJ', d) : tag('CPF', d);
  };

  const ide =
    '<ide>' +
    tag('cUF', key.slice(0, 2)) +
    tag('natOp', resolved.operation?.name ?? '') +
    tag('mod', '55') +
    tag('serie', authorization?.series ?? detail.series ?? '') +
    tag('nNF', authorization?.number ?? detail.number ?? '') +
    tag('dhEmi', authorization?.authorized_at ?? detail.updated_at) +
    tag('tpNF', '1') +
    tag('idDest', resolved.scope ? SCOPE_CODE[resolved.scope] : '') +
    tag('tpAmb', amb) +
    tag('finNFe', resolved.operation?.finality ?? '1') +
    '</ide>';

  const emit =
    '<emit>' +
    docTag(issuer?.document) +
    tag('xNome', issuer?.legal_name ?? '') +
    `<enderEmit>${tag('xMun', issuer?.city ?? '')}${tag('UF', issuer?.uf ?? '')}</enderEmit>` +
    tag('IE', digits(issuer?.state_registration)) +
    tag('CRT', issuer?.regime === 'simples' ? '1' : '3') +
    '</emit>';

  const dest =
    '<dest>' +
    (recipient?.foreign ? '<idEstrangeiro/>' : docTag(recipient?.document)) +
    tag('xNome', recipient?.name ?? '') +
    `<enderDest>${tag('xMun', recipient?.city ?? '')}${tag('UF', recipient?.uf ?? '')}${recipient?.foreign ? tag('xPais', recipient.country) : ''}</enderDest>` +
    tag('indIEDest', recipient?.contributor && recipient.state_registration ? '1' : '9') +
    tag('IE', digits(recipient?.state_registration)) +
    tag('email', recipient?.email ?? '') +
    '</dest>';

  const det = resolved.items
    .map((item) => {
      const icmsCode = taxValue(item, 'icms_csosn')
        ? tag('CSOSN', taxValue(item, 'icms_csosn'))
        : tag('CST', taxValue(item, 'icms_cst'));
      return (
        `<det nItem="${item.position}">` +
        '<prod>' +
        tag('cProd', item.product_code) +
        tag('xProd', item.product_name) +
        tag('NCM', digits(item.fiscal.ncm)) +
        tag('CFOP', item.cfop.value ?? '') +
        tag('uCom', item.fiscal.tax_unit ?? '') +
        tag('qCom', decimal(item.quantity, 4)) +
        tag('vUnCom', decimal(item.unit_price, 4)) +
        tag('vProd', decimal(item.total)) +
        '</prod>' +
        '<imposto>' +
        `<ICMS>${tag('orig', item.fiscal.origin ?? '')}${icmsCode}${tag('vBC', decimal(item.amounts.icms_base))}${tag('pICMS', taxValue(item, 'icms_rate'))}${tag('vICMS', decimal(item.amounts.icms))}</ICMS>` +
        `<PIS>${tag('CST', taxValue(item, 'pis_cst'))}${tag('vPIS', decimal(item.amounts.pis))}</PIS>` +
        `<COFINS>${tag('CST', taxValue(item, 'cofins_cst'))}${tag('vCOFINS', decimal(item.amounts.cofins))}</COFINS>` +
        (taxValue(item, 'ipi_cst') ? `<IPI>${tag('CST', taxValue(item, 'ipi_cst'))}</IPI>` : '') +
        '</imposto>' +
        tag('infAdProd', item.messages.join(' ')) +
        '</det>'
      );
    })
    .join('');

  const t = resolved.totals;
  const total = `<total><ICMSTot>${tag('vBC', decimal(t.icms_base))}${tag('vICMS', decimal(t.icms))}${tag('vProd', decimal(t.products))}${tag('vPIS', decimal(t.pis))}${tag('vCOFINS', decimal(t.cofins))}${tag('vNF', decimal(t.total))}</ICMSTot></total>`;
  const transp = `<transp>${tag('modFrete', FREIGHT_CODE[detail.draft.freight])}</transp>`;
  const complement = detail.draft.complement.trim();
  const infAdic = complement ? `<infAdic>${tag('infCpl', complement)}</infAdic>` : '';

  const authEvent = detail.events.find((e) => e.kind === 'authorization');
  const prot = authorization
    ? `<protNFe versao="4.00"><infProt>${tag('tpAmb', amb)}${tag('chNFe', key)}${tag('dhRecbto', authorization.authorized_at)}${tag('nProt', authorization.protocol)}${tag('cStat', authEvent?.sefaz.code ?? '100')}${tag('xMotivo', authEvent?.sefaz.text ?? '')}</infProt></protNFe>`
    : '';

  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">' +
    `<NFe><infNFe Id="NFe${esc(key)}" versao="4.00">${ide}${emit}${dest}${det}${total}${transp}${infAdic}</infNFe></NFe>` +
    prot +
    '</nfeProc>'
  );
}

// ---- comprovantes ---------------------------------------------------------------------------------------------------

export function eventReceiptHtml(
  detail: NfeDetail,
  event: NfeEvent,
  text: ModuleNfeEmission
): string {
  const authorization = detail.authorization;
  const kind =
    event.kind === 'correction' && event.sequence
      ? fill(text.events.correctionNumber, { sequence: event.sequence })
      : text.events.kinds[event.kind];
  const body =
    `<h1>${esc(text.files.receiptTitle)}</h1>` +
    `<h2>${esc(kind)}</h2>` +
    rows([
      [
        text.fields.number,
        authorization
          ? `${authorization.number} · ${fill(text.void.seriesOption, { number: authorization.series })}`
          : '',
      ],
      [text.fields.accessKey, authorization?.access_key ?? ''],
      [text.files.issuer, detail.resolved.issuer?.legal_name ?? ''],
      [text.files.recipient, detail.resolved.recipient?.name ?? ''],
      [text.files.protocol, event.protocol],
      [text.files.at, dateTimeBr(event.at)],
      ['SEFAZ', `${event.sefaz.code} — ${event.sefaz.text}`],
      ...(event.text
        ? ([
            [
              event.kind === 'correction'
                ? text.events.correction.textLabel
                : text.events.cancel.reasonLabel,
              event.text,
            ],
          ] as [string, string][])
        : []),
    ]) +
    `<p class="muted">${esc(fill(text.files.generatedAt, { date: dateTimeBr(new Date().toISOString()) }))}</p>`;
  return page(`${text.files.receiptTitle} — ${kind}`, body);
}

export function voidReceiptHtml(range: NfeVoidRange, text: ModuleNfeEmission): string {
  const body =
    `<h1>${esc(text.files.receiptTitle)}</h1>` +
    `<h2>${esc(text.events.kinds.voiding)}</h2>` +
    rows([
      [text.void.fields.issuer, range.issuer],
      [text.void.fields.series, range.series],
      [text.void.fields.start, range.start],
      [text.void.fields.end, range.end],
      [text.void.fields.justification, range.justification],
      [text.files.protocol, range.protocol],
      [text.files.at, dateTimeBr(range.at)],
      ['SEFAZ', `${range.sefaz.code} — ${range.sefaz.text}`],
    ]) +
    `<p class="muted">${esc(fill(text.files.generatedAt, { date: dateTimeBr(new Date().toISOString()) }))}</p>`;
  return page(`${text.files.receiptTitle} — ${text.events.kinds.voiding}`, body);
}

// ---- download -------------------------------------------------------------------------------------------------------

const html = (content: string) => new Blob([content], { type: 'text/html;charset=utf-8' });

export function downloadDanfe(
  detail: NfeDetail,
  text: ModuleNfeEmission,
  labels: NfeFileLabels
): void {
  downloadBlob(
    html(danfeHtml(detail, text, labels)),
    `DANFE-${detail.authorization?.number ?? detail.number ?? detail.uuid}.html`
  );
}

export function downloadXml(detail: NfeDetail): void {
  const key = detail.authorization?.access_key ?? detail.uuid;
  downloadBlob(
    new Blob([nfeXml(detail)], { type: 'application/xml;charset=utf-8' }),
    `NFe${key}-procNFe.xml`
  );
}

export function downloadEventReceipt(
  detail: NfeDetail,
  event: NfeEvent,
  text: ModuleNfeEmission
): void {
  downloadBlob(
    html(eventReceiptHtml(detail, event, text)),
    `${fill(text.files.receiptFile, { protocol: event.protocol })}.html`
  );
}

export function downloadVoidReceipt(range: NfeVoidRange, text: ModuleNfeEmission): void {
  downloadBlob(
    html(voidReceiptHtml(range, text)),
    `${fill(text.files.receiptFile, { protocol: range.protocol })}.html`
  );
}
