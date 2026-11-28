import React from 'react';
import { SimulationParams } from '../physics/anisoHydrogelModel';

interface MechanismSchematicProps {
  params: SimulationParams;
  svgRefOut?: React.RefObject<SVGSVGElement | null>;
}

export const MechanismSchematic: React.FC<MechanismSchematicProps> = ({
  params,
  svgRefOut,
}) => {
  const gelmaLabel = params.tissueMode === 'nerve' ? '5% GelMA + LAP' : '8% GelMA + LAP';

  return (
    <svg
      ref={svgRefOut}
      viewBox="0 0 880 230"
      className="h-auto w-full select-none bg-white"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Background */}
      <rect width={880} height={230} fill="#ffffff" />

      {/* Panel A: Pre-Gel Dispersion */}
      <g transform="translate(10, 12)">
        <rect width={200} height={206} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1} rx={2} />
        <text x={12} y={22} className="fill-slate-900 font-sans text-[11px] font-semibold">
          (a) Pre-Gel Dispersion (0 mT)
        </text>
        <text x={12} y={37} className="fill-slate-500 font-mono text-[9.5px]">
          15 nm Fe3O4 + PEG-silane
        </text>

        {/* GelMA matrix box */}
        <rect x={16} y={48} width={168} height={116} fill="#ffffff" stroke="#e2e8f0" />
        {/* Random polymer wave lines */}
        <path
          d="M 24 72 Q 55 60 85 74 T 145 70 T 176 76"
          fill="none"
          stroke="#cbd5e1"
          strokeWidth={1}
        />
        <path
          d="M 24 106 Q 60 118 96 102 T 156 112 T 176 104"
          fill="none"
          stroke="#cbd5e1"
          strokeWidth={1}
        />
        <path
          d="M 24 140 Q 65 128 105 142 T 174 136"
          fill="none"
          stroke="#cbd5e1"
          strokeWidth={1}
        />

        {/* Dispersed PEG-coated SPIONs */}
        {[
          [42, 74],
          [78, 92],
          [120, 68],
          [154, 96],
          [56, 126],
          [98, 134],
          [142, 144],
          [166, 66],
          [34, 146],
          [116, 108],
        ].map(([cx, cy], idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy} r={6.5} fill="#dbeafe" stroke="#60a5fa" strokeWidth={0.8} />
            <circle cx={cx} cy={cy} r={3.5} fill="#1e293b" />
          </g>
        ))}

        <text x={16} y={182} className="fill-slate-600 font-sans text-[9.5px]">
          M_r = 0 · Brownian dispersion
        </text>
        <text x={16} y={196} className="fill-slate-500 font-mono text-[9px]">
          {gelmaLabel} · η = {params.viscosityMpas} mPa·s
        </text>
      </g>

      {/* Arrow A -> B */}
      <g transform="translate(212, 106)">
        <line x1={0} y1={0} x2={16} y2={0} stroke="#475569" strokeWidth={1.5} />
        <polygon points="16,-4 22,0 16,4" fill="#475569" />
      </g>

      {/* Panel B: Magnetic Dipolar Chaining */}
      <g transform="translate(236, 12)">
        <rect width={200} height={206} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1} rx={2} />
        <text x={12} y={22} className="fill-slate-900 font-sans text-[11px] font-semibold">
          (b) B-Field Chaining ({params.magneticFieldMt} mT)
        </text>
        <text x={12} y={37} className="fill-blue-700 font-mono text-[9.5px]">
          90–120 s · λ_eff &gt; 1
        </text>

        <rect x={16} y={48} width={168} height={116} fill="#f8fbff" stroke="#bfdbfe" />
        {/* Magnetic flux vectors */}
        {[64, 104, 144].map((y) => (
          <g key={y}>
            <line
              x1={22}
              y1={y}
              x2={174}
              y2={y}
              stroke="#93c5fd"
              strokeWidth={1}
              strokeDasharray="4 3"
            />
            <polygon points={`174,${y - 3} 180,${y} 174,${y + 3}`} fill="#3b82f6" />
          </g>
        ))}

        {/* Aligned SPION nano-columns */}
        {[76, 106, 136].map((rowY) =>
          [38, 56, 74, 92, 110, 128, 146, 162].map((cx, i) => (
            <g key={`${rowY}-${i}`}>
              <circle cx={cx} cy={rowY} r={5.5} fill="#bfdbfe" stroke="#3b82f6" strokeWidth={0.7} />
              <circle cx={cx} cy={rowY} r={3.2} fill="#0f172a" />
            </g>
          ))
        )}

        <text x={16} y={182} className="fill-slate-600 font-sans text-[9.5px]">
          Dipole–dipole chains along θ_B
        </text>
        <text x={16} y={196} className="fill-blue-700 font-mono text-[9px]">
          Seed nucleation → S ↑
        </text>
      </g>

      {/* Arrow B -> C */}
      <g transform="translate(438, 106)">
        <line x1={0} y1={0} x2={16} y2={0} stroke="#475569" strokeWidth={1.5} />
        <polygon points="16,-4 22,0 16,4" fill="#475569" />
      </g>

      {/* Panel C: 405 nm LAP Photocrosslinking */}
      <g transform="translate(462, 12)">
        <rect width={200} height={206} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1} rx={2} />
        <text x={12} y={22} className="fill-slate-900 font-sans text-[11px] font-semibold">
          (c) 405 nm Photocrosslink Lock
        </text>
        <text x={12} y={37} className="fill-indigo-700 font-mono text-[9.5px]">
          30 s cure · Permanent anisotropy
        </text>

        {/* 405 nm light rays */}
        {[52, 84, 116, 148].map((lx) => (
          <g key={lx}>
            <line x1={lx} y1={44} x2={lx} y2={62} stroke="#6366f1" strokeWidth={1.5} />
            <polygon points={`${lx - 3},60 ${lx},66 ${lx + 3},60`} fill="#6366f1" />
          </g>
        ))}

        <rect x={16} y={66} width={168} height={98} fill="#ffffff" stroke="#cbd5e1" />

        {/* Crosslinked grid + locked chains */}
        {[86, 116, 144].map((rowY) => (
          <g key={rowY}>
            <line x1={28} y1={rowY} x2={170} y2={rowY} stroke="#1e3a8a" strokeWidth={3} strokeLinecap="round" />
            {[36, 58, 80, 102, 124, 146, 164].map((cx) => (
              <circle key={cx} cx={cx} cy={rowY} r={2.5} fill="#0f172a" />
            ))}
          </g>
        ))}
        {/* Covalent crosslink bridges */}
        {[48, 90, 132].map((vx) => (
          <line key={vx} x1={vx} y1={72} x2={vx} y2={158} stroke="#94a3b8" strokeWidth={0.9} strokeDasharray="2 2" />
        ))}

        <text x={16} y={182} className="fill-slate-600 font-sans text-[9.5px]">
          Locked E∥ &gt; E⊥ nano-columns
        </text>
        <text x={16} y={196} className="fill-slate-500 font-mono text-[9px]">
          Magnet removed · Structure held
        </text>
      </g>

      {/* Arrow C -> D */}
      <g transform="translate(664, 106)">
        <line x1={0} y1={0} x2={16} y2={0} stroke="#475569" strokeWidth={1.5} />
        <polygon points="16,-4 22,0 16,4" fill="#475569" />
      </g>

      {/* Panel D: Contact Guidance & Mechanotransduction */}
      <g transform="translate(688, 12)">
        <rect width={182} height={206} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1} rx={2} />
        <text x={12} y={22} className="fill-slate-900 font-sans text-[11px] font-semibold">
          (d) Cell Contact Guidance
        </text>
        <text x={12} y={37} className="fill-cyan-800 font-mono text-[9.5px]">
          Integrin → FAK → RhoA/ROCK
        </text>

        <rect x={12} y={48} width={158} height={116} fill="#ffffff" stroke="#a5f3fc" />

        {/* Underlying aligned columns */}
        {[76, 106, 136].map((rowY) => (
          <line
            key={rowY}
            x1={20}
            y1={rowY}
            x2={162}
            y2={rowY}
            stroke="#cbd5e1"
            strokeWidth={2.5}
          />
        ))}

        {/* Polarized, elongated cells migrating along columns */}
        {[
          [56, 76],
          [116, 76],
          [82, 106],
          [138, 106],
          [64, 136],
          [124, 136],
        ].map(([cx, cy], idx) => (
          <g key={idx}>
            <ellipse cx={cx} cy={cy} rx={16} ry={5.5} fill="#0891b2" />
            <line x1={cx - 11} y1={cy} x2={cx + 11} y2={cy} stroke="#cffafe" strokeWidth={1} />
            <circle cx={cx + 3} cy={cy} r={2} fill="#ffffff" />
          </g>
        ))}

        <text x={12} y={182} className="fill-slate-600 font-sans text-[9.5px]">
          Polarized F-actin stress fibers
        </text>
        <text x={12} y={196} className="fill-cyan-800 font-mono text-[9px]">
          Directed 400 µm lesion bridging
        </text>
      </g>
    </svg>
  );
};
