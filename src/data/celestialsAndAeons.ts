import type {
  AeonEntry,
  CelestialWeaponEntry,
  NamingPlatform,
  SphereGridMode,
} from '../types/guide';

export interface CelestialMirrorStep {
  readonly order: number;
  readonly title: string;
  readonly location: string;
  readonly detail: string;
}

export const CELESTIAL_MIRROR_STEPS: readonly CelestialMirrorStep[] = [
  {
    order: 1,
    title: 'Unlock Chocobo Riding',
    location: 'Calm Lands – Northwest / Central',
    detail:
      'Speak to the Chocobo Trainer and clear the first training course (Wobbly Chocobo) so you can mount Chocobos anywhere in the Calm Lands.',
  },
  {
    order: 2,
    title: 'Jump to Remiem Temple',
    location: 'Calm Lands – Southeast Feather',
    detail:
      'Ride a Chocobo to the far southeast corner near the Macalania entrance and inspect the glowing Chocobo feather to leap across the chasm to Remiem Temple.',
  },
  {
    order: 3,
    title: 'Win the Cloudy Mirror',
    location: 'Remiem Temple – Right Track',
    detail:
      'Inspect the Chocobo on the right side of the temple exterior and win the race once. Chest count does not matter on the first win; the Cloudy Mirror overrides chest prizes.',
  },
  {
    order: 4,
    title: 'Reunite the Macalania Family',
    location: 'Macalania Woods – South & Campsite',
    detail:
      'Talk to the mother and son near the South Save Sphere, then walk east two screens and north one screen to the Campsite. Talk to the father and send him back, then talk to both parents at South until they notice their boy is missing.',
  },
  {
    order: 5,
    title: 'Forge the Celestial Mirror',
    location: 'Macalania Woods – Sparkling Crystal Path',
    detail:
      'Ascend the shimmering crystal walkway (the woman blocking the fork is now gone), take the northern branch to the large crystal bulb, speak with the boy, and present the Cloudy Mirror to transform it into the Celestial Mirror.',
  },
  {
    order: 6,
    title: 'Strict Upgrade Order at the Crystal Altar',
    location: 'Macalania Woods – Crystal Altar',
    detail:
      'Base Celestial Weapons carry only No AP. Present the Crest first to add Double Overdrive and unlock the linked Aeon Break Damage Limit while the weapon sits in inventory, then present the Sigil to replace No AP and awaken all four final abilities.',
  },
];

