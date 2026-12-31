import type {
  BlitzballPrizeRow,
  BlitzballTechniqueEntry,
  SearchDocument,
} from '../types/guide';

export const BLITZBALL_TECHNIQUES: readonly BlitzballTechniqueEntry[] = [
  // =========================================================================
  // SPECIAL SHOTS (5)
  // =========================================================================
  {
    id: 'bt-jecht-shot',
    name: 'Jecht Shot',
    group: 'special-shot',
    hpCost: '120',
    acquisition: 'Minigame',
    effect: 'SH +5 and knocks out up to 2 blocking defenders before the shot (Tidus exclusive).',
    notes: 'Learned via the S.S. Winno minigame (revisitable later on the ferry).',
  },
  {
    id: 'bt-jecht-shot-2',
    name: 'Jecht Shot 2',
    group: 'special-shot',
    hpCost: '999',
    acquisition: 'Prize',
    effect: 'SH +10, removes up to 3 defenders, and triggers Invisible Shot aiming (Tidus exclusive).',
    notes: 'Requires Tidus to learn all 3 Key Techniques and reach Lv. 16+ to appear as a Tournament 1st prize.',
  },
  {
    id: 'bt-sphere-shot',
    name: 'Sphere Shot',
    group: 'special-shot',
    hpCost: '90',
    acquisition: 'Techcopy',
    effect: 'SH +3 plus a random bonus (+0–10 at Lv. 1–19, +0–15 at Lv. 20–39, +0–20 at Lv. 40+).',
  },
  {
    id: 'bt-invisible-shot',
    name: 'Invisible Shot',
    group: 'special-shot',
    hpCost: '220',
    acquisition: 'Techcopy',
    effect: 'SH +3; 60% chance to trigger the invisible goal-aiming minigame if SH remains > 0 at the goal.',
  },
  {
    id: 'bt-aurochs-spirit',
    name: 'Aurochs Spirit',
    group: 'special-shot',
    hpCost: '600',
    acquisition: 'Prize',
    effect: 'SH +10 plus the combined SH of all active original Besaid Aurochs; 30% Sleep on the goalie (Wakka exclusive).',
    notes: 'Requires Wakka to learn all 3 Key Techniques to appear as a Tournament prize.',
  },

  // =========================================================================
  // STATUS SHOTS (9)
  // =========================================================================
  {
    id: 'bt-venom-shot',
    name: 'Venom Shot',
    group: 'status-shot',
    hpCost: '20',
    acquisition: 'Techcopy',
    effect: 'SH +3; 40% chance to Poison the goalie on touch.',
  },
  {
    id: 'bt-venom-shot-2',
    name: 'Venom Shot 2',
    group: 'status-shot',
    hpCost: '35',
    acquisition: 'Techcopy',
    effect: 'SH +5; 70% chance to Poison the goalie on touch.',
  },
  {
    id: 'bt-venom-shot-3',
    name: 'Venom Shot 3',
    group: 'status-shot',
    hpCost: '100',
    acquisition: 'Techcopy',
    effect: 'SH +7; 100% chance to Poison the goalie on touch.',
  },
  {
    id: 'bt-nap-shot',
    name: 'Nap Shot',
    group: 'status-shot',
    hpCost: '45',
    acquisition: 'Techcopy',
    effect: 'SH +3; inflicts Sleep on the goalie on touch (30%–40% base chance).',
    notes: 'Source variance: FF Wiki cites 30% Sleep rate while Split_Infinity cites 40%.',
  },
  {
    id: 'bt-nap-shot-2',
    name: 'Nap Shot 2',
    group: 'status-shot',
    hpCost: '80',
    acquisition: 'Techcopy',
    effect: 'SH +5; 70% chance to inflict Sleep on the goalie on touch.',
  },
  {
    id: 'bt-nap-shot-3',
    name: 'Nap Shot 3',
    group: 'status-shot',
    hpCost: '350',
    acquisition: 'Techcopy',
    effect: 'SH +7; 100% chance to inflict Sleep on the goalie on touch.',
  },
  {
    id: 'bt-wither-shot',
    name: 'Wither Shot',
    group: 'status-shot',
    hpCost: '30',
    acquisition: 'Techcopy',
    effect: 'SH +3; 40% chance to halve the blocker’s BL or goalie’s CA.',
  },
  {
    id: 'bt-wither-shot-2',
    name: 'Wither Shot 2',
    group: 'status-shot',
    hpCost: '180',
    acquisition: 'Techcopy',
    effect: 'SH +5; 70% chance to halve the blocker’s BL or goalie’s CA.',
  },
  {
    id: 'bt-wither-shot-3',
    name: 'Wither Shot 3',
    group: 'status-shot',
    hpCost: '390',
    acquisition: 'Techcopy',
    effect: 'SH +7; 100% chance to halve the blocker’s BL or goalie’s CA.',
  },

  // =========================================================================
  // STATUS PASSES (9)
  // =========================================================================
  {
    id: 'bt-venom-pass',
    name: 'Venom Pass',
    group: 'status-pass',
    hpCost: '40',
    acquisition: 'Techcopy',
    effect: 'PA +3; 30% chance to Poison a defender on touch.',
  },
  {
    id: 'bt-venom-pass-2',
    name: 'Venom Pass 2',
    group: 'status-pass',
    hpCost: '120',
    acquisition: 'Techcopy',
    effect: 'PA +5; 60% chance to Poison a defender on touch.',
  },
  {
    id: 'bt-venom-pass-3',
    name: 'Venom Pass 3',
    group: 'status-pass',
    hpCost: '350',
    acquisition: 'Techcopy',
    effect: 'PA +7; 100% chance to Poison a defender on touch.',
  },
  {
    id: 'bt-nap-pass',
    name: 'Nap Pass',
    group: 'status-pass',
    hpCost: '40',
    acquisition: 'Techcopy',
    effect: 'PA +3; 30% chance to inflict Sleep on a defender on touch.',
  },
  {
    id: 'bt-nap-pass-2',
    name: 'Nap Pass 2',
    group: 'status-pass',
    hpCost: '200',
    acquisition: 'Techcopy',
    effect: 'PA +5; 60% chance to inflict Sleep on a defender on touch.',
  },
  {
    id: 'bt-nap-pass-3',
    name: 'Nap Pass 3',
    group: 'status-pass',
    hpCost: '510',
    acquisition: 'Techcopy',
    effect: 'PA +7; 100% chance to inflict Sleep on a defender on touch.',
  },
  {
    id: 'bt-wither-pass',
    name: 'Wither Pass',
    group: 'status-pass',
    hpCost: '40',
    acquisition: 'Techcopy',
    effect: 'PA +3; 30% chance to halve defender EN, AT, or BL on touch.',
  },
  {
    id: 'bt-wither-pass-2',
    name: 'Wither Pass 2',
    group: 'status-pass',
    hpCost: '180',
    acquisition: 'Techcopy',
    effect: 'PA +5; 60% chance to halve defender EN, AT, or BL on touch.',
  },
  {
    id: 'bt-wither-pass-3',
    name: 'Wither Pass 3',
    group: 'status-pass',
    hpCost: '400 / 440',
    acquisition: 'Techcopy',
    effect: 'PA +7; 100% chance to halve defender EN, AT, or BL on touch.',
    notes: 'Source variance: FF Wiki lists 400 HP cost while Split_Infinity lists 440 HP.',
  },

  // =========================================================================
  // VOLLEYS (3)
  // =========================================================================
  {
    id: 'bt-volley-shot',
    name: 'Volley Shot',
    group: 'volley',
    hpCost: '10',
    acquisition: 'Techcopy',
    effect: '50% chance to fire an instant shot on a fumbled or deflected ball.',
  },
  {
    id: 'bt-volley-shot-2',
    name: 'Volley Shot 2',
    group: 'volley',
    hpCost: '40',
    acquisition: 'Techcopy',
    effect: '75% chance to fire an instant shot on a fumbled or deflected ball.',
  },
  {
    id: 'bt-volley-shot-3',
    name: 'Volley Shot 3',
    group: 'volley',
    hpCost: '250',
    acquisition: 'Techcopy',
    effect: '100% chance to fire an instant shot on a fumbled or deflected ball.',
  },

  // =========================================================================
  // STATUS TACKLES (9)
  // =========================================================================
  {
    id: 'bt-venom-tackle',
    name: 'Venom Tackle',
    group: 'status-tackle',
    hpCost: '30',
    acquisition: 'Techcopy',
    effect: 'AT +3; 40% chance to Poison the ball carrier.',
  },
  {
    id: 'bt-venom-tackle-2',
    name: 'Venom Tackle 2',
    group: 'status-tackle',
    hpCost: '70',
    acquisition: 'Techcopy',
    effect: 'AT +5; 70% chance to Poison the ball carrier.',
  },
  {
    id: 'bt-venom-tackle-3',
    name: 'Venom Tackle 3',
    group: 'status-tackle',
    hpCost: '160',
    acquisition: 'Techcopy',
    effect: 'AT +7; 100% chance to Poison the ball carrier.',
  },
  {
    id: 'bt-nap-tackle',
    name: 'Nap Tackle',
    group: 'status-tackle',
    hpCost: '40',
    acquisition: 'Techcopy',
    effect: 'AT +3; 40% chance to inflict Sleep if the tackle takes the ball.',
  },
  {
    id: 'bt-nap-tackle-2',
    name: 'Nap Tackle 2',
    group: 'status-tackle',
    hpCost: '90',
    acquisition: 'Techcopy',
    effect: 'AT +5; 70% chance to inflict Sleep if the tackle takes the ball.',
  },
  {
    id: 'bt-nap-tackle-3',
    name: 'Nap Tackle 3',
    group: 'status-tackle',
    hpCost: '180',
    acquisition: 'Techcopy',
    effect: 'AT +7; 100% chance to inflict Sleep if the tackle takes the ball.',
  },
  {
    id: 'bt-wither-tackle',
    name: 'Wither Tackle',
    group: 'status-tackle',
    hpCost: '8',
    acquisition: 'Techcopy',
    effect: 'AT +3; 40% chance to halve carrier EN, PA, or SH.',
  },
  {
    id: 'bt-wither-tackle-2',
    name: 'Wither Tackle 2',
    group: 'status-tackle',
    hpCost: '80',
    acquisition: 'Techcopy',
    effect: 'AT +5; 70% chance to halve carrier EN, PA, or SH.',
  },
  {
    id: 'bt-wither-tackle-3',
    name: 'Wither Tackle 3',
    group: 'status-tackle',
    hpCost: '250',
    acquisition: 'Techcopy',
    effect: 'AT +7; 100% chance to halve carrier EN, PA, or SH.',
  },

  // =========================================================================
  // DRAIN TACKLES (3)
  // =========================================================================
  {
    id: 'bt-drain-tackle',
    name: 'Drain Tackle',
    group: 'drain-tackle',
    hpCost: '0 (req 30 HP)',
    acquisition: 'Techcopy',
    effect: '40% chance to absorb 30 HP from the ball carrier (100% if either player is Poisoned).',
    notes: 'Requires 30 HP to select (Split_Infinity lists 30 as HP cost).',
  },
  {
    id: 'bt-drain-tackle-2',
    name: 'Drain Tackle 2',
    group: 'drain-tackle',
    hpCost: '0 (req 150 HP)',
    acquisition: 'Techcopy',
    effect: '70% chance to absorb 150 HP from the ball carrier (100% if either player is Poisoned).',
    notes: 'Requires 150 HP to select (Split_Infinity lists 150 as HP cost).',
  },
  {
    id: 'bt-drain-tackle-3',
    name: 'Drain Tackle 3',
    group: 'drain-tackle',
    hpCost: '0 (req 500 HP)',
    acquisition: 'Techcopy',
    effect: '100% chance to absorb 500 HP from the ball carrier.',
    notes: 'Requires 500 HP to select (Split_Infinity lists 500 as HP cost).',
  },

  // =========================================================================
  // EVASION (2)
  // =========================================================================
  {
    id: 'bt-tackle-slip',
    name: 'Tackle Slip',
    group: 'evasion',
    hpCost: '40',
    acquisition: 'Techcopy',
    effect: '40% chance to evade a tackle without losing EN (risks disorientation/tech loss if it fails).',
  },
  {
    id: 'bt-tackle-slip-2',
    name: 'Tackle Slip 2',
    group: 'evasion',
    hpCost: '170',
    acquisition: 'Techcopy',
    effect: '80% chance to evade a tackle without losing EN.',
  },

  // =========================================================================
  // ANTI-STATUS (8)
  // =========================================================================
  {
    id: 'bt-anti-venom',
    name: 'Anti-Venom',
    group: 'anti-status',
    hpCost: '5',
    acquisition: 'Techcopy',
    effect: '50% resistance to Poison.',
  },
  {
    id: 'bt-anti-venom-2',
    name: 'Anti-Venom 2',
    group: 'anti-status',
    hpCost: '50',
    acquisition: 'Techcopy',
    effect: '100% immunity to Poison.',
  },
  {
    id: 'bt-anti-nap',
    name: 'Anti-Nap',
    group: 'anti-status',
    hpCost: '40',
    acquisition: 'Techcopy',
    effect: '50% resistance to Sleep.',
  },
  {
    id: 'bt-anti-nap-2',
    name: 'Anti-Nap 2',
    group: 'anti-status',
    hpCost: '210',
    acquisition: 'Techcopy',
    effect: '100% immunity to Sleep.',
  },
  {
    id: 'bt-anti-wither',
    name: 'Anti-Wither',
    group: 'anti-status',
    hpCost: '30',
    acquisition: 'Techcopy',
    effect: '50% resistance to Wither.',
  },
  {
    id: 'bt-anti-wither-2',
    name: 'Anti-Wither 2',
    group: 'anti-status',
    hpCost: '200',
    acquisition: 'Techcopy',
    effect: '100% immunity to Wither.',
  },
  {
    id: 'bt-anti-drain',
    name: 'Anti-Drain',
    group: 'anti-status',
    hpCost: '10',
    acquisition: 'Special',
    effect: '50% resistance to Drain Tackles.',
    notes: 'AI never equips Anti-Drain normally; requires recruiting and releasing Durren (or teaching via AI) to Techcopy.',
  },
  {
    id: 'bt-anti-drain-2',
    name: 'Anti-Drain 2',
    group: 'anti-status',
    hpCost: '50',
    acquisition: 'Techcopy',
    effect: '100% immunity to Drain Tackles.',
  },

  // =========================================================================
  // GOALIE / BALL (3)
  // =========================================================================
  {
    id: 'bt-spin-ball',
    name: 'Spin Ball',
    group: 'goalie',
    hpCost: '30',
    acquisition: 'Techcopy',
    effect: 'Raises the opposing goalie’s fumble rate from 40% to 70%.',
  },
  {
    id: 'bt-grip-gloves',
    name: 'Grip Gloves',
    group: 'goalie',
    hpCost: '30',
    acquisition: 'Techcopy',
    effect: 'Lowers the equipped goalie’s fumble rate from 40% to 10%.',
  },
  {
    id: 'bt-super-goalie',
    name: 'Super Goalie',
    group: 'goalie',
    hpCost: '30 + bonus',
    acquisition: 'Techcopy',
    effect: '60% chance to add +0–10 CA on a catch attempt (HP cost equals 30 plus the CA bonus rolled).',
  },

  // =========================================================================
  // PASSIVE / SPECIAL (9 — * = deducted at match start when equipped)
  // =========================================================================
  {
    id: 'bt-elite-defense',
    name: 'Elite Defense',
    group: 'passive',
    hpCost: '5*',
    acquisition: 'Prize',
    effect: 'Expands the player’s defensive vision radius by +30% (HP deducted at match start).',
  },
  {
    id: 'bt-brawler',
    name: 'Brawler',
    group: 'passive',
    hpCost: '10*',
    acquisition: 'Prize',
    effect: '60% chance to extend encounter range when defending (HP deducted at match start).',
  },
  {
    id: 'bt-pile-venom',
    name: 'Pile Venom',
    group: 'passive',
    hpCost: '30*',
    acquisition: 'Prize',
    effect: 'Stacks Poison up to 5× (4 / 16 / 64 / 256 / 1,024 HP drain per 0.6s; progressively disables Shots -> Tackles -> Passes).',
  },
  {
    id: 'bt-pile-wither',
    name: 'Pile Wither',
    group: 'passive',
    hpCost: '70*',
    acquisition: 'Prize',
    effect: 'Allows Wither effects to stack up to 5× on the same target (HP deducted at match start).',
  },
  {
    id: 'bt-regen',
    name: 'Regen',
    group: 'passive',
    hpCost: '50*',
    acquisition: 'Prize',
    effect: 'Quadruples passive HP recovery while swimming without the ball (HP deducted at match start).',
  },
  {
    id: 'bt-good-morning',
    name: 'Good Morning!',
    group: 'passive',
    hpCost: '80 / 180',
    acquisition: 'Prize',
    effect: '50% chance to boost all stats (except HP/SP) to 99 upon waking from Sleep.',
    notes: 'Source variance: FF Wiki lists 80 HP cost while Split_Infinity lists 180 HP.',
  },
  {
    id: 'bt-hi-risk',
    name: 'Hi-Risk',
    group: 'passive',
    hpCost: '300*',
    acquisition: 'Prize',
    effect: 'Halves all stats (except HP and SP) in exchange for 2× EXP gain (rare League 2nd prize).',
  },
  {
    id: 'bt-golden-arm',
    name: 'Golden Arm',
    group: 'passive',
    hpCost: '30*',
    acquisition: 'Prize',
    effect: 'Halves SH and PA decay while traveling through water (20% -> 10%; HP deducted at match start).',
  },
  {
    id: 'bt-gamble',
    name: 'Gamble',
    group: 'passive',
    hpCost: '300',
    acquisition: 'Prize',
    effect: '50% chance to randomize all stats (except HP and SP) upon waking from Sleep.',
  },

  // =========================================================================
  // UNLOCK ITEM (1)
  // =========================================================================
  {
    id: 'bt-tech-find',
    name: 'Tech Find',
    group: 'unlock',
    hpCost: '—',
    acquisition: 'Prize',
    effect: 'Permanently unlocks one empty slot in a chosen player’s learnable technique list.',
  },
];

