import type { KeyboardEvent } from 'react';
import { evaluateGate } from '../../data/progressIds';
import { WALKTHROUGH_STEPS } from '../../data/walkthrough';
import type { PilgrimageAct, PlaystyleMode } from '../../types/guide';

export interface PilgrimageRoutePonrSchematicProps {
  checked: Record<string, boolean>;
  playstyle: PlaystyleMode;
  spoilerSafe: boolean;
  onJumpToStep: (stepId: string) => void;
}

interface GateCardMeta {
  readonly stepId: string;
  readonly actTag: string;
  readonly safeTitle: string;
  readonly spoilerTitle?: string;
  readonly line1: string;
  readonly line2: string;
}

const GATE_CARD_META: readonly GateCardMeta[] = [
  {
    stepId: 'step-02',
    actTag: 'A1 · #02',
    safeTitle: 'Besaid Departure',
    line1: 'Cloister #1 · Primer II',
    line2: 'Energy Blast · Moon Crest',
  },
  {
    stepId: 'step-05',
    actTag: 'A1 · #05',
    safeTitle: 'O’aka Investment',
    line1: '10,001+ Gil (-30%)',
    line2: 'Primers VIII & IX',
  },
  {
    stepId: 'step-10',
    actTag: 'A1 · #10',
    safeTitle: 'Besaid Backtrack',
    line1: 'Jecht Sphere #2',
    line2: 'Before Dark Valefor!',
  },
  {
    stepId: 'step-11',
    actTag: 'A1 · #11',
    safeTitle: 'Macalania Cloister',
    line1: 'Cloister #4 · Shiva',
    line2: 'Before Dark Shiva!',
  },
  {
    stepId: 'step-13',
    actTag: 'A2 · #13',
    safeTitle: 'Al Bhed Home',
    line1: 'Primers XIX, XX, XXI',
    line2: '1-Time Area Forever!',
  },
  {
    stepId: 'step-14',
    actTag: 'A2 · #14',
    safeTitle: 'Bevelle Temple',
    line1: 'Primer Vol. XXII',
    line2: 'Final Permanent Primer',
  },
  {
    stepId: 'step-17',
    actTag: 'A2 · #17',
    safeTitle: 'Gagazet & Wantz',
    line1: 'Speak to Wantz (4-Slot)',
    line2: 'Yojimbo Opt. 3 · #10',
  },
  {
    stepId: 'step-18',
    actTag: 'A2 · #18',
    safeTitle: 'Zanarkand Beyond',
    spoilerTitle: 'Yunalesca Room',
    line1: 'Tidus Sun Crest Chest',
    line2: 'Before Dark Bahamut!',
  },
  {
    stepId: 'step-19',
    actTag: 'A3 · #19',
    safeTitle: 'Pre-Sin Airship',
    line1: 'Recruit Durren (Blitz)',
    line2: 'Zanarkand Cloister #6',
  },
  {
    stepId: 'step-25',
    actTag: 'A3 · #25',
    safeTitle: 'Pre-Penance Gate',
    line1: '8 Dark Aeon Groups',
    line2: 'Master Sphere Cutoff',
  },
];

const ACT_BANDS: readonly {
  readonly act: PilgrimageAct;
  readonly title: string;
  readonly range: string;
  readonly gateCount: number;
  readonly x: number;
}[] = [
  {
    act: 'act-1',
    title: 'ACT 1 · BESAID TO MACALANIA',
    range: 'Stops 01–11',
    gateCount: 4,
    x: 18,
  },
  {
    act: 'act-2',
    title: 'ACT 2 · HOME TO ZANARKAND',
    range: 'Stops 12–18',
    gateCount: 4,
    x: 340,
  },
  {
    act: 'act-3',
    title: 'ACT 3 · AIRSHIP, ARENA & SIN',
    range: 'Stops 19–26',
    gateCount: 2,
    x: 662,
  },
];

const STEP_BY_ID = new Map(WALKTHROUGH_STEPS.map((s) => [s.id, s]));

