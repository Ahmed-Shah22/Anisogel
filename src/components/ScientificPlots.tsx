import React, { useState } from 'react';
import {
  CellAgent,
  computeAngleHistogram,
  KineticsPoint,
  MAX_TIME_HOURS,
} from '../physics/anisoHydrogelModel';

interface ScientificPlotsProps {
  cells: CellAgent[];
  controlCells: CellAgent[];
  kinetics: KineticsPoint[];
  fieldAngleDeg: number;
  kineticsSvgRef?: React.RefObject<SVGSVGElement | null>;
  polarSvgRef?: React.RefObject<SVGSVGElement | null>;
}

export const ScientificPlots: React.FC<ScientificPlotsProps> = ({
  cells,
  controlCells,
  kinetics,
  fieldAngleDeg,
  kineticsSvgRef,
  polarSvgRef,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  // Polar histogram data (12 bins from -90 to +90 deg)
  const anisoBins = computeAngleHistogram(cells, 12);
  const ctrlBins = computeAngleHistogram(controlCells, 12);
  const maxBinPct = Math.max(35, ...anisoBins, ...ctrlBins);

  // Kinetics SVG geometry
  const w = 440;
  const h = 210;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const xScale = (t: number) => padL + (t / MAX_TIME_HOURS) * plotW;
  const yScale = (pct: number) => padT + plotH - (Math.min(100, Math.max(0, pct)) / 100) * plotH;

  const anisoPath = kinetics
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(pt.timeHours).toFixed(1)} ${yScale(pt.anisoBridgedPct).toFixed(1)}`)
    .join(' ');

  const ctrlPath = kinetics
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(pt.timeHours).toFixed(1)} ${yScale(pt.controlBridgedPct).toFixed(1)}`)
    .join(' ');

  const activeHover = hoverIdx !== null && kinetics[hoverIdx] ? kinetics[hoverIdx] : null;

  // Polar plot geometry
  const pw = 320;
  const ph = 210;
  const cx = pw / 2;
  const cy = ph / 2 + 4;
  const radius = 74;

  const buildPolarPath = (bins: number[]) => {
    const pts: Array<{ x: number; y: number }> = [];
    // Mirror across 180 deg to form full symmetric axial rose
    for (let rep = 0; rep < 2; rep++) {
      for (let i = 0; i < bins.length; i++) {
        const angleDeg = -90 + (i + 0.5) * (180 / bins.length) + rep * 180;
        const rad = (angleDeg * Math.PI) / 180;
        const r = (bins[i] / maxBinPct) * radius;
        pts.push({ x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) });
      }
    }
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z';
  };

  const targetRad = (fieldAngleDeg * Math.PI) / 180;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Kinetics Line Chart */}
      <div className="border border-slate-200 bg-white p-4 lg:col-span-7">
        <div className="mb-2 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Lesion Gap-Bridging Kinetics (0–72 h)
            </h3>
            <p className="text-xs text-slate-500">
              Percentage of cells crossing the 400 µm defect interface
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 bg-blue-600" />
              Anisotropic
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-amber-600" />
              Isotropic Control
            </span>
          </div>
        </div>

        <svg
          ref={kineticsSvgRef}
          viewBox={`0 0 ${w} ${h}`}
          className="h-auto w-full select-none bg-white"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal grid lines */}
          {[0, 25, 50, 75, 100].map((val) => {
            const y = yScale(val);
            return (
              <g key={val}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeWidth={1} />
                <text
                  x={padL - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {val}%
                </text>
              </g>
            );
          })}

          {/* Vertical time grid lines */}
          {[0, 18, 36, 54, 72].map((hr) => {
            const x = xScale(hr);
            return (
              <g key={hr}>
                <line x1={x} y1={padT} x2={x} y2={padT + plotH} stroke="#f1f5f9" strokeWidth={1} />
                <text
                  x={x}
                  y={h - 12}
                  textAnchor="middle"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {hr}h
                </text>
              </g>
            );
          })}

          {/* Axis border */}
          <rect
            x={padL}
            y={padT}
            width={plotW}
            height={plotH}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth={1}
          />

          {/* Control curve */}
          {kinetics.length > 1 && (
            <path
              d={ctrlPath}
              fill="none"
              stroke="#d97706"
              strokeWidth={1.75}
              strokeDasharray="5 4"
            />
          )}

          {/* Anisotropic curve */}
          {kinetics.length > 1 && (
            <path d={anisoPath} fill="none" stroke="#2563eb" strokeWidth={2.25} />
          )}

          {/* Interactive hit targets */}
          {kinetics.map((pt, idx) => (
            <rect
              key={pt.timeHours}
              x={xScale(pt.timeHours) - 6}
              y={padT}
              width={12}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(idx)}
            />
          ))}

          {/* Crosshair overlay */}
          {activeHover && (
            <g>
              <line
                x1={xScale(activeHover.timeHours)}
                y1={padT}
                x2={xScale(activeHover.timeHours)}
                y2={padT + plotH}
                stroke="#64748b"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <circle
                cx={xScale(activeHover.timeHours)}
                cy={yScale(activeHover.anisoBridgedPct)}
                r={3.5}
                fill="#2563eb"
                stroke="#ffffff"
                strokeWidth={1.5}
              />
              <circle
                cx={xScale(activeHover.timeHours)}
                cy={yScale(activeHover.controlBridgedPct)}
                r={3.5}
                fill="#d97706"
                stroke="#ffffff"
                strokeWidth={1.5}
              />
              <g
                transform={`translate(${Math.min(
                  w - 138,
                  Math.max(padL + 4, xScale(activeHover.timeHours) + 8)
                )}, ${padT + 6})`}
              >
                <rect
                  width={126}
                  height={44}
                  fill="#0f172a"
                  fillOpacity={0.92}
                  rx={2}
                />
                <text x={8} y={14} className="fill-slate-300 font-mono text-[10px]">
                  t = {activeHover.timeHours.toFixed(1)} h
                </text>
                <text x={8} y={27} className="fill-cyan-300 font-mono text-[10px]">
                  Aniso: {activeHover.anisoBridgedPct.toFixed(1)}%
                </text>
                <text x={8} y={39} className="fill-amber-300 font-mono text-[10px]">
                  Ctrl:  {activeHover.controlBridgedPct.toFixed(1)}%
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* Polar Orientation Distribution */}
      <div className="border border-slate-200 bg-white p-4 lg:col-span-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Cellular Orientation Rose Plot
            </h3>
            <p className="text-xs text-slate-500">
              Axial alignment relative to target axis ({fieldAngleDeg}°)
            </p>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-slate-500">
            0° axis
          </span>
        </div>

        <svg
          ref={polarSvgRef}
          viewBox={`0 0 ${pw} ${ph}`}
          className="h-auto w-full select-none bg-white"
        >
          {/* Concentric percentage rings */}
          {[0.33, 0.66, 1].map((frac, idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={radius * frac}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth={1}
            />
          ))}

          {/* Cardinal axes */}
          <line x1={cx - radius - 10} y1={cy} x2={cx + radius + 10} y2={cy} stroke="#cbd5e1" strokeWidth={1} />
          <line x1={cx} y1={cy - radius - 10} x2={cx} y2={cy + radius + 10} stroke="#cbd5e1" strokeWidth={1} />

          {/* Target magnetic field axis */}
          <line
            x1={cx - (radius + 12) * Math.cos(targetRad)}
            y1={cy - (radius + 12) * Math.sin(targetRad)}
            x2={cx + (radius + 12) * Math.cos(targetRad)}
            y2={cy + (radius + 12) * Math.sin(targetRad)}
            stroke="#2563eb"
            strokeWidth={1}
            strokeDasharray="3 3"
          />

          {/* Control rose */}
          <path
            d={buildPolarPath(ctrlBins)}
            fill="rgba(217, 119, 6, 0.12)"
            stroke="#d97706"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />

          {/* Anisotropic rose */}
          <path
            d={buildPolarPath(anisoBins)}
            fill="rgba(8, 145, 178, 0.22)"
            stroke="#0891b2"
            strokeWidth={2}
          />

          {/* Angle annotations */}
          <text x={cx + radius + 14} y={cy + 3} className="fill-slate-600 font-mono text-[10px]">
            0°
          </text>
          <text x={cx - radius - 28} y={cy + 3} className="fill-slate-600 font-mono text-[10px]">
            180°
          </text>
          <text x={cx} y={cy - radius - 14} textAnchor="middle" className="fill-slate-600 font-mono text-[10px]">
            +90°
          </text>
          <text x={cx} y={cy + radius + 20} textAnchor="middle" className="fill-slate-600 font-mono text-[10px]">
            -90°
          </text>
        </svg>
      </div>
    </div>
  );
};