export const BLITZBALL_PRIZE_TABLES: readonly BlitzballPrizeRow[] = [
  {
    competition: 'league',
    placement: '1st Place',
    pool: "15% each: Megalixir, Three Stars, Fortune Sphere, Underdog's Secret · 10% each: Dark Matter, Lv. 1 Key Sphere, Return Sphere, Teleport Sphere (replaced by Wakka’s Status Reels [250+ battles] / Jupiter-Mercury Sigil [50% odds after Aurochs Reels] when eligible).",
  },
  {
    competition: 'league',
    placement: '2nd Place',
    pool: '20% Tech (includes rare Hi-Risk) · 15% each: X-Potion, Mega-Potion, Elixir, Mega Phoenix · 5% each: 2× Hi-Potion, Ether, 2× Phoenix Down, 2× Remedy.',
  },
  {
    competition: 'league',
    placement: '3rd Place',
    pool: '25% Tech · 15% each: Power Sphere, Mana Sphere, Speed Sphere, Ability Sphere · 5% each: Antidote, Echo Screen, Eye Drops.',
  },
  {
    competition: 'league',
    placement: 'Top Scorer',
    pool: '20% each: Tech, Ether, Return Sphere, Rename Card · 10% X-Potion · 5% each: Mega-Potion, 2× Remedy.',
  },
  {
    competition: 'tournament',
    placement: '1st Place',
    pool: '30% each: Tech (Jecht Shot 2 / Aurochs Spirit when eligible), X-Potion, Elixir · 5% each: Hi-Potion, Remedy (replaced by Wakka’s Attack Reels / Aurochs Reels [450+ battles] when eligible).',
  },
  {
    competition: 'tournament',
    placement: '2nd Place',
    pool: '20% Tech · 20% each: 4× Antidote, 4× Soft, 4× Eye Drops, 4× Echo Screen (100% total).',
  },
  {
    competition: 'tournament',
    placement: '3rd Place',
    pool: '60% Tech · 20% each: 2× Potion, 2× Phoenix Down.',
  },
  {
    competition: 'tournament',
    placement: 'Top Scorer',
    pool: '40% Tech · 20% each: Ether, Return Sphere, Rename Card.',
  },
];

