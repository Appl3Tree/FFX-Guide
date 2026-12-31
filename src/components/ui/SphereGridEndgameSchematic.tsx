import type { KeyboardEvent } from 'react';
import {
  ARENA_CREATIONS,
  CAPTURE_REGIONS,
  DARK_AEONS,
  PENANCE_DOSSIER,
} from '../../data/arenaAndSuperbosses';
import type { NavigationTarget, SphereGridMode } from '../../types/guide';

export interface SphereGridEndgameSchematicProps {
  checked: Record<string, boolean>;
  sphereGridMode: SphereGridMode;
  onChangeSphereGridMode?: (mode: SphereGridMode) => void;
  onNavigate?: (target: NavigationTarget) => void;
}

function handleSvgKeyDown(e: KeyboardEvent<SVGGElement>, action: () => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    action();
  }
}

export function SphereGridEndgameSchematic({
  checked,
  sphereGridMode,
  onChangeSphereGridMode,
  onNavigate,
}: SphereGridEndgameSchematicProps) {
  const capturesDone = CAPTURE_REGIONS.filter(
    (r) => checked[r.checkId] === true,
  ).length;
  const creationsDone = ARENA_CREATIONS.filter(
    (a) => checked[a.checkId] === true,
  ).length;
  const oneEyeDone = checked['arena-one-eye'] === true;
  const donTonberryDone = checked['arena-don-tonberry'] === true;
  const kottosDone = checked['arena-kottos'] === true;
  const darkAeonsDone = DARK_AEONS.filter(
    (d) => checked[d.checkId] === true,
  ).length;
  const penanceDone = checked[PENANCE_DOSSIER.checkId] === true;
  const nemesisDone = checked['arena-nemesis'] === true;
  const superbossesDone = (penanceDone ? 1 : 0) + (nemesisDone ? 1 : 0);

  const isStandard = sphereGridMode === 'standard';
  const gridBadgeText = isStandard
    ? 'STANDARD · 860 / 775 EDIT'
    : 'EXPERT · 805 / 720 EDIT';
  const gridDetailLine = isStandard
    ? 'Standard Grid: 860 total (775 editable)'
    : 'Expert Grid: 805 total (720 editable)';

  const jump = (target: NavigationTarget) => {
    onNavigate?.(target);
  };

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox="0 0 980 400"
        className="h-auto w-full min-w-[700px] select-none"
        role="group"
        aria-label={`Endgame Sphere Grid stat-maxing and Monster Arena power loop for ${
          isStandard ? 'Standard' : 'Expert'
        } Grid. ${capturesDone} of 13 capture regions, ${creationsDone} of 35 arena creations, ${darkAeonsDone} of 8 Dark Aeon groups, and ${superbossesDone} of 2 final superbosses cleared.`}
      >
        {/* Outer Plate */}
        <rect
          x="4"
          y="4"
          width="972"
          height="392"
          rx="10"
          strokeWidth="2"
          className="svg-bg"
        />

        {/* Header Bar */}
        <rect
          x="18"
          y="16"
          width="944"
          height="42"
          rx="6"
          strokeWidth="1.5"
          className="svg-bg-inner"
        />
        <text x="32" y="42" fontSize="14.5" className="svg-title">
          ENDGAME SPHERE GRID &amp; ARENA POWER LOOP
        </text>

        {/* Live Interactive Sphere Grid Mode Toggle Pill */}
        <g
          role="button"
          tabIndex={0}
          aria-label={`Active Sphere Grid: ${gridBadgeText}. Activate to toggle between Standard and Expert Grid.`}
          onClick={() =>
            onChangeSphereGridMode?.(isStandard ? 'expert' : 'standard')
          }
          onKeyDown={(e) =>
            handleSvgKeyDown(e, () =>
              onChangeSphereGridMode?.(isStandard ? 'expert' : 'standard'),
            )
          }
          className="cursor-pointer"
        >
          <rect
            x="718"
            y="24"
            width="230"
            height="26"
            rx="13"
            strokeWidth="1.2"
            className={isStandard ? 'svg-aqua-badge' : 'svg-pyrefly-badge'}
          />
          <text
            x="833"
            y="41"
            textAnchor="middle"
            fontSize="10.8"
            fontWeight="700"
            className="fill-white dark:fill-slate-950"
          >
            {gridBadgeText}
          </text>
        </g>

        {/* Row 1 Connectors (Left -> Right) */}
        <line x1="238" y1="138" x2="262" y2="138" strokeWidth="2.5" className="svg-route-line" />
        <polygon points="255,133 262,138 255,143" className="fill-[#0c4a6e] dark:fill-[#38bdf8]" />

        <line x1="482" y1="138" x2="506" y2="138" strokeWidth="2.5" className="svg-route-line" />
        <polygon points="499,133 506,138 499,143" className="fill-[#0c4a6e] dark:fill-[#38bdf8]" />

        <line x1="726" y1="138" x2="750" y2="138" strokeWidth="2.5" className="svg-route-line" />
        <polygon points="743,133 750,138 743,143" className="fill-[#0c4a6e] dark:fill-[#38bdf8]" />

        {/* Row 1 -> Row 2 Step-Down Connector */}
        <path
          d="M856 206 L856 226 L176 226 L176 244"
          strokeWidth="2.2"
          strokeDasharray="6 4"
          className="svg-route-branch"
        />
        <polygon points="171,238 176,245 181,238" className="fill-[#0f766e] dark:fill-[#22d3ee]" />

        {/* Row 2 Connectors (Left -> Right) */}
        <line x1="358" y1="312" x2="386" y2="312" strokeWidth="2.5" className="svg-route-line" />
        <polygon points="379,307 386,312 379,317" className="fill-[#0c4a6e] dark:fill-[#38bdf8]" />

        <line x1="658" y1="312" x2="686" y2="312" strokeWidth="2.5" className="svg-route-line" />
        <polygon points="679,307 686,312 679,317" className="fill-[#0c4a6e] dark:fill-[#38bdf8]" />

        {/* STAGE 1: 102 Captures */}
        <g
          role="button"
          tabIndex={0}
          aria-label={`Stage 1: 102 Fiend Captures across 13 Regions. ${capturesDone} of 13 regions complete. Open Monster Arena Captures.`}
          onClick={() => jump({ view: 'arena', subTab: 'captures' })}
          onKeyDown={(e) =>
            handleSvgKeyDown(e, () =>
              jump({ view: 'arena', subTab: 'captures' }),
            )
          }
          className="cursor-pointer"
        >
          <rect
            x="18"
            y="72"
            width="220"
            height="134"
            rx="8"
            strokeWidth="1.6"
            className={capturesDone === 13 ? 'svg-card-done' : 'svg-card'}
          />
          <text x="30" y="94" fontSize="10.5" className="svg-mono">
            STEP 1 · MONSTER ARENA
          </text>
          <text x="30" y="116" fontSize="13.5" className="svg-title">
            102 Fiend Captures
          </text>
          <text x="30" y="137" fontSize="10.8" className="svg-sublabel">
            13 Directory Regions (10× each)
          </text>
          <text x="30" y="154" fontSize="10.8" className="svg-sublabel">
            Unlocks Clear Spheres &amp; 35 Bosses
          </text>
          <line x1="30" y1="170" x2="226" y2="170" strokeWidth="1" className="svg-accent-stroke" />
          <text x="30" y="191" fontSize="11" className="svg-label">
            Regions Cleared
          </text>
          <text x="226" y="191" textAnchor="end" fontSize="11.5" className="svg-mono">
            {capturesDone}/13
          </text>
        </g>

        {/* STAGE 2: One-Eye Triple AP */}
        <g
          role="button"
          tabIndex={0}
          aria-label={`Stage 2: One-Eye Triple AP Weapons. Status: ${oneEyeDone ? 'Cleared' : 'Pending'}. Open One-Eye in Arena Creations.`}
          onClick={() =>
            jump({ view: 'arena', subTab: 'creations', targetId: 'arena-one-eye' })
          }
          onKeyDown={(e) =>
            handleSvgKeyDown(e, () =>
              jump({
                view: 'arena',
                subTab: 'creations',
                targetId: 'arena-one-eye',
              }),
            )
          }
          className="cursor-pointer"
        >
          <rect
            x="262"
            y="72"
            width="220"
            height="134"
            rx="8"
            strokeWidth="1.6"
            className={oneEyeDone ? 'svg-card-done' : 'svg-card'}
          />
          <text x="274" y="94" fontSize="10.5" className="svg-mono">
            STEP 2 · AP WEAPON DROP
          </text>
          <text x="274" y="116" fontSize="13.5" className="svg-title">
            One-Eye · Triple AP
          </text>
          <text x="274" y="137" fontSize="10.8" className="svg-sublabel">
            4× of every Eye fiend (150K HP)
          </text>
          <text x="274" y="154" fontSize="10.8" className="svg-sublabel">
            Drops 3-Slot Triple AP + MDef +4
          </text>
          <line x1="274" y1="170" x2="470" y2="170" strokeWidth="1" className="svg-accent-stroke" />
          <text x="274" y="191" fontSize="11" className="svg-label">
            Creation Status
          </text>
          <text x="470" y="191" textAnchor="end" fontSize="11" className="svg-mono">
            {oneEyeDone ? 'CLEARED' : 'PENDING'}
          </text>
        </g>

        {/* STAGE 3: Don Tonberry 99 S.Lv */}
        <g
          role="button"
          tabIndex={0}
          aria-label={`Stage 3: Don Tonberry 99 Sphere Levels via Overdrive to AP. Status: ${donTonberryDone ? 'Cleared' : 'Pending'}. Open Don Tonberry in Arena Creations.`}
          onClick={() =>
            jump({
              view: 'arena',
              subTab: 'creations',
              targetId: 'arena-don-tonberry',
            })
          }
          onKeyDown={(e) =>
            handleSvgKeyDown(e, () =>
              jump({
                view: 'arena',
                subTab: 'creations',
                targetId: 'arena-don-tonberry',
              }),
            )
          }
          className="cursor-pointer"
        >
          <rect
            x="506"
            y="72"
            width="220"
            height="134"
            rx="8"
            strokeWidth="1.6"
            className={donTonberryDone ? 'svg-card-done' : 'svg-card'}
          />
          <text x="518" y="94" fontSize="10.5" className="svg-mono">
            STEP 3 · OVERDRIVE → AP
          </text>
          <text x="518" y="116" fontSize="13.5" className="svg-title">
            Don Tonberry · 99 S.Lv
          </text>
          <text x="518" y="137" fontSize="10.8" className="svg-sublabel">
            Stoic Attacker + 2× Comrade Allies
          </text>
          <text x="518" y="154" fontSize="10" className="svg-sublabel">
            Auto-Phoenix · Low Max HP (No BHPL)
          </text>
          <line x1="518" y1="170" x2="714" y2="170" strokeWidth="1" className="svg-accent-stroke" />
          <text x="518" y="191" fontSize="11" className="svg-label">
            Creation Status
          </text>
          <text x="714" y="191" textAnchor="end" fontSize="11" className="svg-mono">
            {donTonberryDone ? 'CLEARED' : 'PENDING'}
          </text>
        </g>

        {/* STAGE 4: Kottos 40x Red Spheres */}
        <g
          role="button"
          tabIndex={0}
          aria-label={`Stage 4: Kottos 40 Red Spheres refill via Distiller Overkill. Status: ${kottosDone ? 'Cleared' : 'Pending'}. Open Kottos in Arena Creations.`}
          onClick={() =>
            jump({ view: 'arena', subTab: 'creations', targetId: 'arena-kottos' })
          }
          onKeyDown={(e) =>
            handleSvgKeyDown(e, () =>
              jump({
                view: 'arena',
                subTab: 'creations',
                targetId: 'arena-kottos',
              }),
            )
          }
          className="cursor-pointer"
        >
          <rect
            x="750"
            y="72"
            width="212"
            height="134"
            rx="8"
            strokeWidth="1.6"
            className={kottosDone ? 'svg-card-done' : 'svg-card'}
          />
          <text x="762" y="94" fontSize="10.5" className="svg-mono">
            STEP 4 · SPHERE REFILL
          </text>
          <text x="762" y="116" fontSize="13.5" className="svg-title">
            Kottos · 40× Red
          </text>
          <text x="762" y="137" fontSize="10.8" className="svg-sublabel">
            Power / Mana / Speed / Ability
          </text>
          <text x="762" y="154" fontSize="10.8" className="svg-sublabel">
            Distiller + Overkill = 40× Spheres
          </text>
          <line x1="762" y1="170" x2="950" y2="170" strokeWidth="1" className="svg-accent-stroke" />
          <text x="762" y="191" fontSize="11" className="svg-label">
            Arena Creations
          </text>
          <text x="950" y="191" textAnchor="end" fontSize="11.5" className="svg-mono">
            {creationsDone}/35
          </text>
        </g>

        {/* STAGE 5: Stat Caps */}
        <g
          role="button"
          tabIndex={0}
          aria-label={`Stage 5: Endgame Stat Caps on ${gridDetailLine}. 255 Strength, Defense, Magic Defense, 170 Agility, 230 Luck, 60 Evasion, 0 Accuracy. Open Arena Creations.`}
          onClick={() => jump({ view: 'arena', subTab: 'creations' })}
          onKeyDown={(e) =>
            handleSvgKeyDown(e, () =>
              jump({ view: 'arena', subTab: 'creations' }),
            )
          }
          className="cursor-pointer"
        >
          <rect
            x="18"
            y="246"
            width="340"
            height="134"
            rx="8"
            strokeWidth="1.6"
            className="svg-card"
          />
          <text x="30" y="268" fontSize="10.5" className="svg-mono">
            STEP 5 · OPTIMAL ENDGAME STAT CAPS
          </text>
          <text x="30" y="290" fontSize="13.5" className="svg-title">
            255 Str/Def/MDef · 170 Agi
          </text>
          <text x="30" y="311" fontSize="11" className="svg-sublabel">
            230 Luck · 60 Eva · 0 Acc (100% Hit &amp; Crit)
          </text>
          <text x="30" y="328" fontSize="10" className="svg-sublabel">
            Juggernaut · Tanket · Fenrir · Greater Sphere · Earth Eater
          </text>
          <line x1="30" y1="344" x2="346" y2="344" strokeWidth="1" className="svg-accent-stroke" />
          <text x="30" y="365" fontSize="10.8" className="svg-mono">
            {gridDetailLine}
          </text>
        </g>

        {/* STAGE 6: 8 Dark Aeon Groups */}
        <g
          role="button"
          tabIndex={0}
          aria-label={`Stage 6: 8 Dark Aeon Groups. ${darkAeonsDone} of 8 cleared. Open Dark Aeons & Penance.`}
          onClick={() => jump({ view: 'arena', subTab: 'dark-aeons' })}
          onKeyDown={(e) =>
            handleSvgKeyDown(e, () =>
              jump({ view: 'arena', subTab: 'dark-aeons' }),
            )
          }
          className="cursor-pointer"
        >
          <rect
            x="386"
            y="246"
            width="272"
            height="134"
            rx="8"
            strokeWidth="1.6"
            className={darkAeonsDone === 8 ? 'svg-card-done' : 'svg-card-dark-aeon'}
          />
          <text x="398" y="268" fontSize="10.5" className="svg-mono">
            STEP 6 · SUPERBOSS GAUNTLET
          </text>
          <text x="398" y="290" fontSize="13.5" className="svg-title">
            8 Dark Aeon Groups
          </text>
          <text x="398" y="311" fontSize="10.8" className="svg-sublabel">
            2× Ixion · 5× Yojimbo Ribbon Farm
          </text>
          <text x="398" y="328" fontSize="10.8" className="svg-sublabel">
            Chase-Split Magus Sisters · Anima 8M
          </text>
          <line x1="398" y1="344" x2="646" y2="344" strokeWidth="1" className="svg-accent-stroke" />
          <text x="398" y="365" fontSize="11" className="svg-label">
            Dark Aeons Defeated
          </text>
          <text x="646" y="365" textAnchor="end" fontSize="11.5" className="svg-mono">
            {darkAeonsDone}/8
          </text>
        </g>

        {/* STAGE 7: Penance 12M & Nemesis 10M */}
        <g
          role="button"
          tabIndex={0}
          aria-label={`Stage 7: Penance 12 Million HP and Nemesis 10 Million HP. ${superbossesDone} of 2 defeated. Open Penance Strategy.`}
          onClick={() =>
            jump({ view: 'arena', subTab: 'dark-aeons', targetId: 'boss-penance' })
          }
          onKeyDown={(e) =>
            handleSvgKeyDown(e, () =>
              jump({
                view: 'arena',
                subTab: 'dark-aeons',
                targetId: 'boss-penance',
              }),
            )
          }
          className="cursor-pointer"
        >
          <rect
            x="686"
            y="246"
            width="276"
            height="134"
            rx="8"
            strokeWidth="1.6"
            className={superbossesDone === 2 ? 'svg-card-done' : 'svg-card-ponr'}
          />
          <text x="698" y="268" fontSize="10.5" className="svg-mono">
            STEP 7 · FINAL SUPERBOSSES
          </text>
          <text x="698" y="290" fontSize="13.5" className="svg-title">
            Penance 12M &amp; Nemesis 10M
          </text>
          <text x="698" y="311" fontSize="10.8" className="svg-sublabel">
            Auto-Haste · Protect · Potion · Def +20%
          </text>
          <text x="698" y="328" fontSize="10.8" className="svg-sublabel">
            Stagger Arms · Dispel Immolation
          </text>
          <line x1="698" y1="344" x2="950" y2="344" strokeWidth="1" className="svg-accent-stroke" />
          <text x="698" y="365" fontSize="11" className="svg-label">
            Penance &amp; Nemesis
          </text>
          <text x="950" y="365" textAnchor="end" fontSize="11.5" className="svg-mono">
            {superbossesDone}/2
          </text>
        </g>
      </svg>
    </div>
  );
}
