// src/pages/Administrativo/Solicitacao/prototype/QuotationSendDialog.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (Onda 3, reunião de Suprimentos de 01/12/2026) — "Enviar cotação a
// <fornecedor>". Substitui, com o protótipo ligado, o botão WhatsApp e o botão
// "Copiar link" da linha do fornecedor (aba Cotações da Solicitação).
//   - Contatos: o fornecedor e cada vendedor, com telefone e e-mail.
//   - WhatsApp por contato (abre o WhatsApp com a mensagem, como antes, agora com
//     o aviso da senha); sem telefone, sem botão. Ao abrir, registra no histórico.
//   - E-mail: caixas por contato (sem e-mail, travada) e "Enviar e-mail para N
//     contatos" — o mesmo link para todos.
//   - Histórico de envios da cotação: quando, quem, canal e destino.
// Limpeza de 02/12/2026 (o dono pediu menos etiquetas): "Fornecedor"/"Vendedor" e o
// canal do histórico viraram texto (não são situação).
// Regras em `quotationSendContacts.ts` (com teste); rotas em `quotationSendService.ts`.
// -----------------------------------------------------------------------------

import { useMemo, useState } from 'react';

import { Box, Flex, Icon, Spinner, Text, VStack } from '@chakra-ui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FaWhatsapp } from 'react-icons/fa';

import { Button } from '@/components/Button';
import { CustomDialog } from '@/components/CustomDialog';
import { IconButtonTable } from '@/components/IconButtonTable';
import { Checkbox } from '@/components/ui/checkbox';
import { HintIcon } from '@/components/ui/HintIcon';
import { SimpleTable, type SimpleTableColumn, type SimpleTableRow } from '@/components/ui/SimpleTable';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import formatDate from '@/utils/formatDate';
import {
  buildRequestQuotationPublicFormUrl,
  buildRequestQuotationWhatsAppLink,
  type RequestQuotationWhatsAppPurchaseContext,
} from '@/utils/requestQuotationWhatsApp';

import type { RequestQuotationData } from '@/@types/v2/RequestQuotations';

import {
  buildQuotationEmailMessage,
  buildQuotationSendContacts,
  emailRecipientsOf,
  toggleEmailRecipient,
  type QuotationSendContact,
} from './quotationSendContacts';
import {
  getQuotationSendHistory,
  sendQuotation,
  type QuotationSendHistoryEntry,
  type QuotationSendPayload,
} from './quotationSendService';

interface QuotationSendDialogProps {
  isOpen: boolean;
  onClose: () => void;
  quotation: RequestQuotationData | null;
  purchase: RequestQuotationWhatsAppPurchaseContext;
}

const historyKey = (uuid: string | undefined) => ['prototype-quotation-send-history', uuid];

