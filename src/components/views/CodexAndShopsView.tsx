import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Package,
  RotateCcw,
  Search,
  ShoppingBag,
  Wrench,
} from 'lucide-react';
import {
  CUSTOMIZE_RECIPES,
  OAKA_INVESTMENT_TIERS,
  TOWN_SHOPS,
} from '../../data/arenaAndSuperbosses';
import {
  AUTO_ABILITIES,
  EQUIPMENT_PRICE_FORMULA,
} from '../../data/autoAbilities';
import { BESTIARY_META } from '../../data/bestiaryMeta';
import {
  CELESTIAL_WEAPONS,
  getCrestName,
  getSigilName,
} from '../../data/celestialsAndAeons';
import { ITEMS_META } from '../../data/itemsMeta';
import { useTargetHighlight } from '../../hooks/useTargetHighlight';
import { registerExtraSearchDocuments } from '../../lib/search';
import type {
  BestiaryEntry,
  ItemCategory,
  ItemEncyclopediaEntry,
  NamingPlatform,
  NavigationTarget,
  PilgrimageAct,
} from '../../types/guide';
import { SpoilerText } from '../SpoilerText';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { RecoveryBadge } from '../ui/RecoveryBadge';

export interface CodexAndShopsViewProps {
  checked: Record<string, boolean>;
  onToggleChecked: (id: string, value?: boolean) => void;
  namingPlatform: NamingPlatform;
  spoilerSafe: boolean;
  onNavigate: (target: NavigationTarget) => void;
  targetId?: string;
  subTab?: string;
  searchQuery?: string;
  navNonce?: number;
}

type CodexTab = 'bestiary' | 'items' | 'customize' | 'shops';
type BestiaryFilter =
  | 'all'
  | 'normal'
  | 'capturable'
  | 'boss'
  | 'arena'
  | 'dark-aeon'
  | 'superboss'
  | 'bribe';
type ItemFilter = 'all' | ItemCategory | 'missable';
type CustomizeSlotFilter = 'all' | 'armor' | 'weapon';
type CustomizePriorityFilter = 'all' | 'essential' | 'meta' | 'utility';

const PAGE_SIZE = 60;

const SPOILER_BOSS_CHIP_LABELS: Readonly<
  Record<string, { readonly safe: string; readonly full: string }>
> = {
  'boss-seymour-anima': {
    safe: 'Macalania Temple Boss',
    full: 'Seymour & Anima',
  },
  'boss-seymour-natus': {
    safe: 'Bevelle Highbridge Boss',
    full: 'Seymour Natus',
  },
  'boss-seymour-flux': {
    safe: 'Mt. Gagazet Summit Boss',
    full: 'Seymour Flux',
  },
  'boss-yunalesca': {
    safe: 'Zanarkand Sanctuary Guardian',
    full: 'Yunalesca',
  },
  'boss-seymour-omnis': {
    safe: 'Sea of Sorrow Guardian',
    full: 'Seymour Omnis',
  },
  'boss-braskas-final-aeon': {
    safe: 'Tower of the Dead Climax Boss',
    full: 'Braska’s Final Aeon',
  },
  'boss-yu-yevon': {
    safe: 'Final Sanctuary Core',
    full: 'Yu Yevon',
  },
};

const CREST_BY_CHECK_ID = new Map(
  CELESTIAL_WEAPONS.map((w) => [w.crestCheckId, w]),
);
const SIGIL_BY_CHECK_ID = new Map(
  CELESTIAL_WEAPONS.map((w) => [w.sigilCheckId, w]),
);

function normalizeSubTab(raw?: string): CodexTab {
  if (raw === 'items') return 'items';
  if (raw === 'customize') return 'customize';
  if (raw === 'shops') return 'shops';
  return 'bestiary';
}

