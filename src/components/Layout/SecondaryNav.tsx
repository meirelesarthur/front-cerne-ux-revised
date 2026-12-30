// src/components/Layout/SecondaryNav.tsx
// Painel secundário de navegação (o "meio" dos 3 painéis) do GB Cerne, fiel a
// `MCPs/cerne/src/components/layout/SecondaryNav.tsx`. Só é renderizado pelo
// DashboardLayout quando o módulo ativo tem `groups` ou `flatItems`.
//
// Diferença estrutural em relação ao cerne: lá o item ativo é state local
// (activeItemId); aqui navegamos de verdade via React Router — o "ativo" é
// derivado comparando `item.path` com `location.pathname`.

import { useLayoutEffect, useState } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";

import { Icon as GbIcon } from "@/components/ui/Icon";
import { useLocation, useNavigate } from "react-router-dom";

import { Tooltip } from "@/components/ui/tooltip";
import {
  getGroupHubPath,
  type NavGroup,
  type NavModule,
  type NavSubItem,
} from "@/config/v2/navigationTree";
import { useFavorites } from "@/hooks/useFavorites";
import { useLanguage } from "@/hooks/useLanguage";

// Larguras do painel secundário (fonte única — full 224px / icon-only 56px,
// espelha SIDEBAR_W_FULL/SIDEBAR_W_ICON do NavRail).
export const SECONDARY_W_FULL = "224px";
export const SECONDARY_W_ICON = "56px";

/**
 * Rótulo de item do menu (22/12/2026, refino R3): a linha é de 36px sem folga (regra do DS), então o nome continua em
 * uma linha com "…"; quando ele NÃO cabe (ex.: "Classificação do destinatário"), o nome completo aparece em tooltip à
 * direita. Nomes que cabem não ganham tooltip. O texto inteiro segue no DOM (leitor de tela lê o nome completo).
 */