export const CELESTIAL_WEAPONS: readonly CelestialWeaponEntry[] = [
  {
    id: 'celestial-caladbolg',
    heroId: 'hero-tidus',
    heroName: 'Tidus',
    weaponName: 'Caladbolg',
    crestNamePs: 'Sun Crest',
    crestNameXboxSwitch: 'Sun Crest',
    sigilNamePs: 'Sun Sigil',
    sigilNameXboxSwitch: 'Sun Sigil',
    weaponLocation:
      'Calm Lands – Northwest cliff slope. Defeat the Chocobo Trainer in Catcher Chocobo with any winning time so the guard steps aside, then inspect the glyph with the Celestial Mirror. If you exit the Calm Lands before claiming it, race once more to restore access.',
    crestLocation:
      'Zanarkand Dome – The Beyond. Immediately after defeating the sanctuary boss, descend the rear staircase to warp and reveal the chest BEFORE leaving the room.',
    sigilMethod:
      'Win Catcher Chocobo in the Calm Lands with a modified time strictly under 0:0.0 (display shows 0:0.0, internal time <= -0.1s; an exact 0:0.0 fails).',
    minigameTips:
      'Catcher Chocobo math: base run takes 35–38s; each balloon subtracts 3s while each bird adds +3s plus a ~2s stun (~5s net loss). Ignore the first balloon unless it spawns strictly on your right lane so you get the inside track down the ramp. Aim for 12–13 balloons with 0 birds (under 36s) or 14–15 balloons with at most 1 bird, making crisp right-angle dodges on the final stretch.',
    hiddenFormula:
      'Ignores enemy Defense on Attack, Skills, and counterattacks (not Overdrives or Armored). Damage multiplier = (10 + floor(100 * CurHP / MaxHP)) / 110 — 100% at full HP, ~9.1% at 1 HP.',
    scalingType: 'high-hp',
    linkedAeon: null,
    abilities: [
      'Break Damage Limit',
      'Triple Overdrive',
      'Evade & Counter',
      'Magic Counter',
    ],
    recovery: 'revisitable',
    crestRecovery: 'dark-aeon-gated',
    sigilRecovery: 'revisitable',
    cutoffNote:
      'CRITICAL DARK AEON TRAP: Leaving Zanarkand Dome – The Beyond without looting the Sun Crest spawns Dark Bahamut (4,000,000 HP) directly over the chest on return!',
    checkId: 'celestial-caladbolg',
    crestCheckId: 'crest-sun',
    sigilCheckId: 'sigil-sun',
  },
  {
    id: 'celestial-nirvana',
    heroId: 'hero-yuna',
    heroName: 'Yuna',
    weaponName: 'Nirvana',
    crestNamePs: 'Moon Crest',
    crestNameXboxSwitch: 'Moon Crest',
    sigilNamePs: 'Moon Sigil',
    sigilNameXboxSwitch: 'Moon Sigil',
    weaponLocation:
      'Calm Lands – Monster Arena. Capture at least one of all 9 Calm Lands directory fiends, talk to the Arena owner to spawn the chest, and open it with the Celestial Mirror.',
    crestLocation:
      'Besaid Island – Beach. Swim east across the cove into the small tucked-away shoreline alcove. Reachable on Visit 1 or via Airship without triggering Dark Valefor (who guards the village gate, not the beach).',
    sigilMethod:
      'Obtain all 8 Aeons (including Yojimbo, Anima, and the Magus Sisters), defeat all 8 of Belgemine’s Aeons inside Remiem Temple, and choose to Send Belgemine.',
    minigameTips:
      'Charge Anima and the Magus Sisters’ Overdrives before entering Remiem Temple. Anima’s 16-hit Oblivion and Mindy’s 15-hit Passado sweep Belgemine’s entire gauntlet even at modest stats, and defeating Belgemine’s Bahamut also grants the Flower Scepter needed for the Magus Sisters.',
    hiddenFormula:
      'Ignores enemy Defense on physical attacks/Skills (not Magic or Overdrives). Damage multiplier = (10 + floor(100 * CurMP / MaxMP)) / 110 — stays at 100% effortlessly thanks to One MP Cost.',
    scalingType: 'high-mp',
    linkedAeon: 'Valefor',
    abilities: [
      'Break Damage Limit',
      'Triple Overdrive',
      'Double AP',
      'One MP Cost',
    ],
    recovery: 'revisitable',
    crestRecovery: 'revisitable',
    sigilRecovery: 'revisitable',
    cutoffNote:
      'Requires Anima (all 6 Cloister Destruction Spheres) to unlock Magus Sisters and complete Belgemine’s ladder — missing Besaid or Macalania Destruction Spheres creates a Dark Valefor / Dark Shiva roadblock.',
    checkId: 'celestial-nirvana',
    crestCheckId: 'crest-moon',
    sigilCheckId: 'sigil-moon',
  },
  {
    id: 'celestial-world-champion',
    heroId: 'hero-wakka',
    heroName: 'Wakka',
    weaponName: 'World Champion',
    crestNamePs: 'Jupiter Crest',
    crestNameXboxSwitch: 'Mercury Crest',
    sigilNamePs: 'Jupiter Sigil',
    sigilNameXboxSwitch: 'Mercury Sigil',
    weaponLocation:
      'Place third or higher in a Blitzball tournament, then show the Celestial Mirror to the bartender in Luca Café to get World Champion. Win the tournament if you also want Attack Reels when it is the first-place prize.',
    crestLocation:
      'Luca Stadium – Basement A (Besaid Aurochs’ Locker Room). Inspect the row of lockers after departing Luca for Mi’ihen Highroad (or any time afterward).',
    sigilMethod:
      'Appears with a 50% random chance as the 1st-place Blitzball League prize once Wakka has unlocked Attack Reels, Status Reels (250+ battles), and Aurochs Reels (450+ battles).',
    minigameTips:
      'Use Reset Data in the Blitzball menu right after winning Aurochs Reels to reroll the League prize pool until the Sigil appears (typically 1–3 resets). Recruit Brother (Airship), Wedge (Luca), Ropp (Mi’ihen Agency), and Jumal/Miyu, score 1 goal with Tidus’s Jecht Shot, then swim behind your own goalie to safely run out the clock.',
    hiddenFormula:
      'Ignores enemy Defense on Attack, Skills, and counterattacks (not Attack Reels Overdrive). Damage multiplier = (10 + floor(100 * CurHP / MaxHP)) / 110 — 100% at full HP, ~9.1% at 1 HP.',
    scalingType: 'high-hp',
    linkedAeon: 'Ifrit',
    abilities: [
      'Break Damage Limit',
      'Triple Overdrive',
      'Double AP',
      'Evade & Counter',
    ],
    recovery: 'revisitable',
    crestRecovery: 'revisitable',
    sigilRecovery: 'revisitable',
    checkId: 'celestial-world-champion',
    crestCheckId: 'crest-wakka',
    sigilCheckId: 'sigil-wakka',
  },
  {
    id: 'celestial-onion-knight',
    heroId: 'hero-lulu',
    heroName: 'Lulu',
    weaponName: 'Onion Knight',
    crestNamePs: 'Venus Crest',
    crestNameXboxSwitch: 'Mars Crest',
    sigilNamePs: 'Venus Sigil',
    sigilNameXboxSwitch: 'Mars Sigil',
    weaponLocation:
      'Baaj Temple (Airship Search X: 11–16, Y: 57–63, e.g. 12, 57). Defeat Geosgaeno underwater, then dive into the submerged southern alcove and press confirm against the hidden chest.',
    crestLocation:
      'Guadosalam – The Farplane. Open the chest tucked on the left side of the Farplane overlook (available immediately upon re-entering the Farplane after your first story visit, or anytime in Act 3).',
    sigilMethod:
      'Dodge 200 consecutive lightning strikes in the Thunder Plains without leaving the screen, getting hit, or reloading, then open the chest outside Rin’s Travel Agency.',
    minigameTips:
      'South Crater Trick: Equip No Encounters armor and leave Rin’s Travel Agency heading south. Find the round crater just southwest of the first lightning tower. Walk from the tower into the crater to trigger a lightning flash every time, then dodge and walk back. Count in sets of 20 and aim for 210 in case you miscount. Try turning off the sound if it distracts you from the flash.',
    hiddenFormula:
      'Ignores enemy Defense on physical doll hits (not Black Magic or Fury). Damage multiplier = (10 + floor(100 * CurMP / MaxMP)) / 110 — stays at 100% with One MP Cost unless drained by Osmose.',
    scalingType: 'high-mp',
    linkedAeon: 'Shiva',
    abilities: [
      'Break Damage Limit',
      'Triple Overdrive',
      'Magic Booster',
      'One MP Cost',
    ],
    recovery: 'revisitable',
    crestRecovery: 'revisitable',
    sigilRecovery: 'revisitable',
    checkId: 'celestial-onion-knight',
    crestCheckId: 'crest-lulu',
    sigilCheckId: 'sigil-lulu',
  },
  {
    id: 'celestial-spirit-lance',
    heroId: 'hero-kimahri',
    heroName: 'Kimahri',
    weaponName: 'Spirit Lance',
    crestNamePs: 'Saturn Crest',
    crestNameXboxSwitch: 'Jupiter Crest',
    sigilNamePs: 'Saturn Sigil',
    sigilNameXboxSwitch: 'Jupiter Sigil',
    weaponLocation:
      'Thunder Plains. Pray (Square / X / Y) at 3 glowing Qactuar Stones (South, North, and rotating stone), then follow the Qactuar Ghost in Thunder Plains – South to the ruined eastern tower and pray to materialize the chest.',
    crestLocation:
      'Mt. Gagazet – Prominence (immediately past the mountain summit boss arena). Hidden between the left-side stone pillars.',
    sigilMethod:
      'Complete BOTH Butterfly Hunt courses in Macalania Woods (Central and North) during Act 3 after acquiring the Airship, touching all 7 blue butterflies before time expires without colliding with red ones.',
    minigameTips:
      'Butterfly Hunt tip: Only attempt after gaining the Airship — earlier clears yield lesser rewards and do not grant the Sigil. The first Act 3 course cleared yields a Teleport Sphere and the second awards the Sigil. Red butterflies sit slightly closer or deeper along the path than they appear due to camera perspective; hug the inside edge of turns and stop short of screen exits after the 7th blue butterfly so you do not accidentally leave before opening the spawned chest.',
    hiddenFormula:
      'Ignores enemy Defense on Attack, Skills, and counterattacks (not Ronso Rage). Damage multiplier = (10 + floor(100 * CurHP / MaxHP)) / 110 — 100% at full HP, ~9.1% at 1 HP.',
    scalingType: 'high-hp',
    linkedAeon: 'Ixion',
    abilities: [
      'Break Damage Limit',
      'Triple Overdrive',
      'Double AP',
      'Evade & Counter',
    ],
    recovery: 'revisitable',
    crestRecovery: 'revisitable',
    sigilRecovery: 'revisitable',
    checkId: 'celestial-spirit-lance',
    crestCheckId: 'crest-kimahri',
    sigilCheckId: 'sigil-kimahri',
  },
  {
    id: 'celestial-godhand',
    heroId: 'hero-rikku',
    heroName: 'Rikku',
    weaponName: 'Godhand',
    crestNamePs: 'Mercury Crest',
    crestNameXboxSwitch: 'Venus Crest',
    sigilNamePs: 'Mercury Sigil',
    sigilNameXboxSwitch: 'Venus Sigil',
    weaponLocation:
      'Airship Password Input: Enter GODHAND to unlock the hidden Mushroom Rock landing zone, fly there, and follow the cliff path north to the chest.',
    crestLocation:
      'Bikanel Island – Sanubia Desert West. Open the chest inside a western shifting sandpit.',
    sigilMethod:
      'Complete the Cactuar Village (10 Gatekeepers) quest in Sanubia Desert West during Act 3, placing all 10 spheres into the stone monument to calm the sandstorm and open the southern chest.',
    minigameTips:
      'Cactuar Village truth: Losing any Red Light / Green Light game awards a Sphere del Perdedor instead of a Cactuar Sphere — this NEVER blocks Rikku’s Sigil! Your win count only affects the bonus northern chest (0–2 Potion, 3–5 Elixir, 6–7 Megalixir, 8–9 Friend Sphere). Gatekeeper #9 (Elio) waits on the Fahrenheit Airship exterior deck. Equip No Encounters armor to finish the entire quest in ~10 minutes.',
    hiddenFormula:
      'Ignores enemy Defense on Attack, Skills, and counterattacks (not Mix). Damage multiplier = (10 + floor(100 * CurHP / MaxHP)) / 110 — 100% at full HP, ~9.1% at 1 HP.',
    scalingType: 'high-hp',
    linkedAeon: null,
    abilities: [
      'Break Damage Limit',
      'Triple Overdrive',
      'Double AP',
      'Gillionaire',
    ],
    recovery: 'revisitable',
    crestRecovery: 'revisitable',
    sigilRecovery: 'revisitable',
    checkId: 'celestial-godhand',
    crestCheckId: 'crest-rikku',
    sigilCheckId: 'sigil-rikku',
  },
  {
    id: 'celestial-masamune',
    heroId: 'hero-auron',
    heroName: 'Auron',
    weaponName: 'Masamune',
    crestNamePs: 'Mars Crest',
    crestNameXboxSwitch: 'Saturn Crest',
    sigilNamePs: 'Mars Sigil',
    sigilNameXboxSwitch: 'Saturn Sigil',
    weaponLocation:
      'First collect the Rusty Sword at the eastern dead-end of Calm Lands – Gorge Bottom (outside Cavern of the Stolen Fayth). Next, take the northwest lift near the Djose end of Mushroom Rock Road to Lord Mi’ihen’s statue, insert the Rusty Sword, and inspect the revealed wall glyph with the Celestial Mirror.',
    crestLocation:
      'Mi’ihen Highroad – Oldroad South. Open the chest at the far southern dead-end (beside the Mi’ihen Jecht Sphere).',
    sigilMethod:
      'Unlock any 10 combined Area Conquest and/or Species Conquest creations at the Calm Lands Monster Arena, then speak with the Arena owner.',
    minigameTips:
      'Fastest 10-creation unlock: complete 6–7 early Area Conquests (Besaid, Kilika, Mi’ihen, Mushroom Rock, Djose, Thunder Plains, Calm Lands) while capturing 3–4 copies of Wolves, Flans, Elements, and Eyes for Species Conquests (Fenrir, Jumbo Flan, Nega Elemental, One-Eye). When approaching Lord Mi’ihen’s statue from Djose Highroad, stay north of the Mi’ihen entrance so you do not trigger the Dark Magus Sisters chase.',
    hiddenFormula:
      'ONLY Celestial Weapon with inverse low-HP scaling (HD Remaster / PAL / Int): Damage multiplier = (130 - floor(100 * CurHP / MaxHP)) / 60 — 50% at full HP, 100% at 70% HP, 200% at 10% HP, and 216.7% at 1 HP! (Original NA/JP PS2 was double: 100% to 433%.)',
    scalingType: 'inverse-low-hp',
    linkedAeon: 'Yojimbo',
    abilities: [
      'Break Damage Limit',
      'Triple Overdrive',
      'First Strike',
      'Counterattack',
    ],
    recovery: 'revisitable',
    crestRecovery: 'revisitable',
    sigilRecovery: 'revisitable',
    cutoffNote:
      'Approach Mushroom Rock Road from the Djose Highroad side in Act 3 to avoid stumbling into the Dark Magus Sisters ambush near the Mi’ihen entrance.',
    checkId: 'celestial-masamune',
    crestCheckId: 'crest-auron',
    sigilCheckId: 'sigil-auron',
  },
];