function handleSvgKeyDown(e: KeyboardEvent<SVGGElement>, action: () => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    action();
  }
}

export function PilgrimageRoutePonrSchematic({
  checked,
  playstyle,
  spoilerSafe,
  onJumpToStep,
}: PilgrimageRoutePonrSchematicProps) {
  const cardRows = GATE_CARD_META.map((meta) => {
    const step = STEP_BY_ID.get(meta.stepId);
    const gate = step?.gate;
    const evalRes = gate
      ? evaluateGate(gate, playstyle, checked)
      : {
          gateId: meta.stepId,
          remainingIds: [],
          completedIds: [],
          totalScoped: 0,
          isSafe: true,
        };
    const title =
      !spoilerSafe && meta.spoilerTitle ? meta.spoilerTitle : meta.safeTitle;
    return {
      ...meta,
      title,
      isPermanentPonr: Boolean(gate?.isPermanentPonr),
      isDarkAeonGated: gate?.recovery === 'dark-aeon-gated',
      remaining: evalRes.remainingIds.length,
      cleared: evalRes.completedIds.length,
      total: evalRes.totalScoped,
      isSafe: evalRes.isSafe,
    };
  });

  const clearedGates = cardRows.filter((c) => c.isSafe).length;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox="0 0 980 430"
        className="h-auto w-full min-w-[700px] select-none"
        role="group"
        aria-label={`Final Fantasy X Act 1 to Act 3 pilgrimage route and 10 Point of No Return and Dark Aeon guard gates. ${clearedGates} of 10 gates cleared.`}
      >
        {/* Outer Schematic Plate */}
        <rect
          x="4"
          y="4"
          width="972"
          height="422"
          rx="10"
          strokeWidth="2"
          className="svg-bg"
        />

        {/* Top Header Plate */}
        <rect
          x="18"
          y="16"
          width="944"
          height="40"
          rx="6"
          strokeWidth="1.5"
          className="svg-bg-inner"
        />
        <text x="32" y="41" fontSize="14.5" className="svg-title">
          SPIRA PILGRIMAGE ROUTE &amp; 10 PONR / DARK AEON GUARD GATES
        </text>
        <rect
          x="756"
          y="24"
          width="192"
          height="24"
          rx="12"
          strokeWidth="1.2"
          className={clearedGates === 10 ? 'svg-aqua-badge' : 'svg-ponr-badge'}
        />
        <text
          x="852"
          y="40"
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          className={
            clearedGates === 10 ? 'fill-white dark:fill-slate-950' : 'fill-white'
          }
        >
          {clearedGates === 10
            ? 'ALL 10/10 GATES CLEAR'
            : `${clearedGates}/10 GATES CLEAR`}
        </text>

        {/* Act Route Connector Arrows */}
        <line
          x1="318"
          y1="95"
          x2="340"
          y2="95"
          strokeWidth="2.5"
          className="svg-route-line"
        />
        <polygon
          points="333,90 340,95 333,100"
          className="fill-[#0c4a6e] dark:fill-[#38bdf8]"
        />
        <line
          x1="640"
          y1="95"
          x2="662"
          y2="95"
          strokeWidth="2.5"
          className="svg-route-line"
        />
        <polygon
          points="655,90 662,95 655,100"
          className="fill-[#0c4a6e] dark:fill-[#38bdf8]"
        />

        {/* 3 Clickable Act Bands */}
        {ACT_BANDS.map((band) => {
          const actSteps = WALKTHROUGH_STEPS.filter((s) => s.act === band.act);
          const doneCount = actSteps.filter(
            (s) => checked[s.checkId] === true,
          ).length;
          const nextStep =
            actSteps.find((s) => !checked[s.checkId]) ?? actSteps[0];
          const allDone = doneCount === actSteps.length;
          const jumpId = nextStep?.id;

          return (
            <g
              key={band.act}
              role="button"
              tabIndex={0}
              aria-label={`Jump to ${band.title} (${doneCount} of ${actSteps.length} stops cleared)`}
              onClick={() => {
                if (jumpId) onJumpToStep(jumpId);
              }}
              onKeyDown={(e) =>
                handleSvgKeyDown(e, () => {
                  if (jumpId) onJumpToStep(jumpId);
                })
              }
              className="cursor-pointer"
            >
              <rect
                x={band.x}
                y="66"
                width="300"
                height="58"
                rx="7"
                strokeWidth="1.6"
                className={allDone ? 'svg-card-done' : 'svg-card'}
              />
              <text x={band.x + 14} y="88" fontSize="12" className="svg-title">
                {band.title}
              </text>
              <text x={band.x + 14} y="109" fontSize="11" className="svg-sublabel">
                {band.range} · {band.gateCount} Guard Gates
              </text>
              <text
                x={band.x + 286}
                y="109"
                textAnchor="end"
                fontSize="11.5"
                className="svg-mono"
              >
                {doneCount}/{actSteps.length}
              </text>
            </g>
          );
        })}

        {/* 10 PONR / Dark Aeon Guard Cards (5 Columns x 2 Rows) */}
        {cardRows.map((card, idx) => {
          const col = idx % 5;
          const row = Math.floor(idx / 5);
          const x = 18 + col * 191;
          const y = 142 + row * 138;
          const cardClass = card.isSafe
            ? 'svg-card-done'
            : card.isPermanentPonr
              ? 'svg-card-ponr'
              : card.isDarkAeonGated
                ? 'svg-card-dark-aeon'
                : 'svg-card';
          const pillClass = card.isSafe
            ? 'svg-aqua-badge'
            : card.isPermanentPonr
              ? 'svg-ponr-badge'
              : 'svg-pyrefly-badge';
          const pillTextClass = card.isSafe
            ? 'fill-white dark:fill-slate-950'
            : card.isPermanentPonr
              ? 'fill-white'
              : 'fill-white dark:fill-slate-950';
          const badgeLabel = card.isSafe
            ? 'SAFE'
            : card.isPermanentPonr
              ? 'PONR'
              : card.isDarkAeonGated
                ? 'DARK AEON'
                : 'GATE';

          return (
            <g
              key={card.stepId}
              role="button"
              tabIndex={0}
              aria-label={`Jump to ${card.title} (${card.actTag}): ${
                card.isSafe
                  ? 'Safe to advance'
                  : `${card.remaining} of ${card.total} checks remaining`
              }`}
              onClick={() => onJumpToStep(card.stepId)}
              onKeyDown={(e) =>
                handleSvgKeyDown(e, () => onJumpToStep(card.stepId))
              }
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width="180"
                height="124"
                rx="7"
                strokeWidth="1.6"
                className={cardClass}
              />

              {/* Top Tag Row */}
              <text x={x + 10} y={y + 21} fontSize="10" className="svg-mono">
                {card.actTag}
              </text>
              <rect
                x={x + 98}
                y={y + 9}
                width="72"
                height="18"
                rx="9"
                strokeWidth="1"
                className={pillClass}
              />
              <text
                x={x + 134}
                y={y + 21}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                className={pillTextClass}
              >
                {badgeLabel}
              </text>

              {/* Card Title & Reminders */}
              <text x={x + 10} y={y + 47} fontSize="12" className="svg-title">
                {card.title}
              </text>
              <text x={x + 10} y={y + 68} fontSize="10.2" className="svg-sublabel">
                {card.line1}
              </text>
              <text x={x + 10} y={y + 84} fontSize="10.2" className="svg-sublabel">
                {card.line2}
              </text>

              {/* Bottom Live Progress Counter */}
              <line
                x1={x + 10}
                y1={y + 96}
                x2={x + 170}
                y2={y + 96}
                strokeWidth="1"
                className="svg-accent-stroke"
              />
              <text x={x + 10} y={y + 114} fontSize="10.2" className="svg-label">
                {card.isSafe
                  ? 'Cleared'
                  : `${card.remaining} Left`}
              </text>
              <text
                x={x + 170}
                y={y + 114}
                textAnchor="end"
                fontSize="10.5"
                className="svg-mono"
              >
                {card.cleared}/{card.total}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