function NavLabel({ children }: { children: string }) {
  // Ref por estado: ligar/desligar o tooltip remonta o <span>, e a medição segue o elemento novo.
  const [el, setEl] = useState<HTMLSpanElement | null>(null);
  const [truncated, setTruncated] = useState(false);
  useLayoutEffect(() => {
    if (!el) return undefined;
    const measure = () => setTruncated(el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [el, children]);
  return (
    <Tooltip content={children} positioning={{ placement: "right" }} disabled={!truncated} openDelay={300}>
      <Text ref={setEl} as="span" textAlign="left" lineClamp="1" fontSize="inherit" fontWeight="inherit">
        {children}
      </Text>
    </Tooltip>
  );
}

// Resolve, dentre TODAS as folhas do módulo (flatItems + itens de grupo +
// filhos), o path mais específico que casa com a rota atual.
//
// Correção de causa raiz (UT-000013 / Nova CTe, rejeição AF item b): antes,
// cada item testava prefixo de forma isolada
// (`pathname.startsWith(item.path + "/")`), então uma rota-irmã cujo path é
// prefixo textual de outra folha (ex.: "/fiscal/ctes" é prefixo de
// "/fiscal/ctes/create") marcava as DUAS folhas como ativas ao mesmo tempo —
// "Lista de CTe" ficava destacada junto com "Nova CTe". Escolhendo o path
// mais longo (mais específico) dentre os candidatos que casam, só uma folha
// fica ativa por vez, preservando o match de sub-rotas não listadas na
// árvore (ex.: "/fiscal/ctes/123" continua ativando "Lista de CTe", pois
// nenhuma outra folha do módulo é mais específica para essa rota).
function collectLeafPaths(module: NavModule): string[] {
  const paths: string[] = [];
  const pushItem = (item: NavSubItem) => {
    paths.push(item.path);
    item.children?.forEach((child) => paths.push(child.path));
  };
  module.flatItems?.forEach(pushItem);
  module.groups?.forEach((group) => group.items.forEach(pushItem));
  return paths;
}

function resolveActivePath(module: NavModule, pathname: string): string {
  const candidates = collectLeafPaths(module).filter(
    (path) => pathname === path || pathname.startsWith(path + '/')
  );
  if (candidates.length === 0) return pathname;
  return candidates.reduce((best, path) => (path.length > best.length ? path : best));
}

/** A rota atual é a central do grupo (própria ou genérica `/central/<id>`). */
export function isHubActive(group: NavGroup, pathname: string): boolean {
  return pathname === getGroupHubPath(group);
}

function isItemActive(item: NavSubItem, activePath: string): boolean {
  if (activePath === item.path) return true;
  return !!item.children?.some((c) => activePath === c.path);
}


function NavItemButton({
  item,
  active,
  activePath,
  onNavigate,
}: {
  item: NavSubItem;
  active: boolean;
  activePath: string;
  onNavigate: (path: string) => void;
}) {
  const { languageGB } = useLanguage();
  const { isFavorite, toggleFavorite } = useFavorites();
  const hasChildren = !!item.children && item.children.length > 0;
  const hasActiveChild = hasChildren && item.children!.some((c) => c.path === activePath);
  const [expanded, setExpanded] = useState(hasActiveChild);
  const favorited = !hasChildren && isFavorite(item.path);

  const handleClick = () => {
    if (hasChildren) {
      setExpanded((prev) => !prev);
    } else {
      onNavigate(item.path);
    }
  };

  const itemLabel = languageGB.sidebar.navigation[item.id] ?? item.label;

  return (
    <Box>
      <Flex
        as="button"
        data-tour={`nav-${item.id}`}
        className="group"
        onClick={handleClick}
        w="100%"
        align="center"
        justify="space-between"
        h="36px"
        pl={1}
        pr={2.5}
        borderRadius="md"
        fontSize="base"
        fontWeight={active && !hasChildren ? "semibold" : "normal"}
        color={active && !hasChildren ? "sidebarItemActiveText" : "sidebarTextColor"}
        bg={active && !hasChildren ? "sidebarItemActiveBG" : "transparent"}
        _hover={{
          bg: active && !hasChildren ? "sidebarItemActiveBG" : "sidebarItemHoverBG",
          color: active && !hasChildren ? "sidebarItemActiveText" : "sidebarTextHover",
        }}
        transition="background-color 0.12s ease, color 0.12s ease"
      >
        <Flex align="center" gap={2} minW={0}>
          {item.icon && (
            <Box
              as="span"
              display="flex"
              flexShrink={0}
              color={active && !hasChildren ? "sidebarItemActiveText" : "sidebarSubtitleColor"}
            >
              <GbIcon name={item.icon} size={14} />
            </Box>
          )}
          <NavLabel>{itemLabel}</NavLabel>
        </Flex>
        <Flex align="center" gap={1} flexShrink={0} ml={1}>
          {/* Favoritar (GAP-BE-023): só itens-folha; visível ao passar o mouse
              ou quando já favoritado. span clicável (não <button> aninhado). */}
          {!hasChildren && (
            <Box
              as="span"
              role="button"
              aria-label={
                favorited
                  ? languageGB.defaltStrings.removeFavorite
                  : languageGB.defaltStrings.addFavorite
              }
              display="flex"
              color={favorited ? "#f0b429" : "sidebarSubtitleColor"}
              opacity={favorited ? 1 : 0}
              _groupHover={{ opacity: 1 }}
              _hover={{ transform: "scale(1.2)" }}
              transition="opacity 0.12s ease, transform 0.12s ease"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                toggleFavorite(item.path);
              }}
            >
              <GbIcon name="star" size={12} filled={favorited} />
            </Box>
          )}
          {hasChildren && (
            // Chevron padronizado (Ajustes Globais): fechado `>` (rotate 0) /
            // aberto `v` (rotate 90deg) — ícone único que rotaciona.
            <Box
              as="span"
              display="flex"
              flexShrink={0}
              color="sidebarSubtitleColor"
              transform={expanded ? "rotate(90deg)" : "rotate(0deg)"}
              transition="transform 0.15s ease"
            >
              <GbIcon name="chevron-right" size={10} />
            </Box>
          )}
        </Flex>
      </Flex>
      {expanded && hasChildren && (
        <Box pb={0.5}>
          {item.children!.map((child) => {
            const childActive = child.path === activePath;
            const childLabel = languageGB.sidebar.navigation[child.id] ?? child.label;
            return (
              <Flex
                as="button"
                key={child.id}
                onClick={() => onNavigate(child.path)}
                w="100%"
                align="center"
                gap={2}
                h="36px"
                pl={4}
                pr={2.5}
                borderRadius="md"
                fontSize="base"
                fontWeight={childActive ? "semibold" : "normal"}
                color={childActive ? "sidebarItemActiveText" : "sidebarTextColor"}
                bg={childActive ? "sidebarItemActiveBG" : "transparent"}
                _hover={{
                  bg: childActive ? "sidebarItemActiveBG" : "sidebarItemHoverBG",
                  color: childActive ? "sidebarItemActiveText" : "sidebarTextHover",
                }}
                transition="background-color 0.12s ease, color 0.12s ease"
              >
                {child.icon && (
                  <Box
                    as="span"
                    display="flex"
                    flexShrink={0}
                    color={childActive ? "sidebarItemActiveText" : "sidebarSubtitleColor"}
                  >
                    <GbIcon name={child.icon} size={13} />
                  </Box>
                )}
                <NavLabel>{childLabel}</NavLabel>
              </Flex>
            );
          })}
        </Box>
      )}
    </Box>
  );
}

