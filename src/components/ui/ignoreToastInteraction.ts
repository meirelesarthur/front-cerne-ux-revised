// O toast fica em um Portal fora do Dialog: clicar nele (ex.: no "X" de um erro) contava como "clique fora" e fechava o
// modal aberto, perdendo a edição. Passe em `onInteractOutside` do `Dialog.Root`.
export function ignoreToastInteraction(event: {
  target: EventTarget | null;
  detail?: { originalEvent?: Event };
  preventDefault: () => void;
}) {
  const target = (event.detail?.originalEvent?.target ?? event.target) as Element | null;
  if (target?.closest?.('[data-scope="toast"]')) event.preventDefault();
}
