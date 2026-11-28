import React from 'react';
import { Download, Play } from 'lucide-react';
import {
  SimulationParams,
  SweepPoint,
  SweepVariable,
} from '../physics/anisoHydrogelModel';
import { SweepCharts } from './SweepCharts';

interface SweepViewProps {
  baseParams: SimulationParams;
  sweepVar: SweepVariable;
  sweepResults: SweepPoint[];
  onChangeSweepVar: (v: SweepVariable) => void;
  onRunSweep: (v: SweepVariable) => void;
}

const SWEEP_META: Record<
  SweepVariable,
  { label: string; unit: string; subtitle: string }
> = {
  magneticFieldMt: {
    label: 'Magnetic Flux Density (B)',
    unit: 'mT',
    subtitle: 'Evaluates Langevin dipole chaining threshold (λ > 1) from 0 to 140 mT',
  },
  spionVolumePct: {
    label: 'SPION Volume Fraction (φ)',
    unit: '% v/v',
    subtitle: 'Evaluates interparticle spacing (d ∝ φ⁻¹/³) and composite modulus contrast',
  },
  viscosityMpas: {
    label: 'Pre-Gel Viscosity (η)',
    unit: 'mPa·s',
    subtitle: 'Evaluates hydrodynamic drag hindrance on nanoparticle chaining prior to UV cure',
  },
};

export const SweepView: React.FC<SweepViewProps> = ({
  baseParams,
  sweepVar,
  sweepResults,
  onChangeSweepVar,
  onRunSweep,
}) => {
  const meta = SWEEP_META[sweepVar];

  const downloadCsv = () => {
    const headers = [
      `${sweepVar} (${meta.unit})`,
      'Effective_Lambda',
      'Order_Parameter_S',
      'E_Parallel_kPa',
      'E_Perp_kPa',
      'Anisotropy_Ratio',
      'Gap_Bridged_72h_Pct',
      'Cell_Order_S',
    ];
    const rows = sweepResults.map((r) =>
      [
        r.paramValue,
        r.couplingLambda.toFixed(3),
        r.orderParameterS.toFixed(4),
        r.modulusParallelKpa.toFixed(2),
        r.modulusPerpKpa.toFixed(2),
        r.anisotropyRatio.toFixed(3),
        r.bridgedPct72h.toFixed(2),
        r.cellOrderS.toFixed(4),
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `anisogel_sweep_${sweepVar}_${baseParams.tissueMode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-slate-200 bg-white p-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            In Silico Parameter Sweep Analysis
          </h2>
          <p className="text-sm text-slate-600">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
            {(['magneticFieldMt', 'spionVolumePct', 'viscosityMpas'] as SweepVariable[]).map(
              (v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => onChangeSweepVar(v)}
                  className={`whitespace-nowrap shrink-0 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                    sweepVar === v
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {v === 'magneticFieldMt'
                    ? 'Magnetic Field (B)'
                    : v === 'spionVolumePct'
                    ? 'SPION Conc. (φ)'
                    : 'Viscosity (η)'}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            onClick={() => onRunSweep(sweepVar)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700"
          >
            <Play className="h-3.5 w-3.5" />
            Re-run Sweep
          </button>

          <button
            type="button"
            onClick={downloadCsv}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download CSV
          </button>
        </div>
      </div>

      {/* Dual SVG Plots */}
      <SweepCharts sweepResults={sweepResults} />

      {/* Tabular Numerical Results */}
      <div className="overflow-x-auto border border-slate-200 bg-white">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <th className="px-4 py-2.5 font-semibold">{meta.label}</th>
              <th className="px-4 py-2.5 font-semibold">Coupling λ</th>
              <th className="px-4 py-2.5 font-semibold">Order S (Fibrils)</th>
              <th className="px-4 py-2.5 font-semibold">E∥ (kPa)</th>
              <th className="px-4 py-2.5 font-semibold">E⊥ (kPa)</th>
              <th className="px-4 py-2.5 font-semibold">E∥ / E⊥</th>
              <th className="px-4 py-2.5 font-semibold">72h Bridged (%)</th>
              <th className="px-4 py-2.5 font-semibold">Cell Order S</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 font-mono tabular-nums text-slate-800">
            {sweepResults.map((row) => (
              <tr key={row.paramValue} className="hover:bg-slate-50">
                <td className="px-4 py-2.5 font-medium text-slate-900">{row.paramLabel}</td>
                <td className="px-4 py-2.5">{row.couplingLambda.toFixed(2)}</td>
                <td className="px-4 py-2.5">{row.orderParameterS.toFixed(3)}</td>
                <td className="px-4 py-2.5">{row.modulusParallelKpa.toFixed(2)}</td>
                <td className="px-4 py-2.5">{row.modulusPerpKpa.toFixed(2)}</td>
                <td className="px-4 py-2.5">{row.anisotropyRatio.toFixed(2)}×</td>
                <td className="px-4 py-2.5 font-semibold text-cyan-800">
                  {row.bridgedPct72h.toFixed(1)}%
                </td>
                <td className="px-4 py-2.5">{row.cellOrderS.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