/** Chave do `localStorage` com o aberto/fechado de cada seção do menu (`{ [idDaSeção]: boolean }`). */
export const MENU_SECTIONS_STORAGE_KEY = "gb-cerne:menu-sections";

// Lembrar a seção é conveniência: sem `localStorage` (modo privado, valor corrompido) ela só volta fechada.
function readOpenSections(): Record<string, boolean> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(MENU_SECTIONS_STORAGE_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function writeOpenSection(id: string, open: boolean) {
  try {
    window.localStorage.setItem(MENU_SECTIONS_STORAGE_KEY, JSON.stringify({ ...readOpenSections(), [id]: open }));
  } catch {
    // sem armazenamento: o estado vale só enquanto o menu estiver montado
  }
}

// Parte o grupo em blocos seguidos da mesma seção (`section` ausente = telas sem linha-título).
function splitSections(items: NavSubItem[]) {
  const blocks: { section: NavSubItem["section"]; items: NavSubItem[] }[] = [];
  items.forEach((item) => {
    const last = blocks[blocks.length - 1];
    if (last && last.section?.id === item.section?.id) last.items.push(item);
    else blocks.push({ section: item.section, items: [item] });
  });
  return blocks;
}

/**
 * Seção com linha-título (`sections` do arranjo), como no front oficial (decisão do dono, 23/12/2026): tem o visual de
 * um item do grupo, recolhe e expande as telas e começa fechada. Com a tela atual dentro dela fica aberta (o item ativo
 * nunca se esconde), e a preferência guardada não muda por isso.
 */
function NavTitledSection({
  section,
  items,
  activePath,
  onNavigate,
}: {
  section: NonNullable<NavSubItem["section"]>;
  items: NavSubItem[];
  activePath: string;
  onNavigate: (path: string) => void;
}) {
  const { languageGB } = useLanguage();
  const [chosenOpen, setChosenOpen] = useState(() => readOpenSections()[section.id] === true);
  const holdsActive = items.some((item) => isItemActive(item, activePath));
  const open = holdsActive || chosenOpen;

  const toggle = () => {
    if (holdsActive) return;
    setChosenOpen(!open);
    writeOpenSection(section.id, !open);
  };

  return (
    <>
      <Flex
        as="button"
        data-tour={`nav-${section.id}`}
        onClick={toggle}
        aria-expanded={open}
        aria-disabled={holdsActive || undefined}
        w="100%"
        align="center"
        justify="space-between"
        h="36px"
        pl={1}
        pr={2.5}
        borderRadius="md"
        fontSize="base"
        color="sidebarTextColor"
        cursor={holdsActive ? "default" : "pointer"}
        _hover={{
          bg: holdsActive ? "transparent" : "sidebarItemHoverBG",
          color: holdsActive ? "sidebarTextColor" : "sidebarTextHover",
        }}
        transition="background-color 0.12s ease, color 0.12s ease"
      >
        <Flex align="center" gap={2} minW={0}>
          <Box as="span" display="flex" flexShrink={0} color="sidebarSubtitleColor">
            <GbIcon name="settings-sliders" size={14} />
          </Box>
          <NavLabel>{languageGB.sidebar.navigation[section.id] ?? section.label}</NavLabel>
        </Flex>
        <Box
          as="span"
          display="flex"
          flexShrink={0}
          ml={1}
          color="sidebarSubtitleColor"
          transform={open ? "rotate(90deg)" : "rotate(0deg)"}
          transition="transform 0.15s ease"
        >
          <GbIcon name="chevron-right" size={10} />
        </Box>
      </Flex>
      {open && (
        <Box pl={4}>
          {items.map((item) => (
            <NavItemButton
              key={item.id}
              item={item}
              active={isItemActive(item, activePath)}
              activePath={activePath}
              onNavigate={onNavigate}
            />
          ))}
        </Box>
      )}
    </>
  );
}

function NavGroupSection({
  group,
  open,
  activePath,
  hubActive,
  onToggle,
  onOpenHub,
  onNavigate,
}: {
  group: NavGroup;
  open: boolean;
  activePath: string;
  /** A rota atual é a central deste grupo. */
  hubActive: boolean;
  onToggle: () => void;
  /** Clique no rótulo: abre a central do grupo (cards dos itens). */
  onOpenHub: () => void;
  onNavigate: (path: string) => void;
}) {
  const { languageGB } = useLanguage();
  const groupLabel = languageGB.sidebar.navigation[group.id] ?? group.label;
  const hubText = languageGB.sidebar.groupHub;
  return (
    <Box mb={1}>
      {/* Rótulo e chevron são dois botões: o rótulo abre a central do grupo
          (e expande os itens); o chevron só expande ou recolhe. */}
      <Flex
        w="100%"
        align="center"
        fontSize="11px" // DS: t.font.size['2xs'] nos rótulos de grupo
        fontWeight={hubActive ? "semibold" : "medium"}
        color={hubActive ? "sidebarItemActiveText" : "sidebarSubtitleColor"}
        letterSpacing="0.5px"
        textTransform="uppercase"
        borderRadius="md"
        bg={hubActive ? "sidebarItemActiveBG" : "transparent"}
        _hover={{ bg: hubActive ? "sidebarItemActiveBG" : "sidebarItemHoverBG" }}
        transition="background-color 0.1s ease"
      >
        <Flex
          as="button"
          onClick={onOpenHub}
          aria-label={hubText.openHub.replace("{group}", groupLabel)}
          aria-current={hubActive ? "page" : undefined}
          flex="1"
          minW={0}
          align="center"
          py={1.5}
          pl={1}
          pr={1}
          borderRadius="md"
          color="inherit"
          // <button> não herda tipografia do pai: repete a do rótulo de grupo.
          fontSize="inherit"
          fontWeight="inherit"
          letterSpacing="inherit"
          textTransform="uppercase"
          _hover={{ color: hubActive ? "sidebarItemActiveText" : "sidebarTextHover" }}
        >
          <Text as="span" flex="1" textAlign="left" lineClamp="1" fontSize="inherit" fontWeight="inherit" letterSpacing="inherit">
            {groupLabel}
          </Text>
        </Flex>
        {/* Chevron padronizado (Ajustes Globais): fechado `>` (rotate 0) /
            aberto `v` (rotate 90deg) — ícone único que rotaciona. */}
        <Flex
          as="button"
          onClick={onToggle}
          aria-label={hubText.toggleGroup.replace("{group}", groupLabel)}
          aria-expanded={open}
          align="center"
          justify="center"
          flexShrink={0}
          w="24px"
          h="24px"
          mr={1}
          borderRadius="md"
          color="inherit"
          _hover={{ color: "sidebarTextHover" }}
        >
          <Box
            as="span"
            display="flex"
            transform={open ? "rotate(90deg)" : "rotate(0deg)"}
            transition="transform 0.15s ease"
          >
            <GbIcon name="chevron-right" size={11} />
          </Box>
        </Flex>
      </Flex>

      {open && (
        // 2º nível colado à lateral (sem padding-left); itens de 36px sem folga entre si — passo de 36px,
        // igual ao menu do DS (pedido do dono).
        <Flex direction="column" gap={0} pb={2}>
          {splitSections(group.items).map(({ section, items }) =>
            section ? (
              <NavTitledSection key={section.id} section={section} items={items} activePath={activePath} onNavigate={onNavigate} />
            ) : (
              items.map((item) => (
                <NavItemButton
                  key={item.id}
                  item={item}
                  active={isItemActive(item, activePath)}
                  activePath={activePath}
                  onNavigate={onNavigate}
                />
              ))
            ),
          )}
        </Flex>
      )}
    </Box>
  );
}

// Achata os itens de TELA (folha) do módulo numa lista única — IGNORA
// agrupadores (só o rótulo dos grupos existe visualmente no modo full; no
// rail colapsado não há espaço para cabeçalho de grupo).
function collectAllItems(module: NavModule): NavSubItem[] {
  return [
    ...(module.flatItems ?? []),
    ...(module.groups?.flatMap((g) => g.items) ?? []),
  ];
}

function CollapsedIconList({
  module,
  activePath,
  onNavigate,
}: {
  module: NavModule;
  activePath: string;
  onNavigate: (path: string) => void;
}) {
  const { languageGB } = useLanguage();
  const items = collectAllItems(module);

  return (
    <Flex direction="column" align="center" gap={1}>
      {items.map((item) => {
        const active = isItemActive(item, activePath);
        const itemLabel = languageGB.sidebar.navigation[item.id] ?? item.label;
        return (
          <Tooltip key={item.id} content={itemLabel} positioning={{ placement: "right" }}>
            <Flex
              as="button"
              onClick={() => onNavigate(item.path)}
              align="center"
              justify="center"
              w="36px"
              h="36px"
              borderRadius="md"
              aria-label={itemLabel}
              color={active ? "sidebarItemActiveText" : "sidebarTextColor"}
              bg={active ? "sidebarItemActiveBG" : "transparent"}
              _hover={{
                bg: active ? "sidebarItemActiveBG" : "sidebarItemHoverBG",
                color: active ? "sidebarItemActiveText" : "sidebarTextHover",
              }}
              transition="background-color 0.12s ease, color 0.12s ease"
            >
              <GbIcon name={item.icon ?? "circle"} size={16} />
            </Flex>
          </Tooltip>
        );
      })}
    </Flex>
  );
}

interface SecondaryNavProps {
  module: NavModule;
}

export function SecondaryNav({ module }: SecondaryNavProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { languageGB } = useLanguage();
  // `activePath` resolve a folha mais específica do módulo que casa com a
  // rota atual (ver `resolveActivePath`) — é isso, e não `location.pathname`
  // cru, que deve alimentar toda comparação de "item ativo" abaixo.
  const activePath = resolveActivePath(module, location.pathname);

  // Accordion: só um grupo aberto por vez — abrir um fecha o anterior.
  // Estado interno do componente (não é prop pública); preserva o
  // comportamento de abrir automaticamente o grupo do item ativo.
  const [openGroupId, setOpenGroupId] = useState<string | null>(() => {
    const activeGroup = module.groups?.find(
      (g) =>
        isHubActive(g, location.pathname) ||
        g.items.some((i) => isItemActive(i, activePath))
    );
    return activeGroup?.id ?? null;
  });

  const openHub = (group: NavGroup) => {
    setOpenGroupId(group.id);
    navigate(getGroupHubPath(group));
  };

  // Rail colapsável (icon-only) — estado LOCAL, independente do `navCollapsed`
  // do NavRail (sidebar primária). Sem persistência: sempre reabre full ao
  // trocar de módulo/sessão.
  const [collapsed, setCollapsed] = useState(false);

  const toggleGroup = (id: string) => {
    setOpenGroupId((prev) => (prev === id ? null : id));
  };

  const toggleLabel = collapsed
    ? languageGB.common.navRail.expandSecondaryMenu
    : languageGB.common.navRail.collapseSecondaryMenu;

  return (
    <Box
      h="100%"
      w={collapsed ? SECONDARY_W_ICON : SECONDARY_W_FULL}
      minW={collapsed ? SECONDARY_W_ICON : SECONDARY_W_FULL}
      bg="cardBG"
      borderRadius="xl"
      display="flex"
      flexDirection="column"
      overflow="hidden"
      flexShrink={0}
      transition="width 0.2s ease, min-width 0.2s ease"
    >
      <Box
        className="nav-scroll"
        flex="1"
        minH={0}
        overflowY="auto"
        p={2}
        css={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          "&::-webkit-scrollbar": {
            display: "none",
          },
        }}
      >
        {collapsed ? (
          <CollapsedIconList module={module} activePath={activePath} onNavigate={navigate} />
        ) : module.flatItems ? (
          <Box>
            {module.flatItems.map((item) => (
              <NavItemButton
                key={item.id}
                item={item}
                active={isItemActive(item, activePath)}
                activePath={activePath}
                onNavigate={navigate}
              />
            ))}
          </Box>
        ) : (
          module.groups?.map((group) => (
            <NavGroupSection
              key={group.id}
              group={group}
              open={openGroupId === group.id}
              activePath={activePath}
              hubActive={isHubActive(group, location.pathname)}
              onToggle={() => toggleGroup(group.id)}
              onOpenHub={() => openHub(group)}
              onNavigate={navigate}
            />
          ))
        )}
      </Box>

      {/* Rodapé: alterna o rail entre full (224px) e icon-only (56px). */}
      <Flex
        justify={collapsed ? "center" : "flex-end"}
        px={2}
        py={1.5}
        flexShrink={0}
      >
        <Tooltip content={toggleLabel} positioning={{ placement: "right" }}>
          <Flex
            as="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={toggleLabel}
            align="center"
            justify="center"
            w="24px"
            h="24px"
            borderRadius="full"
            borderWidth="1px"
            borderColor="sidebarBorder"
            bg="cardBG"
            color="sidebarSubtitleColor"
            flexShrink={0}
            _hover={{ bg: "sidebarItemHoverBG", color: "sidebarTextHover" }}
            transition="background-color 0.12s ease, color 0.12s ease"
          >
            <GbIcon name={collapsed ? "chevron-right" : "chevron-left"} size={14} />
          </Flex>
        </Tooltip>
      </Flex>
    </Box>
  );
}

export default SecondaryNav;