export function getCrestName(
  entry: CelestialWeaponEntry,
  platform: NamingPlatform,
): string {
  return platform === 'xbox-switch'
    ? entry.crestNameXboxSwitch
    : entry.crestNamePs;
}

export function getSigilName(
  entry: CelestialWeaponEntry,
  platform: NamingPlatform,
): string {
  return platform === 'xbox-switch'
    ? entry.sigilNameXboxSwitch
    : entry.sigilNamePs;
}

export const AEONS: readonly AeonEntry[] = [
  {
    id: 'aeon-valefor',
    no: 1,
    name: 'Valefor',
    optional: false,
    templeOrLocation: 'Besaid Temple (Act 1 Story)',
    acquisition:
      'Automatically obtained upon completing the Besaid Cloister of Trials.',
    element: 'Non-Elemental',
    specialAbility: 'Sonic Wings (single-target damage + CTB Delay)',
    overdrive: 'Energy Ray (AoE non-elemental magic)',
    secondOverdrive: 'Energy Blast',
    secondOverdriveNote:
      'Return to Besaid Village before departing on the S.S. Liki (or before Act 3), speak to the item shop clerk about her dog digging something up, then inspect the dog near the Weaver’s Tent. Waiting until Act 3 places Dark Valefor (800,000 HP) in front of the village!',
    bdlSource: 'Nirvana + Moon Crest (Yuna)',
    recovery: 'automatic',
    cutoffNote:
      'Energy Blast becomes Dark-Aeon-gated by Dark Valefor once the Airship is acquired in Act 3.',
    checkId: 'aeon-valefor',
  },
  {
    id: 'aeon-ifrit',
    no: 2,
    name: 'Ifrit',
    optional: false,
    templeOrLocation: 'Kilika Temple (Act 1 Story)',
    acquisition:
      'Automatically obtained upon completing the Kilika Cloister of Trials.',
    element: 'Fire (Absorbs Fire; heals via self-cast Fire)',
    specialAbility: 'Meteor Strike (non-elemental, ignores Protect)',
    overdrive: 'Hellfire (AoE Fire magic)',
    bdlSource: 'World Champion + Jupiter / Mercury Crest (Wakka)',
    recovery: 'automatic',
    checkId: 'aeon-ifrit',
  },
  {
    id: 'aeon-ixion',
    no: 3,
    name: 'Ixion',
    optional: false,
    templeOrLocation: 'Djose Temple (Act 1 Story)',
    acquisition:
      'Automatically obtained upon completing the Djose Cloister of Trials.',
    element: 'Lightning (Absorbs Lightning; heals via self-cast Thunder)',
    specialAbility: 'Aerospark (single-target damage + Dispel)',
    overdrive: 'Thor’s Hammer (AoE Lightning magic)',
    bdlSource: 'Spirit Lance + Saturn / Jupiter Crest (Kimahri)',
    recovery: 'automatic',
    checkId: 'aeon-ixion',
  },
  {
    id: 'aeon-shiva',
    no: 4,
    name: 'Shiva',
    optional: false,
    templeOrLocation: 'Macalania Temple (Act 1 Story)',
    acquisition:
      'Automatically obtained upon completing the Macalania Cloister of Trials.',
    element: 'Ice (Absorbs Ice; heals via self-cast Blizzard)',
    specialAbility: 'Heavenly Strike (single-target damage + Threaten/Delay)',
    overdrive: 'Diamond Dust (AoE Ice magic)',
    bdlSource: 'Onion Knight + Venus / Mars Crest (Lulu)',
    recovery: 'automatic',
    checkId: 'aeon-shiva',
  },
  {
    id: 'aeon-bahamut',
    no: 5,
    name: 'Bahamut',
    optional: false,
    templeOrLocation: 'Bevelle Temple (Act 2 Story)',
    acquisition:
      'Automatically obtained upon completing the Bevelle Cloister of Trials.',
    element: 'Non-Elemental',
    specialAbility: 'Impulse (AoE physical + ignores Defense)',
    overdrive: 'Mega Flare (AoE non-elemental magic, ignores Magic Defense)',
    bdlSource: 'Native Break Damage Limit',
    recovery: 'automatic',
    checkId: 'aeon-bahamut',
  },
  {
    id: 'aeon-yojimbo',
    no: 6,
    name: 'Yojimbo',
    optional: true,
    templeOrLocation: 'Cavern of the Stolen Fayth (Calm Lands Gorge Bottom)',
    acquisition:
      'Traverse the Cavern of the Stolen Fayth, defeat boss Yojimbo (33,000 HP), ride the teleporter to the Chamber of the Fayth, select Option 3, and negotiate his hiring fee.',
    element: 'Non-Elemental',
    specialAbility: 'Pay Gil -> Daigoro / Kozuka / Wakizashi / Zanmato',
    overdrive:
      'No separate Overdrive attack — a full Overdrive gauge adds +20 flat Motivation toward Zanmato!',
    bdlSource: 'Masamune + Mars / Saturn Crest (Auron)',
    recovery: 'revisitable',
    cutoffNote:
      'Dialogue choice is PERMANENT on that save file! Always pick Option 3 ("To defeat the most powerful of enemies") for boss Zanmato math. Re-entering the cave after recruiting him spawns Dark Yojimbo.',
    yojimboNotes:
      'Option 3 starts at 250,000 Gil (full hiring multiplier, boss resistance 0.8 for standard bosses and 0.4 for Dark Aeons and Penance). Wait 5–8s before bids 2–4. Exact minimum haggle: 178,931 Gil (250,000 ask -> offer 125,001 -> 225,000 -> offer 157,501 -> 211,500 -> offer 148,051 -> 198,810 -> offer 178,931 at 90%, waiting 5–8s before each counteroffer; or 125,001 -> 112,501 -> 141,751 -> accept his 190,350 Gil ask as a comfortable ~190k–197k buffer). Compatibility (0–255, starts 128): 0 Gil -20, KO -10, Turn-1 Dismiss -3, Daigoro -1, Kozuka 0, Single Wakizashi +1, AoE Wakizashi +3, Zanmato +4. Motivation scales from (Compatibility + power-of-2 Gil tier: 64, 128, 256, 512, 1,024, 4,096, 16,384, 65,536) × boss resistance + Overdrive (+20) + a random roll from 0 to 63; reaching 80 triggers Zanmato!',
    checkId: 'aeon-yojimbo',
  },
  {
    id: 'aeon-anima',
    no: 7,
    name: 'Anima',
    optional: true,
    templeOrLocation: 'Baaj Temple (Airship Search X: 11–16, Y: 57–63)',
    acquisition:
      'Defeat Geosgaeno underwater, swim into Baaj Temple, and ignite all 6 Cloister Destruction Sphere statues (Besaid, Kilika, Djose, Macalania, Bevelle [automatic], and Zanarkand [revisit White Squares]) to unseal the Chamber of the Fayth.',
    element: 'Non-Elemental',
    specialAbility: 'Pain (heavy physical + guaranteed Death unless immune)',
    overdrive:
      'Oblivion (16-hit AoE physical in HD Remaster — up to 1,599,984 damage!)',
    bdlSource: 'Native Break Damage Limit',
    recovery: 'dark-aeon-gated',
    cutoffNote:
      'Missing Besaid or Macalania’s Destruction Sphere on Visit 1 forces you to defeat Dark Valefor (800,000 HP) or Dark Shiva (1,100,000 HP) before unlocking Anima.',
    checkId: 'aeon-anima',
  },
  {
    id: 'aeon-magus-sisters',
    no: 8,
    name: 'Magus Sisters',
    optional: true,
    templeOrLocation: 'Remiem Temple (Chamber of the Fayth)',
    acquisition:
      'Acquire all 7 prior Aeons (including Yojimbo & Anima), earn the Flower Scepter by defeating Belgemine’s Bahamut, earn the Blossom Crown by capturing 1 of all 12 Mt. Gagazet fiends, and unseal the door behind Belgemine.',
    element: 'Non-Elemental (Cindy, Sandy, and Mindy fight together)',
    specialAbility:
      'Camisade (Cindy), Razzia (Sandy), Passado (Mindy — 15 hits!)',
    overdrive:
      'Delta Attack (6-hit AoE non-elemental in HD Remaster; scales with Cindy’s Strength & Luck)',
    bdlSource: 'Native Break Damage Limit',
    recovery: 'revisitable',
    cutoffNote:
      'Requires Anima and Yojimbo first; grants the Delta Attack! and Summon Master trophies.',
    checkId: 'aeon-magus-sisters',
  },
];