export function QuotationSendDialog({ isOpen, onClose, quotation, purchase }: QuotationSendDialogProps) {
  const { languageGB } = useLanguage();
  const whatsAppText = languageGB.requestQuotations.requestQuotation.whatsApp;
  const text = languageGB.requestQuotations.requestQuotation.send;
  const queryClient = useQueryClient();

  const [selected, setSelected] = useState<string[]>([]);
  const contacts = useMemo(() => buildQuotationSendContacts(quotation?.provider), [quotation]);
  const emailable = contacts.filter((contact) => contact.canEmail);
  const recipients = emailRecipientsOf(contacts, selected);
  const allSelected = emailable.length > 0 && emailable.every((contact) => selected.includes(contact.key));

  const historyQuery = useQuery({
    queryKey: historyKey(quotation?.uuid),
    queryFn: () => getQuotationSendHistory(quotation!.uuid),
    enabled: isOpen && !!quotation,
  });

  const sendMutation = useMutation({
    mutationFn: (payload: QuotationSendPayload) => sendQuotation(quotation!.uuid, payload),
    onSuccess: (history) => queryClient.setQueryData(historyKey(quotation?.uuid), history),
  });

  const formUrl = quotation ? buildRequestQuotationPublicFormUrl(quotation.hash, window.location.origin) : '';

  function handleClose() {
    setSelected([]);
    onClose();
  }

  function toggleAll() {
    setSelected(allSelected ? [] : emailable.map((contact) => contact.key));
  }

  function handleWhatsApp(contact: QuotationSendContact) {
    if (!quotation || !contact.canWhatsApp) return;
    const outcome = buildRequestQuotationWhatsAppLink(
      quotation,
      purchase,
      formUrl,
      whatsAppText,
      { name: contact.name, phone: contact.phone, email: contact.email },
      { passwordNotice: whatsAppText.passwordNotice }
    );
    if (!outcome.ok) {
      toaster.error({ title: whatsAppText.providerMissingError });
      return;
    }
    // Abre antes do registro (o navegador só deixa abrir janela no clique).
    window.open(outcome.url, '_blank', 'noopener,noreferrer');
    sendMutation.mutate(
      { channel: 'whatsapp', recipients: [{ name: contact.name, phone: contact.phone ?? '' }] },
      { onError: () => toaster.error({ title: text.whatsAppLogErrorToast }) }
    );
  }

  function handleSendEmail() {
    if (!quotation || recipients.length === 0) return;
    const { subject, body } = buildQuotationEmailMessage(
      { purchaseCode: purchase.code, formUrl, creatorName: quotation.user?.name ?? null },
      whatsAppText
    );
    const count = recipients.length;
    sendMutation.mutate(
      { channel: 'email', recipients, subject, message: body },
      {
        onSuccess: () => {
          toaster.success({
            title: count === 1 ? text.emailSentToastOne : text.emailSentToast.replace('{count}', String(count)),
          });
          setSelected([]);
        },
        onError: () => toaster.error({ title: text.emailErrorToast }),
      }
    );
  }

  const contactColumns: SimpleTableColumn[] = [
    {
      key: 'select',
      header: (
        <Checkbox
          checked={allSelected}
          onCheckedChange={toggleAll}
          disabled={emailable.length === 0 || sendMutation.isPending}
          aria-label={text.selectAllAriaLabel}
        />
      ),
    },
    { key: 'contact', header: text.columns.contact },
    { key: 'phone', header: text.columns.phone },
    { key: 'email', header: text.columns.email },
    { key: 'whatsApp', header: text.columns.whatsApp, align: 'center' },
  ];

  const muted = (label: string) => (
    <Text as="span" color="fg.muted">
      {label}
    </Text>
  );

  const contactRows: SimpleTableRow[] = contacts.map((contact) => ({
    key: contact.key,
    cells: {
      select: (
        <Checkbox
          checked={selected.includes(contact.key)}
          onCheckedChange={() => setSelected((prev) => toggleEmailRecipient(prev, contact))}
          disabled={!contact.canEmail || sendMutation.isPending}
          aria-label={text.selectEmailAriaLabel.replace('{name}', contact.name)}
        />
      ),
      contact: (
        // Limpeza de 02/12/2026 (menos etiquetas): fornecedor ou vendedor em texto, abaixo do nome.
        <Box minW="180px">
          <Text fontWeight="medium" color="strongText">
            {contact.name}
          </Text>
          <Text fontSize="sm" color="fg.muted">
            {contact.kind === 'provider' ? text.supplierTag : text.sellerTag}
          </Text>
        </Box>
      ),
      phone: contact.phone ? <Text whiteSpace="nowrap">{contact.phone}</Text> : muted(text.noPhone),
      email: contact.email ?? muted(text.noEmail),
      whatsApp: contact.canWhatsApp ? (
        <IconButtonTable
          aria-label={text.whatsAppAriaLabel.replace('{name}', contact.name)}
          mensegerTooltip={text.whatsAppAriaLabel.replace('{name}', contact.name)}
          variant="ghost"
          colorPalette="green"
          onClick={() => handleWhatsApp(contact)}
        >
          <Icon as={FaWhatsapp} />
        </IconButtonTable>
      ) : (
        <Text as="span" color="fg.muted" aria-label={text.whatsAppUnavailable} title={text.whatsAppUnavailable}>
          —
        </Text>
      ),
    },
  }));

  const history = historyQuery.data ?? [];
  const historyColumns: SimpleTableColumn[] = [
    { key: 'when', header: text.historyColumns.when },
    { key: 'who', header: text.historyColumns.who },
    { key: 'channel', header: text.historyColumns.channel },
    { key: 'destination', header: text.historyColumns.destination },
  ];
  const historyRows: SimpleTableRow[] = history.map((entry: QuotationSendHistoryEntry) => ({
    key: entry.uuid,
    cells: {
      when: <Text whiteSpace="nowrap">{formatDate(entry.sent_at, 'dd/MM/yyyy HH:mm')}</Text>,
      who: entry.sent_by?.name ?? '—',
      // Limpeza de 02/12/2026 (menos etiquetas): o canal é texto, não situação.
      channel: <Text whiteSpace="nowrap">{text.channels[entry.channel]}</Text>,
      destination: (
        <Box>
          <Text>{entry.destination}</Text>
          {entry.contact_name !== entry.destination && (
            <Text fontSize="sm" color="fg.muted">
              {entry.contact_name}
            </Text>
          )}
        </Box>
      ),
    },
  }));

  const sendLabel =
    recipients.length === 0
      ? text.sendEmailButtonNone
      : recipients.length === 1
        ? text.sendEmailButtonOne
        : text.sendEmailButton.replace('{count}', String(recipients.length));

  return (
    <CustomDialog
      isOpen={isOpen}
      onClose={handleClose}
      title={text.title.replace('{provider}', quotation?.provider?.name ?? '—')}
      size="form"
      footer={
        <>
          <Button title={text.close} variant="secondary" type="button" onClick={handleClose} />
          <Button
            title={sendLabel}
            action="send"
            type="button"
            onClick={handleSendEmail}
            disabled={recipients.length === 0}
            loading={sendMutation.isPending && sendMutation.variables?.channel === 'email'}
          />
        </>
      }
    >
      <VStack align="stretch" gap={6}>
        <Box>
          {/* 22/12/2026 (varredura de interface): subtítulo e aviso da senha viram dica do título (alta fidelidade). */}
          <Flex align="center" gap={2} mb={2}>
            <Text fontWeight="semibold" color="strongText">
              {text.contactsTitle}
            </Text>
            <HintIcon label={`${text.passwordCallout} ${text.subtitle}`} />
          </Flex>
          {contacts.length === 0 ? (
            <Text color="fg.muted">{text.noContacts}</Text>
          ) : (
            <SimpleTable columns={contactColumns} rows={contactRows} ariaLabel={text.contactsTitle} />
          )}
        </Box>

        <Box>
          <Text fontWeight="semibold" color="strongText" mb={2}>
            {text.historyTitle}
          </Text>
          {historyQuery.isLoading ? (
            <Flex justify="center" py={4}>
              <Spinner size="sm" />
            </Flex>
          ) : historyQuery.isError ? (
            <Text color="fg.muted">{text.historyLoadError}</Text>
          ) : history.length === 0 ? (
            <Text color="fg.muted">{text.historyEmpty}</Text>
          ) : (
            <SimpleTable columns={historyColumns} rows={historyRows} ariaLabel={text.historyTitle} />
          )}
        </Box>
      </VStack>
    </CustomDialog>
  );
}