export function CodexAndShopsView({
  checked,
  onToggleChecked,
  namingPlatform,
  spoilerSafe,
  onNavigate,
  targetId,
  subTab,
  searchQuery,
  navNonce,
}: CodexAndShopsViewProps) {
  const [activeTab, setActiveTab] = useState<CodexTab>(() =>
    normalizeSubTab(subTab),
  );

  // Pure lazy Bestiary state (0 B cold-load!)
  const [bestiary, setBestiary] = useState<readonly BestiaryEntry[] | null>(
    null,
  );
  const [bestiaryLoading, setBestiaryLoading] = useState(false);
  const [bestiaryError, setBestiaryError] = useState(false);
  const [bestiaryReloadNonce, setBestiaryReloadNonce] = useState(0);
  const [bestiaryFilter, setBestiaryFilter] = useState<BestiaryFilter>('all');
  const [bestiaryAct, setBestiaryAct] = useState<'all' | PilgrimageAct>('all');
  const [bestiaryQuery, setBestiaryQuery] = useState('');
  const [bestiaryPage, setBestiaryPage] = useState(1);

  // Pure lazy Items state (0 B cold-load!)
  const [items, setItems] = useState<readonly ItemEncyclopediaEntry[] | null>(
    null,
  );
  const [itemsLoading, setItemsLoading] = useState(false);
  const [itemsError, setItemsError] = useState(false);
  const [itemsReloadNonce, setItemsReloadNonce] = useState(0);
  const [itemFilter, setItemFilter] = useState<ItemFilter>('all');
  const [itemQuery, setItemQuery] = useState('');
  const [itemPage, setItemPage] = useState(1);

  // Customize filters
  const [custMode, setCustMode] = useState<'curated' | 'all-127'>('curated');
  const [custSlot, setCustSlot] = useState<CustomizeSlotFilter>('all');
  const [custPriority, setCustPriority] =
    useState<CustomizePriorityFilter>('all');
  const [custQuery, setCustQuery] = useState('');

  const handledBestiaryJumpRef = useRef<number | undefined>(undefined);
  const handledItemJumpRef = useRef<number | undefined>(undefined);
  const tabBaseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const tabs: readonly { readonly id: CodexTab; readonly label: string }[] = [
    { id: 'bestiary', label: `Bestiary (${BESTIARY_META.totalEntries})` },
    { id: 'items', label: `Items & Key Items (${ITEMS_META.totalEntries})` },
    { id: 'customize', label: `Customize (${AUTO_ABILITIES.length} Auto-Abilities)` },
    { id: 'shops', label: `Spira Shops (${TOWN_SHOPS.length})` },
  ];


  // Dynamic import Bestiary ONLY when Bestiary tab is active
  useEffect(() => {
    if (activeTab !== 'bestiary' || bestiary !== null) return;
    let cancelled = false;
    setBestiaryLoading(true);
    setBestiaryError(false);
    void import('../../data/bestiaryEncyclopedia')
      .then((mod) => {
        mod.registerBestiarySearchDocuments(registerExtraSearchDocuments);
        if (!cancelled) {
          setBestiary(mod.BESTIARY_ENCYCLOPEDIA);
          setBestiaryLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBestiaryError(true);
          setBestiaryLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, bestiary, bestiaryReloadNonce]);

  // Dynamic import Items ONLY when Items tab is active
  useEffect(() => {
    if (activeTab !== 'items' || items !== null) return;
    let cancelled = false;
    setItemsLoading(true);
    setItemsError(false);
    void import('../../data/itemsEncyclopedia')
      .then((mod) => {
        mod.registerItemSearchDocuments(registerExtraSearchDocuments);
        if (!cancelled) {
          setItems(mod.ITEMS_ENCYCLOPEDIA);
          setItemsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setItemsError(true);
          setItemsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, items, itemsReloadNonce]);

  // Handle deep-link navigation, mode sync & filter reset in one atomic effect (P1-2)
  useEffect(() => {
    if (subTab) {
      setActiveTab(normalizeSubTab(subTab));
    }
    if (targetId) {
      if (AUTO_ABILITIES.some((a) => a.id === targetId)) {
        setCustMode('all-127');
      } else if (CUSTOMIZE_RECIPES.some((r) => r.id === targetId)) {
        setCustMode('curated');
      }
    }
    if (targetId || searchQuery) {
      setBestiaryFilter('all');
      setBestiaryAct('all');
      setBestiaryQuery(subTab === 'bestiary' && searchQuery ? searchQuery : '');
      setBestiaryPage(1);
      setItemFilter('all');
      setItemQuery(subTab === 'items' && searchQuery ? searchQuery : '');
      setItemPage(1);
      setCustSlot('all');
      setCustPriority('all');
      setCustQuery('');
    }
  }, [subTab, targetId, searchQuery, navNonce]);

  function handleSelectTab(next: CodexTab) {
    setActiveTab(next);
    setBestiaryFilter('all');
    setBestiaryAct('all');
    setBestiaryQuery('');
    setBestiaryPage(1);
    setItemFilter('all');
    setItemQuery('');
    setItemPage(1);
    setCustSlot('all');
    setCustPriority('all');
    setCustQuery('');
  }

  function handleTabKeyDown(
    e: KeyboardEvent<HTMLButtonElement>,
    idx: number,
  ) {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = tabs.length - 1;
    }
    if (nextIdx === null) return;
    e.preventDefault();
    const target = tabs[nextIdx];
    if (target) {
      handleSelectTab(target.id);
      tabRefs.current[nextIdx]?.focus();
    }
  }

  // Filtered Bestiary + Bounded 60/page pagination
  const filteredBestiary = useMemo(() => {
    if (!bestiary) return [];
    const q = bestiaryQuery.trim().toLowerCase();
    return bestiary.filter((e) => {
      if (bestiaryFilter === 'normal' && e.category !== 'normal') return false;
      if (bestiaryFilter === 'capturable' && !e.captureRegion) return false;
      if (bestiaryFilter === 'boss' && e.category !== 'boss') return false;
      if (bestiaryFilter === 'arena' && e.category !== 'arena') return false;
      if (bestiaryFilter === 'dark-aeon' && e.category !== 'dark-aeon') {
        return false;
      }
      if (bestiaryFilter === 'superboss' && e.category !== 'superboss') {
        return false;
      }
      if (bestiaryFilter === 'bribe' && !e.bribe) return false;
      if (bestiaryAct !== 'all' && e.act !== bestiaryAct) return false;
      if (!q) return true;
      const displayName = spoilerSafe ? (e.spoilerSafeName ?? e.name) : e.name;
      const displayTactics = spoilerSafe
        ? (e.spoilerSafeTactics ?? e.tactics ?? '')
        : (e.tactics ?? '');
      return [
        displayName,
        e.region,
        e.locations.join(' '),
        e.captureRegion ?? '',
        e.weaknesses ?? '',
        e.steal ?? '',
        e.bribe ?? '',
        e.drop ?? '',
        e.ronsoRage ?? '',
        displayTactics,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [bestiary, bestiaryFilter, bestiaryAct, bestiaryQuery, spoilerSafe]);

  const bestiaryTotalPages = Math.max(
    1,
    Math.ceil(filteredBestiary.length / PAGE_SIZE),
  );
  const safeBestiaryPage = Math.min(bestiaryPage, bestiaryTotalPages);

  useEffect(() => {
    if (activeTab !== 'bestiary' || !targetId || !bestiary) return;
    if (handledBestiaryJumpRef.current === navNonce) return;
    if (
      bestiaryFilter !== 'all' ||
      bestiaryAct !== 'all' ||
      bestiaryQuery !== ''
    ) {
      return;
    }
    const idx = filteredBestiary.findIndex((e) => e.id === targetId);
    handledBestiaryJumpRef.current = navNonce;
    if (idx >= 0) {
      setBestiaryPage(Math.floor(idx / PAGE_SIZE) + 1);
    }
  }, [
    activeTab,
    targetId,
    navNonce,
    bestiary,
    bestiaryFilter,
    bestiaryAct,
    bestiaryQuery,
    filteredBestiary,
  ]);

  const pagedBestiary = filteredBestiary.slice(
    (safeBestiaryPage - 1) * PAGE_SIZE,
    safeBestiaryPage * PAGE_SIZE,
  );

  // Filtered Items + Bounded 60/page pagination
  const filteredItems = useMemo(() => {
    if (!items) return [];
    const q = itemQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (itemFilter === 'missable') {
        if (
          item.recovery !== 'permanent-missable' &&
          item.recovery !== 'dark-aeon-gated'
        ) {
          return false;
        }
      } else if (itemFilter !== 'all' && item.category !== itemFilter) {
        return false;
      }
      if (!q) return true;
      return [
        item.name,
        item.subCategory,
        item.effect,
        item.sources,
        item.customizeUse ?? '',
        item.mixHighlight ?? '',
        item.cutoffNote ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [items, itemFilter, itemQuery]);

  const itemsTotalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / PAGE_SIZE),
  );
  const safeItemsPage = Math.min(itemPage, itemsTotalPages);

  useEffect(() => {
    if (activeTab !== 'items' || !targetId || !items) return;
    if (handledItemJumpRef.current === navNonce) return;
    if (itemFilter !== 'all' || itemQuery !== '') return;
    const idx = filteredItems.findIndex((it) => it.id === targetId);
    handledItemJumpRef.current = navNonce;
    if (idx >= 0) {
      setItemPage(Math.floor(idx / PAGE_SIZE) + 1);
    }
  }, [
    activeTab,
    targetId,
    navNonce,
    items,
    itemFilter,
    itemQuery,
    filteredItems,
  ]);

  const pagedItems = filteredItems.slice(
    (safeItemsPage - 1) * PAGE_SIZE,
    safeItemsPage * PAGE_SIZE,
  );

  // Filtered Customize Recipes (25 Curated Endgame)
  const filteredCustomize = useMemo(() => {
    const q = custQuery.trim().toLowerCase();
    return CUSTOMIZE_RECIPES.filter((r) => {
      if (custSlot !== 'all' && r.slot !== custSlot) return false;
      if (custPriority !== 'all' && r.priority !== custPriority) return false;
      if (!q) return true;
      return [r.ability, r.slot, r.itemName, r.bestSource, r.notes ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [custSlot, custPriority, custQuery]);

  // Filtered Complete 127 HD Auto-Abilities
  const filteredAutoAbilities = useMemo(() => {
    const q = custQuery.trim().toLowerCase();
    return AUTO_ABILITIES.filter((a) => {
      if (custSlot !== 'all' && a.slot !== custSlot) return false;
      if (!q) return true;
      return [a.name, a.slot, a.group, a.item, a.effect]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [custSlot, custQuery]);

  const tabMatchesDeepLink = !subTab || activeTab === normalizeSubTab(subTab);
  const targetReady =
    tabMatchesDeepLink &&
    (activeTab === 'bestiary'
      ? !bestiaryLoading &&
        bestiary !== null &&
        (!targetId || pagedBestiary.some((e) => e.id === targetId))
      : activeTab === 'items'
        ? !itemsLoading &&
          items !== null &&
          (!targetId || pagedItems.some((it) => it.id === targetId))
        : activeTab === 'customize' && targetId
          ? custMode === 'all-127'
            ? filteredAutoAbilities.some((a) => a.id === targetId)
            : filteredCustomize.some((r) => r.id === targetId)
          : true);

  useTargetHighlight(targetId, navNonce, targetReady);

  function formatItemLabel(item: ItemEncyclopediaEntry): string {
    if (item.checkId) {
      const crestWeapon = CREST_BY_CHECK_ID.get(item.checkId);
      if (crestWeapon) {
        return `${getCrestName(crestWeapon, namingPlatform)} (${crestWeapon.heroName})`;
      }
      const sigilWeapon = SIGIL_BY_CHECK_ID.get(item.checkId);
      if (sigilWeapon) {
        return `${getSigilName(sigilWeapon, namingPlatform)} (${sigilWeapon.heroName})`;
      }
    }
    return item.name;
  }

  return (
    <div className="space-y-5">
      {/* Header & Roving Tablist */}
      <section className="ff10-window overflow-hidden">
        <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-cyan-300" aria-hidden="true" />
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                Bestiary, Items, Customization &amp; Spira Shops
              </h1>
              <p className="text-xs text-sky-100">
                {BESTIARY_META.totalEntries} Bestiary entries · {ITEMS_META.totalEntries} Items
                &amp; Key Items · 25 Customize Recipes · O’aka XXIII, Wantz &amp; Omega Ruins
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold text-cyan-200">
            {BESTIARY_META.capturableCount} Capturables · {BESTIARY_META.bribeCount} Bribes
          </span>
        </div>

        <div className="p-4">
          <div
            role="tablist"
            aria-label="Bestiary, Items, Customize, and Shops sections"
            className="flex flex-wrap gap-2"
          >
            {tabs.map((tab, idx) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`${tabBaseId}-tab-${tab.id}`}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${tabBaseId}-panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => handleSelectTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={
                    selected
                      ? 'ff10-btn-primary py-1.5 text-xs'
                      : 'ff10-btn py-1.5 text-xs'
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* TAB 1: Bestiary (Lazy Loaded, 60/page) */}
      {activeTab === 'bestiary' && (
        <div
          id={`${tabBaseId}-panel-bestiary`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-bestiary`}
          className="space-y-4"
        >
          <section className="ff10-window space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', `All (${BESTIARY_META.totalEntries})`],
                  ['normal', `Normal (${BESTIARY_META.normalCount})`],
                  [
                    'capturable',
                    `Capturable (${BESTIARY_META.capturableCount})`,
                  ],
                  ['boss', `Bosses (${BESTIARY_META.bossCount})`],
                  ['arena', `Arena (${BESTIARY_META.arenaCount})`],
                  ['dark-aeon', `Dark Aeons (${BESTIARY_META.darkAeonCount})`],
                  ['superboss', `Superboss (${BESTIARY_META.superbossCount})`],
                  ['bribe', `Bribeable (${BESTIARY_META.bribeCount})`],
                ] as const
              ).map(([f, label]) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={bestiaryFilter === f}
                  onClick={() => {
                    setBestiaryFilter(f);
                    setBestiaryPage(1);
                  }}
                  className={
                    bestiaryFilter === f
                      ? 'ff10-btn-primary py-1.5 text-xs'
                      : 'ff10-btn py-1.5 text-xs'
                  }
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', 'All Acts'],
                  ['act-1', 'Act 1'],
                  ['act-2', 'Act 2'],
                  ['act-3', 'Act 3'],
                ] as const
              ).map(([a, label]) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={bestiaryAct === a}
                  onClick={() => {
                    setBestiaryAct(a);
                    setBestiaryPage(1);
                  }}
                  className={
                    bestiaryAct === a
                      ? 'ff10-btn-secondary py-1 text-xs'
                      : 'ff10-btn py-1 text-xs'
                  }
                >
                  {label}
                </button>
              ))}

              <div className="relative min-w-[220px] flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={bestiaryQuery}
                  onChange={(e) => {
                    setBestiaryQuery(e.target.value);
                    setBestiaryPage(1);
                  }}
                  placeholder="Search enemy, species, region, steal, bribe, Ronso Rage..."
                  aria-label="Filter Bestiary entries"
                  className="ff10-input py-1.5 pl-8 text-xs"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-sky-700/35 bg-sky-500/10 px-3 py-1.5 text-[11px] text-ink-secondary">
              <span>
                <strong className="text-ink">HD Remaster Bribe Formula:</strong>{' '}
                <span className="font-mono text-aqua">25× Max HP</span> = 100% guaranteed ·{' '}
                <span className="font-mono">20×</span> = 75% (100% JP PS2) ·{' '}
                <span className="font-mono">15×</span> = 50% ·{' '}
                <span className="font-mono">10×</span> = 25% + repeat{' '}
                <span className="font-mono">1 Gil</span> trick!
              </span>
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    view: 'arena',
                    subTab: 'planner',
                    targetId: 'bribe-planner',
                  })
                }
                className="ff10-btn shrink-0 px-2 py-0.5 text-[11px]"
              >
                Bribe Efficiency Table →
              </button>
            </div>
          </section>

          {bestiaryLoading && !bestiary && (
            <div role="status" className="ff10-window p-8 text-center text-sm text-ink-secondary">
              Loading full {BESTIARY_META.totalEntries}-entry Spira Bestiary...
            </div>
          )}

          {bestiaryError && !bestiary && (
            <div
              role="alert"
              className="ff10-ponr-card flex flex-wrap items-center justify-between gap-3 p-5 text-sm"
            >
              <span>Could not load the Bestiary catalog right now.</span>
              <button
                type="button"
                onClick={() => setBestiaryReloadNonce((n) => n + 1)}
                className="ff10-btn-primary text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {bestiary && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                <span>
                  Showing{' '}
                  {filteredBestiary.length === 0
                    ? 0
                    : (safeBestiaryPage - 1) * PAGE_SIZE + 1}
                  –
                  {Math.min(
                    safeBestiaryPage * PAGE_SIZE,
                    filteredBestiary.length,
                  )}{' '}
                  of {filteredBestiary.length} matching entries
                </span>
                {bestiaryTotalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeBestiaryPage <= 1}
                      onClick={() =>
                        setBestiaryPage((p) => Math.max(1, p - 1))
                      }
                      className="ff10-btn py-1 text-xs"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Prev</span>
                    </button>
                    <span className="font-mono font-bold text-ink">
                      Page {safeBestiaryPage} / {bestiaryTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeBestiaryPage >= bestiaryTotalPages}
                      onClick={() =>
                        setBestiaryPage((p) =>
                          Math.min(bestiaryTotalPages, p + 1),
                        )
                      }
                      className="ff10-btn py-1 text-xs"
                    >
                      <span>Next</span>
                      <ChevronRight
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                )}
              </div>

              {pagedBestiary.length === 0 ? (
                <div className="ff10-window p-6 text-center text-sm text-ink-muted">
                  No Bestiary entries matched your filter.
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {pagedBestiary.map((enemy) => {
                    const safeName = enemy.spoilerSafeName ?? enemy.name;
                    const safeTactics =
                      enemy.spoilerSafeTactics ?? enemy.tactics;
                    return (
                      <article
                        key={enemy.id}
                        id={enemy.id}
                        className="ff10-window scroll-mt-36 space-y-2 p-4 text-xs lg:scroll-mt-24"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h2 className="font-display text-base font-bold text-ink">
                              <SpoilerText
                                safeText={safeName}
                                spoilerText={
                                  enemy.spoilerSafeName ? enemy.name : undefined
                                }
                                spoilerSafe={spoilerSafe}
                              />
                            </h2>
                            <p className="text-[11px] text-ink-muted">
                              {enemy.region} · {enemy.locations.join(', ')}
                              {enemy.species ? ` · Species: ${enemy.species}` : ''}
                            </p>
                          </div>
                          <span className="ff10-pill ff10-pill-sphere font-mono">
                            HP {enemy.hp}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <span className={`ff10-pill era-${enemy.act}`}>
                            {enemy.act.toUpperCase()}
                          </span>
                          <span className="ff10-pill ff10-pill-sphere uppercase">
                            {enemy.category}
                          </span>
                          {enemy.captureRegion && (
                            <span className="ff10-pill ff10-pill-aqua">
                              Capture: {enemy.captureRegion}
                            </span>
                          )}
                          {enemy.ronsoRage && (
                            <span className="ff10-pill ff10-pill-celestial">
                              Lancet: {enemy.ronsoRage}
                            </span>
                          )}
                          {enemy.recovery && (
                            <RecoveryBadge status={enemy.recovery} compact />
                          )}
                        </div>

                        <div className="ff10-panel-muted space-y-1 p-2.5">
                          {enemy.weaknesses && (
                            <p className="text-ink-secondary">
                              <strong className="text-ink">Weakness:</strong>{' '}
                              {enemy.weaknesses}
                            </p>
                          )}
                          {enemy.steal && (
                            <p className="text-ink-secondary">
                              <strong className="text-aqua">Steal:</strong>{' '}
                              {enemy.steal}
                            </p>
                          )}
                          {enemy.bribe && (
                            <p className="text-ink-secondary">
                              <strong className="text-pyrefly">Bribe:</strong>{' '}
                              {enemy.bribe}
                            </p>
                          )}
                          {enemy.drop && (
                            <p className="text-ink-secondary">
                              <strong className="text-ink">Drop:</strong>{' '}
                              {enemy.drop}
                            </p>
                          )}
                          {(enemy.ap !== undefined ||
                            enemy.gil !== undefined) && (
                            <p className="font-mono text-[11px] text-ink-muted">
                              {enemy.ap !== undefined
                                ? `AP: ${enemy.ap.toLocaleString('en-US')}`
                                : ''}
                              {enemy.overkillAp !== undefined
                                ? ` (OK: ${enemy.overkillAp.toLocaleString('en-US')})`
                                : ''}
                              {enemy.gil !== undefined
                                ? ` · Gil: ${enemy.gil.toLocaleString('en-US')}`
                                : ''}
                            </p>
                          )}
                          {safeTactics && (
                            <p className="leading-relaxed text-ink-secondary">
                              <strong className="text-ink">Notes:</strong>{' '}
                              <SpoilerText
                                safeText={safeTactics}
                                spoilerText={
                                  enemy.spoilerSafeTactics
                                    ? enemy.tactics
                                    : undefined
                                }
                                spoilerSafe={spoilerSafe}
                              />
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {bestiaryTotalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={safeBestiaryPage <= 1}
                    onClick={() => setBestiaryPage((p) => Math.max(1, p - 1))}
                    className="ff10-btn py-1 text-xs"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Previous Page</span>
                  </button>
                  <span className="font-mono text-xs font-bold text-ink">
                    Page {safeBestiaryPage} / {bestiaryTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeBestiaryPage >= bestiaryTotalPages}
                    onClick={() =>
                      setBestiaryPage((p) =>
                        Math.min(bestiaryTotalPages, p + 1),
                      )
                    }
                    className="ff10-btn py-1 text-xs"
                  >
                    <span>Next Page</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: Items & Key Items (Lazy Loaded, 60/page) */}
      {activeTab === 'items' && (
        <div
          id={`${tabBaseId}-panel-items`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-items`}
          className="space-y-4"
        >
          <section className="ff10-window space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', `All (${ITEMS_META.totalEntries})`],
                  [
                    'consumable',
                    `Consumables (${ITEMS_META.recoveryCount + ITEMS_META.customizeBattleCount})`,
                  ],
                  ['sphere', `Spheres (${ITEMS_META.sphereCount})`],
                  ['key-item', `Key Items (${ITEMS_META.keyItemCount})`],
                  ['weapon', `Weapons (${ITEMS_META.weaponCount})`],
                  ['armor', `Armors (${ITEMS_META.armorCount})`],
                  [
                    'missable',
                    `Missable / Dark Aeon (${ITEMS_META.missableCount})`,
                  ],
                ] as const
              ).map(([f, label]) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={itemFilter === f}
                  onClick={() => {
                    setItemFilter(f);
                    setItemPage(1);
                  }}
                  className={
                    itemFilter === f
                      ? 'ff10-btn-primary py-1.5 text-xs'
                      : 'ff10-btn py-1.5 text-xs'
                  }
                >
                  {label}
                </button>
              ))}

              <div className="relative min-w-[220px] flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={itemQuery}
                  onChange={(e) => {
                    setItemQuery(e.target.value);
                    setItemPage(1);
                  }}
                  placeholder="Search items, spheres, Customize reagents, Key Items..."
                  aria-label="Filter Items & Key Items"
                  className="ff10-input py-1.5 pl-8 text-xs"
                />
              </div>
            </div>
          </section>

          {itemsLoading && !items && (
            <div role="status" className="ff10-window p-8 text-center text-sm text-ink-secondary">
              Loading full {ITEMS_META.totalEntries}-entry Items &amp; Key Items catalog...
            </div>
          )}

          {itemsError && !items && (
            <div
              role="alert"
              className="ff10-ponr-card flex flex-wrap items-center justify-between gap-3 p-5 text-sm"
            >
              <span>Could not load the Items catalog right now.</span>
              <button
                type="button"
                onClick={() => setItemsReloadNonce((n) => n + 1)}
                className="ff10-btn-primary text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {items && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                <span>
                  Showing{' '}
                  {filteredItems.length === 0
                    ? 0
                    : (safeItemsPage - 1) * PAGE_SIZE + 1}
                  –{Math.min(safeItemsPage * PAGE_SIZE, filteredItems.length)}{' '}
                  of {filteredItems.length} matching entries
                </span>
                {itemsTotalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeItemsPage <= 1}
                      onClick={() => setItemPage((p) => Math.max(1, p - 1))}
                      className="ff10-btn py-1 text-xs"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Prev</span>
                    </button>
                    <span className="font-mono font-bold text-ink">
                      Page {safeItemsPage} / {itemsTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeItemsPage >= itemsTotalPages}
                      onClick={() =>
                        setItemPage((p) => Math.min(itemsTotalPages, p + 1))
                      }
                      className="ff10-btn py-1 text-xs"
                    >
                      <span>Next</span>
                      <ChevronRight
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                )}
              </div>

              {pagedItems.length === 0 ? (
                <div className="ff10-window p-6 text-center text-sm text-ink-muted">
                  No items matched your filter.
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {pagedItems.map((item) => {
                    const displayLabel = formatItemLabel(item);
                    return (
                      <article
                        key={item.id}
                        id={item.id}
                        className="ff10-window scroll-mt-36 space-y-2 p-4 text-xs lg:scroll-mt-24"
                      >
                        {item.checkId ? (
                          <CheckBoxRow
                            id={`codex-item-${item.id}`}
                            checked={checked[item.checkId] === true}
                            onToggle={() => onToggleChecked(item.checkId!)}
                            compact
                            monoTag={item.subCategory}
                            label={displayLabel}
                            badge={
                              <RecoveryBadge status={item.recovery} compact />
                            }
                            subtitle={item.effect}
                          />
                        ) : (
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h2 className="font-display text-base font-bold text-ink">
                                <Package
                                  className="mr-1.5 inline h-4 w-4 text-aqua"
                                  aria-hidden="true"
                                />
                                {displayLabel}
                              </h2>
                              <p className="text-[11px] text-ink-muted">
                                {item.subCategory} · {item.cost}
                              </p>
                            </div>
                            <RecoveryBadge status={item.recovery} compact />
                          </div>
                        )}

                        {!item.checkId && (
                          <p className="leading-relaxed text-ink-secondary">
                            {item.effect}
                          </p>
                        )}

                        <div className="ff10-panel-muted space-y-1 p-2.5">
                          <p className="text-ink-secondary">
                            <strong className="text-ink">Sources:</strong>{' '}
                            {item.sources}
                          </p>
                          {item.customizeUse && (
                            <p className="text-ink-secondary">
                              <strong className="text-aqua">Customize:</strong>{' '}
                              {item.customizeUse}
                            </p>
                          )}
                          {item.mixHighlight && (
                            <p className="text-ink-secondary">
                              <strong className="text-pyrefly">Mix:</strong>{' '}
                              {item.mixHighlight}
                            </p>
                          )}
                          {item.cutoffNote && (
                            <p className="font-semibold text-ponr">
                              {item.cutoffNote}
                            </p>
                          )}
                        </div>

                        {item.enemyIds && item.enemyIds.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                              Bestiary Links:
                            </span>
                            {item.enemyIds.slice(0, 6).map((eid) => {
                              const mapped = SPOILER_BOSS_CHIP_LABELS[eid];
                              const chipLabel = mapped
                                ? spoilerSafe
                                  ? mapped.safe
                                  : mapped.full
                                : eid
                                    .replace(/^(enemy|boss|arena|dark)-/, '')
                                    .replace(/-/g, ' ');
                              return (
                                <button
                                  key={eid}
                                  type="button"
                                  onClick={() =>
                                    onNavigate({
                                      view: 'codex',
                                      subTab: 'bestiary',
                                      targetId: eid,
                                    })
                                  }
                                  className="ff10-btn px-2 py-0.5 font-mono text-[10px]"
                                >
                                  <span>{chipLabel}</span>
                                  <ArrowUpRight
                                    className="h-2.5 w-2.5"
                                    aria-hidden="true"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              {itemsTotalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={safeItemsPage <= 1}
                    onClick={() => setItemPage((p) => Math.max(1, p - 1))}
                    className="ff10-btn py-1 text-xs"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Previous Page</span>
                  </button>
                  <span className="font-mono text-xs font-bold text-ink">
                    Page {safeItemsPage} / {itemsTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeItemsPage >= itemsTotalPages}
                    onClick={() =>
                      setItemPage((p) => Math.min(itemsTotalPages, p + 1))
                    }
                    className="ff10-btn py-1 text-xs"
                  >
                    <span>Next Page</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 3: Customize Recipes (25 Curated Endgame + Complete 127 HD Auto-Abilities) */}
      {activeTab === 'customize' && (
        <div
          id={`${tabBaseId}-panel-customize`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-customize`}
          className="space-y-4"
        >
          <section className="ff10-window space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Customize catalog view">
              <button
                type="button"
                aria-pressed={custMode === 'curated'}
                onClick={() => setCustMode('curated')}
                className={
                  custMode === 'curated'
                    ? 'ff10-btn-primary py-1.5 text-xs'
                    : 'ff10-btn py-1.5 text-xs'
                }
              >
                Curated Endgame ({CUSTOMIZE_RECIPES.length})
              </button>
              <button
                type="button"
                aria-pressed={custMode === 'all-127'}
                onClick={() => setCustMode('all-127')}
                className={
                  custMode === 'all-127'
                    ? 'ff10-btn-primary py-1.5 text-xs'
                    : 'ff10-btn py-1.5 text-xs'
                }
              >
                All {AUTO_ABILITIES.length} HD Auto-Abilities (53 Wpn · 74 Arm)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Equipment slot filter">
                {(
                  [
                    ['all', 'All Slots'],
                    ['armor', 'Armor'],
                    ['weapon', 'Weapon'],
                  ] as const
                ).map(([s, label]) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={custSlot === s}
                    onClick={() => setCustSlot(s)}
                    className={
                      custSlot === s
                        ? 'ff10-btn-secondary py-1.5 text-xs'
                        : 'ff10-btn py-1.5 text-xs'
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>

              {custMode === 'curated' && (
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Customize priority filter">
                  {(
                    [
                      ['all', 'All Priorities'],
                      ['essential', 'Essential'],
                      ['meta', 'Meta'],
                      ['utility', 'Utility'],
                    ] as const
                  ).map(([p, label]) => (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={custPriority === p}
                      onClick={() => setCustPriority(p)}
                      className={
                        custPriority === p
                          ? 'ff10-btn-secondary py-1.5 text-xs'
                          : 'ff10-btn py-1.5 text-xs'
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              <div className="relative min-w-[200px] flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={custQuery}
                  onChange={(e) => setCustQuery(e.target.value)}
                  placeholder="Search Auto-Haste, Ribbon, Distill, SOS Protect, Bribe source..."
                  aria-label="Filter Customize Auto-Abilities"
                  className="ff10-input py-1.5 pl-8 text-xs"
                />
              </div>
            </div>

            <div className="ff10-panel-muted space-y-1 p-3 text-[11px] text-ink-secondary">
              <p className="font-mono text-aqua">
                {EQUIPMENT_PRICE_FORMULA.formula}
              </p>
              <p>
                <strong className="text-ink">Multipliers:</strong>{' '}
                {EQUIPMENT_PRICE_FORMULA.slotsFactor} ·{' '}
                {EQUIPMENT_PRICE_FORMULA.emptySlotsFactor} ·{' '}
                {EQUIPMENT_PRICE_FORMULA.sellRule}
              </p>
            </div>
          </section>

          {custMode === 'curated' ? (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredCustomize.map((recipe) => (
                <article
                  key={recipe.id}
                  id={recipe.id}
                  className="ff10-window scroll-mt-36 space-y-2 p-4 text-xs lg:scroll-mt-24"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-ink">
                      <Wrench
                        className="mr-1.5 inline h-4 w-4 text-pyrefly"
                        aria-hidden="true"
                      />
                      {recipe.ability}
                    </h2>
                    <div className="flex items-center gap-1.5">
                      <span className="ff10-pill ff10-pill-sphere uppercase">
                        {recipe.slot}
                      </span>
                      <span
                        className={`ff10-pill uppercase ${
                          recipe.priority === 'essential'
                            ? 'recovery-permanent-missable'
                            : recipe.priority === 'meta'
                              ? 'ff10-pill-celestial'
                              : 'ff10-pill-aqua'
                        }`}
                      >
                        {recipe.priority}
                      </span>
                    </div>
                  </div>
                  <p className="font-mono font-bold text-aqua">
                    {recipe.quantity}× {recipe.itemName}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-ink">Best Bribe / Arena Source:</strong>{' '}
                    {recipe.bestSource}
                  </p>
                  {recipe.notes && (
                    <p className="text-ink-muted">{recipe.notes}</p>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="ff10-window overflow-x-auto p-4 text-xs">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b ff10-divider font-mono text-[11px] uppercase text-ink-muted">
                    <th className="py-2 pr-3">Auto-Ability</th>
                    <th className="py-2 pr-2">Slot</th>
                    <th className="py-2 pr-3">Customize Cost</th>
                    <th className="py-2 pr-3">Base Value</th>
                    <th className="py-2">Effect</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAutoAbilities.map((ab) => (
                    <tr
                      key={ab.id}
                      id={ab.id}
                      className="scroll-mt-36 border-b ff10-divider align-top lg:scroll-mt-24"
                    >
                      <td className="py-2 pr-3 font-bold text-ink">
                        {ab.name}
                        {ab.edition === 'hd-int' && (
                          <span className="ff10-pill ff10-pill-celestial ml-1.5">
                            HD/Int
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-2 font-mono uppercase text-ink-muted">
                        {ab.slot}
                      </td>
                      <td className="py-2 pr-3 font-mono font-bold text-aqua">
                        {ab.qty !== null ? `${ab.qty}× ${ab.item}` : ab.item}
                      </td>
                      <td className="py-2 pr-3 font-mono text-pyrefly">
                        {ab.baseValueGil.toLocaleString('en-US')} Gil
                      </td>
                      <td className="py-2 text-ink-secondary">{ab.effect}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Spira Shops, O'aka, Wantz & Omega Ruins */}
      {activeTab === 'shops' && (
        <div
          id={`${tabBaseId}-panel-shops`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-shops`}
          className="space-y-5"
        >
          {/* O'aka XXIII, Wantz & Omega Ruins Critical Shop/Collector Checkpoints */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  O’aka XXIII Tiers, Wantz 4-Slot Shop &amp; Omega Ruins 12 Chests
                </h2>
              </div>
              <span className="font-mono text-xs text-cyan-200">
                Critical Merchant Flags &amp; Rare Chests
              </span>
            </div>

            <div className="space-y-4 p-5 text-xs">
              <div className="grid gap-3 md:grid-cols-3">
                <CheckBoxRow
                  id="codex-pickup-oaka-10001"
                  checked={checked['pickup-oaka-10001'] === true}
                  onToggle={() => onToggleChecked('pickup-oaka-10001')}
                  monoTag="-30% DISCOUNT"
                  label="Donate 10,001+ Gil to O’aka XXIII (Before Mushroom Rock)"
                  badge={<RecoveryBadge status="permanent-missable" compact />}
                  subtitle='Final chance is Mi’ihen Oldroad; also answer "Too pricey" at Macalania for an extra -25% discount.'
                />
                <CheckBoxRow
                  id="codex-pickup-wantz-gagazet"
                  checked={checked['pickup-wantz-gagazet'] === true}
                  onToggle={() => onToggleChecked('pickup-wantz-gagazet')}
                  monoTag="4-SLOT ARMOR"
                  label="Speak to Wantz on Mt. Gagazet Mountain Trail"
                  badge={<RecoveryBadge status="permanent-missable" compact />}
                  subtitle="Unlocks Wantz’s Act 3 Macalania Woods shop selling 4-empty-slot armor & weapons (100,000 Gil each)."
                />
                <CheckBoxRow
                  id="codex-pickup-omega-chests"
                  checked={checked['pickup-omega-chests'] === true}
                  onToggle={() => onToggleChecked('pickup-omega-chests')}
                  monoTag="1/240 RNG"
                  label="Omega Ruins 12-Chest Challenge (99× Warp Spheres — Optional)"
                  badge={<RecoveryBadge status="revisitable" compact />}
                  subtitle="Opening all 12 safe chests without hitting a Mimic has 1/240 odds (no trophy; True 100% collector feat)."
                />
              </div>

              {/* O'aka Investment Table */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b ff10-divider font-mono text-[11px] uppercase text-ink-muted">
                      <th className="py-2 pr-3">Cumulative O’aka Donation</th>
                      <th className="py-2 pr-3">Price Modifier</th>
                      <th className="py-2">Verdict</th>
                    </tr>
                  </thead>
                  <tbody>
                    {OAKA_INVESTMENT_TIERS.map((tier) => (
                      <tr key={tier.donated} className="border-b ff10-divider">
                        <td className="py-2 pr-3 font-mono font-bold text-ink">
                          {tier.donated}
                        </td>
                        <td className="py-2 pr-3 text-ink-secondary">
                          {tier.modifier}
                        </td>
                        <td className="py-2 font-semibold text-aqua">
                          {tier.recommendation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="ff10-ponr-card flex items-start gap-2 p-3">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-ponr"
                  aria-hidden="true"
                />
                <p className="leading-relaxed text-ink">
                  <strong>Calm Lands Missable Unique Armor:</strong> Buy Tidus’s{' '}
                  <strong>Magic Counter Buckler (25,050 Gil)</strong> from the central Calm
                  Lands mobile merchant on your VERY FIRST visit before leaving the plains
                  (east/north or riding away) — it is the only armor in Final Fantasy X with
                  a weapon-exclusive ability!
                </p>
              </div>
            </div>
          </section>

          {/* Full Spira Town Shop Directory */}
          <div className="grid gap-4 lg:grid-cols-2">
            {TOWN_SHOPS.map((shop) => (
              <article
                key={shop.id}
                id={shop.id}
                className="ff10-window scroll-mt-36 overflow-hidden lg:scroll-mt-24"
              >
                <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      {shop.vendor}
                    </h3>
                    <p className="text-xs text-sky-100">{shop.location}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`ff10-pill era-${shop.act}`}>
                      {shop.act.toUpperCase()}
                    </span>
                    {shop.oakaDiscounted && (
                      <span className="ff10-pill ff10-pill-celestial">
                        O’aka Discount
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5 p-4 text-xs">
                  {shop.cutoffNote && (
                    <p className="rounded border border-rose-700/45 bg-rose-500/10 px-2.5 py-1.5 font-semibold text-ponr">
                      {shop.cutoffNote}
                    </p>
                  )}
                  <ul className="space-y-2">
                    {shop.items.map((it) => (
                      <li
                        key={it.name}
                        className="ff10-panel-muted flex flex-wrap items-start justify-between gap-2 p-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-ink">
                              {it.name}
                            </span>
                            {it.missable && (
                              <span className="ff10-pill recovery-permanent-missable">
                                Missable
                              </span>
                            )}
                          </div>
                          {it.abilities && (
                            <p className="font-mono text-[11px] text-aqua">
                              {it.abilities}
                            </p>
                          )}
                          {it.note && (
                            <p className="text-ink-secondary">{it.note}</p>
                          )}
                        </div>
                        <span className="font-mono font-bold text-pyrefly">
                          {it.price.toLocaleString('en-US')} Gil
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