export interface YojimboPaymentBracket {
  readonly gil: number;
  readonly bonus: number;
  readonly useCase: string;
}

export const YOJIMBO_GUIDE = {
  recommendedChoice: 'Option 3: "To defeat the most powerful of enemies"',
  hagglePathStandard: '250,000 ask -> 125,001 -> 112,501 -> 141,751 -> accept 190,350 Gil',
  hagglePathAggressive:
    '250,000 ask -> 125,001 -> 157,501 -> 148,051 -> offer 178,931 Gil (90% of 198,810 — wait 5–8s before each bid)',
  formula:
    'Motivation = (floor(Compat / 10) + floor(log2(Payment / 4)) * 4) * HiringMod * ZanmatoRes + OverdriveBonus(+20) + rand(0..63)',
  zanmatoThreshold: 80,
  compatibilityDeltas: [
    { action: 'Zanmato', delta: '+4' },
    { action: 'AoE Wakizashi', delta: '+3' },
    { action: 'Single Wakizashi', delta: '+1' },
    { action: 'Kozuka', delta: '0' },
    { action: 'Daigoro', delta: '-1' },
    { action: 'Immediate Turn-1 Dismiss', delta: '-3' },
    { action: 'Yojimbo KO’d', delta: '-10' },
    { action: 'Pay 0 Gil (Dismiss)', delta: '-20' },
  ] as readonly { readonly action: string; readonly delta: string }[],
  paymentBrackets: [
    { gil: 256, bonus: 24, useCase: 'Fast Compatibility farming on Besaid randoms' },
    { gil: 1024, bonus: 32, useCase: 'Reliable AoE Wakizashi on standard fiends' },
    { gil: 4096, bonus: 40, useCase: 'High Zanmato odds vs. story / Arena bosses (ZL 1–3)' },
    { gil: 16384, bonus: 48, useCase: 'Optimal superboss tier (~50% Zanmato w/ 255 Compat + Grand Summon)' },
    { gil: 65536, bonus: 56, useCase: 'Peak value bracket vs. ZL 5–6 Dark Aeons & Penance' },
    { gil: 262144, bonus: 64, useCase: 'Diminishing returns; only +8 Motivation over 65,536 Gil' },
  ] as readonly YojimboPaymentBracket[],
} as const;