export const BLITZBALL_MECHANICS = {
  stats:
    '8 player stats: HP (cap 9,999; 0 HP halves PA/SH and locks techs), SP (swim speed), AT (tackle) vs. EN (endurance), PA (pass) and SH (shot) vs. BL (block), plus CA (catch) for goalies. All non-HP stats cap at 99. Base Pass/Shot/Tackle costs equal PA/SH/AT.',
  rngRule:
    'Defending stats (CA, BL, and AT) roll randomly between 50% and 150% of their displayed value on every contest.',
  techcopyOdds:
    'Press Confirm while "Techcopy!" flashes white during an opponent’s marked technique. Success rate: 20% if target Lv > learner Lv · 50% if equal · 100% if target Lv < learner Lv.',
  keyTechSystem:
    'Every player has 3 Key Techniques. Learning Key Tech 1, 2, and 3 unlocks Level 1, 2, and 3 tech slots on that player’s grid; all 3 Key Techs are mandatory before Jecht Shot 2 (Tidus) or Aurochs Spirit (Wakka) can appear as prizes.',
  statusesAndPileVenom:
    '3 Blitz statuses: Poison (~33s), Nap (~53s), and Wither (~33s). Pile Venom stacks Poison up to 5× with exponential drain (4 / 16 / 64 / 256 / 1,024 HP per 0.6s) and progressively disables Shots -> Tackles -> Passes.',
  scoutLevels:
    'Lv. 1 (start): Name, Lv, team, and contract fee · Lv. 2 (10 wins): reveals full stats · Lv. 3 (20 wins): reveals equipped techniques.',
} as const;

export function registerBlitzballTechSearchDocuments(
  registerFn: (
    docs: readonly SearchDocument[],
    spoilerKeywordsMap?: Readonly<Record<string, string>>,
  ) => void,
): SearchDocument[] {
  const docs: SearchDocument[] = [];

  for (const tech of BLITZBALL_TECHNIQUES) {
    docs.push({
      id: tech.id,
      kind: 'blitz-tech',
      view: 'party',
      subTab: 'blitzball',
      title: tech.name,
      subtitle: `${tech.hpCost} HP · ${tech.acquisition} · ${tech.effect}`,
      badge: 'BLITZ TECH',
      targetId: tech.id,
      keywords: [
        tech.id,
        'blitzball technique tech',
        tech.name,
        tech.group,
        tech.hpCost,
        tech.acquisition,
        tech.effect,
        tech.notes ?? '',
      ]
        .filter(Boolean)
        .join(' '),
    });
  }

  registerFn(docs);
  return docs;
}
