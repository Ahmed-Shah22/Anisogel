import React, { useState } from 'react';
import { SweepPoint } from '../physics/anisoHydrogelModel';

interface SweepChartsProps {
  sweepResults: SweepPoint[];
  svgLeftRef?: React.RefObject<SVGSVGElement | null>;
  svgRightRef?: React.RefObject<SVGSVGElement | null>;
}

export const SweepCharts: React.FC<SweepChartsProps> = ({
  sweepResults,
  svgLeftRef,
  svgRightRef,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const w = 480;
  const h = 230;
  const padL = 48;
  const padR = 48;
  const padT = 22;
  const padB = 38;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const minX = sweepResults.length ? sweepResults[0].paramValue : 0;
  const maxX = sweepResults.length ? sweepResults[sweepResults.length - 1].paramValue : 1;
  const xPos = (val: number) =>
    padL + ((val - minX) / Math.max(1e-6, maxX - minX)) * plotW;

  const maxLambda = Math.max(4, ...sweepResults.map((r) => r.couplingLambda));
  const maxAniso = Math.max(2.5, ...sweepResults.map((r) => r.anisotropyRatio));

  const yOrder = (s: number) => padT + plotH - s * plotH;
  const yLambda = (lam: number) => padT + plotH - Math.min(1, lam / maxLambda) * plotH;
  const yBridged = (pct: number) => padT + plotH - (pct / 100) * plotH;
  const yRatio = (r: number) =>
    padT + plotH - Math.min(1, (r - 1) / Math.max(0.5, maxAniso - 1)) * plotH;

  const orderPath = sweepResults
    .map(
      (r, i) =>
        `${i === 0 ? 'M' : 'L'} ${xPos(r.paramValue).toFixed(1)} ${yOrder(r.orderParameterS).toFixed(1)}`
    )
    .join(' ');
  const lambdaPath = sweepResults
    .map(
      (r, i) =>
        `${i === 0 ? 'M' : 'L'} ${xPos(r.paramValue).toFixed(1)} ${yLambda(r.couplingLambda).toFixed(1)}`
    )
    .join(' ');
  const bridgedPath = sweepResults
    .map(
      (r, i) =>
        `${i === 0 ? 'M' : 'L'} ${xPos(r.paramValue).toFixed(1)} ${yBridged(r.bridgedPct72h).toFixed(1)}`
    )
    .join(' ');
  const ratioPath = sweepResults
    .map(
      (r, i) =>
        `${i === 0 ? 'M' : 'L'} ${xPos(r.paramValue).toFixed(1)} ${yRatio(r.anisotropyRatio).toFixed(1)}`
    )
    .join(' ');

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Plot 1: Order Parameter S & Coupling Lambda */}
      <div className="border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Nanoscale Assembly: Order Parameter S &amp; Coupling λ
            </h3>
            <p className="text-xs text-slate-500">
              Sigmoidal alignment transition above λ = 1 thermal threshold
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-3.5 bg-blue-600" />S (0–1)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-3.5 border-t-2 border-dashed border-amber-600" />
              λ
            </span>
          </div>
        </div>

        <svg
          ref={svgLeftRef}
          viewBox={`0 0 ${w} ${h}`}
          className="h-auto w-full select-none bg-white"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {[0, 0.25, 0.5, 0.75, 1.0].map((sVal) => (
            <g key={sVal}>
              <line x1={padL} y1={yOrder(sVal)} x2={w - padR} y2={yOrder(sVal)} stroke="#e2e8f0" />
              <text
                x={padL - 8}
                y={yOrder(sVal) + 3}
                textAnchor="end"
                className="fill-blue-700 font-mono text-[10px]"
              >
                {sVal.toFixed(2)}
              </text>
            </g>
          ))}

          {[0, 0.5, 1].map((frac) => {
            const lamVal = frac * maxLambda;
            const y = padT + plotH - frac * plotH;
            return (
              <text
                key={frac}
                x={w - padR + 8}
                y={y + 3}
                textAnchor="start"
                className="fill-amber-700 font-mono text-[10px]"
              >
                {lamVal.toFixed(1)}
              </text>
            );
          })}

          {maxLambda > 1 && (
            <line
              x1={padL}
              y1={yLambda(1)}
              x2={w - padR}
              y2={yLambda(1)}
              stroke="#f59e0b"
              strokeOpacity={0.4}
              strokeDasharray="2 3"
            />
          )}

          <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="#cbd5e1" />

          <path
            d={lambdaPath}
            fill="none"
            stroke="#d97706"
            strokeWidth={1.75}
            strokeDasharray="5 4"
          />
          <path d={orderPath} fill="none" stroke="#2563eb" strokeWidth={2.25} />

          {sweepResults.map((r, i) => (
            <g key={r.paramValue}>
              <text
                x={xPos(r.paramValue)}
                y={h - 14}
                textAnchor="middle"
                className="fill-slate-600 font-mono text-[10px]"
              >
                {r.paramValue}
              </text>
              <circle cx={xPos(r.paramValue)} cy={yOrder(r.orderParameterS)} r={3.5} fill="#2563eb" />
              <circle cx={xPos(r.paramValue)} cy={yLambda(r.couplingLambda)} r={3} fill="#d97706" />
              <rect
                x={xPos(r.paramValue) - 18}
                y={padT}
                width={36}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
              />
            </g>
          ))}

          {hoverIdx !== null && sweepResults[hoverIdx] && (
            <line
              x1={xPos(sweepResults[hoverIdx].paramValue)}
              y1={padT}
              x2={xPos(sweepResults[hoverIdx].paramValue)}
              y2={padT + plotH}
              stroke="#475569"
              strokeDasharray="3 3"
            />
          )}
        </svg>
      </div>

      {/* Plot 2: Mechanical Anisotropy & Biological Outcome */}
      <div className="border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Functional Outcome: Gap Bridging % &amp; Modulus Ratio
            </h3>
            <p className="text-xs text-slate-500">
              72-hour cellular bridging across 400 µm vs. E∥ / E⊥ stiffness anisotropy
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-3.5 bg-cyan-600" />
              Bridged %
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-3.5 border-t-2 border-dashed border-slate-700" />
              E∥ / E⊥
            </span>
          </div>
        </div>

        <svg
          ref={svgRightRef}
          viewBox={`0 0 ${w} ${h}`}
          className="h-auto w-full select-none bg-white"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {[0, 25, 50, 75, 100].map((pct) => (
            <g key={pct}>
              <line x1={padL} y1={yBridged(pct)} x2={w - padR} y2={yBridged(pct)} stroke="#e2e8f0" />
              <text
                x={padL - 8}
                y={yBridged(pct) + 3}
                textAnchor="end"
                className="fill-cyan-700 font-mono text-[10px]"
              >
                {pct}%
              </text>
            </g>
          ))}

          {[0, 0.5, 1].map((frac) => {
            const rVal = 1 + frac * (maxAniso - 1);
            const y = padT + plotH - frac * plotH;
            return (
              <text
                key={frac}
                x={w - padR + 8}
                y={y + 3}
                textAnchor="start"
                className="fill-slate-600 font-mono text-[10px]"
              >
                {rVal.toFixed(1)}×
              </text>
            );
          })}

          <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="#cbd5e1" />

          <path
            d={ratioPath}
            fill="none"
            stroke="#334155"
            strokeWidth={1.75}
            strokeDasharray="5 4"
          />
          <path d={bridgedPath} fill="none" stroke="#0891b2" strokeWidth={2.25} />

          {sweepResults.map((r, i) => (
            <g key={r.paramValue}>
              <text
                x={xPos(r.paramValue)}
                y={h - 14}
                textAnchor="middle"
                className="fill-slate-600 font-mono text-[10px]"
              >
                {r.paramValue}
              </text>
              <circle cx={xPos(r.paramValue)} cy={yBridged(r.bridgedPct72h)} r={3.5} fill="#0891b2" />
              <circle cx={xPos(r.paramValue)} cy={yRatio(r.anisotropyRatio)} r={3} fill="#334155" />
              <rect
                x={xPos(r.paramValue) - 18}
                y={padT}
                width={36}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
              />
            </g>
          ))}

          {hoverIdx !== null && sweepResults[hoverIdx] && (
            <line
              x1={xPos(sweepResults[hoverIdx].paramValue)}
              y1={padT}
              x2={xPos(sweepResults[hoverIdx].paramValue)}
              y2={padT + plotH}
              stroke="#475569"
              strokeDasharray="3 3"
            />
          )}
        </svg>
      </div>
    </div>
  );
};