export interface SphereGridVariantInfo {
  readonly mode: SphereGridMode;
  readonly label: string;
  readonly totalNodes: number;
  readonly abilityNodes: number;
  readonly editableNodes: number;
  readonly breakdown: string;
  readonly bestFor: string;
}

export interface StatMaxTarget {
  readonly stat: string;
  readonly targetValue: string;
  readonly nodesNeeded: string;
  readonly arenaSource: string;
  readonly mathNote: string;
}

export const SPHERE_GRID_GUIDE = {
  grids: [
    {
      mode: 'standard',
      label: 'Standard Sphere Grid (HD / International)',
      totalNodes: 860,
      abilityNodes: 85,
      editableNodes: 775,
      breakdown: '507 stat + 77 lock + 191 empty (+ 85 unremovable ability nodes)',
      bestFor:
        'Maximum stat headroom (99,999 HP + 255 Magic + 230 Luck) and guided classic party roles for first-time players.',
    },
    {
      mode: 'expert',
      label: 'Expert Sphere Grid (HD / International)',
      totalNodes: 805,
      abilityNodes: 85,
      editableNodes: 720,
      breakdown: '443 stat + 52 lock + 225 empty (+ 85 unremovable ability nodes)',
      bestFor:
        'It’s easier to teach Kimahri Steal and Use or teach Yuna black magic. It also has 55 fewer spaces to fill for Sphere Master and Perfect Sphere Master.',
    },
  ] as readonly SphereGridVariantInfo[],
  donTonberrySetup: {
    weapon:
      'Farm 3-slot Triple AP weapons from One-Eye (Species Conquest: 4 of each Eye fiend), then customize Overdrive -> AP (10x Door to Tomorrow) + Triple Overdrive (30x Winning Formula; or Double Overdrive via 30x Underdog’s Secret).',
    armor:
      'Auto-Haste + Auto-Phoenix. NEVER equip Break HP Limit — lower Max HP drastically boosts Stoic and Comrade Overdrive conversion!',
    overdriveModes:
      'Set Stoic on the character with the highest total fiend kills (Don Tonberry’s Karma counter deals 100 * Kills up to 99,999), and set Comrade on the other two party members.',
    loop:
      'Attack Don Tonberry with the Stoic character -> eat Karma -> Auto-Phoenix revives -> repeat until Don Tonberry steps forward 4 times and stops countering -> ensure the Stoic attacker is alive -> Flee! Yields ~1–2M AP (0 to 99 Sphere Levels) in ~2 minutes.',
    redSphereRefill:
      'Use a Power, Mana, Speed, or Ability Distiller (or the matching Extract skill) on Kottos, then finish with an Overkill. Each fight takes about 15 seconds and has an 87.5% (7/8) chance of 40 red spheres or a 12.5% (1/8) chance of 2 Dark Matter.',
  },
  statMaxTargets: [
    {
      stat: 'Strength',
      targetValue: '255',
      nodesNeeded: '63 (+4 nodes)',
      arenaSource: 'Juggernaut (Species Conquest)',
      mathNote: 'Guarantees 99,999 Quick Hits with Celestial Weapons on almost every foe.',
    },
    {
      stat: 'Defense',
      targetValue: '255',
      nodesNeeded: '63 (+4 nodes)',
      arenaSource: 'Tanket (Species Conquest)',
      mathNote: 'Mandatory for surviving Penance Obliteration and Dark Aeon physicals at 9,999 HP.',
    },
    {
      stat: 'Magic Defense',
      targetValue: '255',
      nodesNeeded: '63 (+4 nodes)',
      arenaSource: 'One-Eye (Species Conquest)',
      mathNote: 'Fastest purple sphere to farm; also ideal filler for Perfect Sphere Master empty nodes.',
    },
    {
      stat: 'Agility',
      targetValue: '170+ (cap)',
      nodesNeeded: '42 (+4 nodes)',
      arenaSource: 'Fenrir (Species Conquest)',
      mathNote:
        'Agility 170 through 255 shares the exact same minimum CTB tick speed; only First Strike affects opening turn order past 170.',
    },
    {
      stat: 'Luck',
      targetValue: '85–130 (budget) / 230 (perfect)',
      nodesNeeded: '21–32 (budget) / 54 (perfect)',
      arenaSource: 'Greater Sphere (Luck) + Earth Eater (Fortune Spheres)',
      mathNote:
        'Luck replaces BOTH Accuracy and Evasion! At 114+ Luck you reliably hit Dark Yojimbo/Bahamut; at 230 Luck you achieve 100% hit & crit against Dark Mindy and can delete Accuracy down to 0 nodes.',
    },
    {
      stat: 'Evasion & Accuracy',
      targetValue: '60 Eva / 0 Acc (at 230 Luck)',
      nodesNeeded: '14 Eva / 0 Acc',
      arenaSource: 'Pteryx (Evasion) / Hornet (Accuracy)',
      mathNote:
        'Combined Luck + Evasion >= 290 dodges every evadable attack in FFX (including Dark Ixion). If using budget 85–120 Luck, keep higher Evasion/Accuracy and use Aim x5 in battle.',
    },
    {
      stat: 'HP & MP',
      targetValue: '9,999 HP (recommended) or 99,999 HP / 999 MP',
      nodesNeeded: '0 new HP/MP spheres without Clear Spheres (native nodes exceed 9,999 HP & 999 MP), or 33 HP (9,999) / 333 HP (99,999) & 25 MP if clearing',
      arenaSource: 'Ironclad (HP +300) / Vidatu (MP +40)',
      mathNote:
        '9,999 HP comfortably clears all Dark Aeons, Nemesis, and Penance with Auto-Protect + Auto-Potion + Defense +20% and avoids long HP Sphere grinds.',
    },
    {
      stat: 'Magic',
      targetValue: '255 (both grids fit 255 Magic even at 99,999 HP!)',
      nodesNeeded: '63 (+4 nodes on Standard or Expert)',
      arenaSource: 'Jumbo Flan (Species Conquest — use Anima Pain / Doublecast Ultima)',
      mathNote: 'Optional for physical Quick Hit endgame; boosts Aeon magic, Doublecast Ultima, and Auto-Life healing.',
    },
  ] as readonly StatMaxTarget[],
  trophyTip:
    'Sphere Master & Perfect Sphere Master require EVERY node on the grid — including all Empty Nodes and Lock Nodes — to be filled and activated (Clear Spheres cost 10,000 Gil after capturing 5 of every fiend). For trophies without full 99,999 HP maxing, fill empty nodes quickly with One-Eye Magic Def Spheres.',
} as const;
