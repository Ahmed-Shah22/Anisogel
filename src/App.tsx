/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  FastForward,
  Link2,
  Pause,
  Play,
  RotateCcw,
  StepForward,
} from 'lucide-react';
import {
  computeHydrogelPhysics,
  createScaffoldSimulation,
  MAX_TIME_HOURS,
  PRESETS,
  runFullSimulationTo72h,
  runParameterSweep,
  ScaffoldState,
  SimulationParams,
  stepSimulation,
  SweepVariable,
} from './physics/anisoHydrogelModel';
import { HydrogelCanvas } from './components/HydrogelCanvas';
import { ScientificPlots } from './components/ScientificPlots';
import { SweepView } from './components/SweepView';
import { TheoryView } from './components/TheoryView';
import { ReportView } from './components/ReportView';

type ActiveTab = 'simulation' | 'sweep' | 'theory' | 'report';

function getInitialParamsFromUrl(): SimulationParams {
  const base = PRESETS.nerve.params;
  if (typeof window === 'undefined') return base;
  const q = new URLSearchParams(window.location.search);
  const b = Number(q.get('B'));
  const phi = Number(q.get('phi'));
  const eta = Number(q.get('eta'));
  const angle = Number(q.get('angle'));
  const tissue = q.get('tissue');
  return {
    magneticFieldMt: Number.isFinite(b) && q.has('B') ? Math.max(0, Math.min(150, b)) : base.magneticFieldMt,
    spionVolumePct: Number.isFinite(phi) && q.has('phi') ? Math.max(0.2, Math.min(3.0, phi)) : base.spionVolumePct,
    viscosityMpas: Number.isFinite(eta) && q.has('eta') ? Math.max(5, Math.min(80, eta)) : base.viscosityMpas,
    fieldAngleDeg: Number.isFinite(angle) && q.has('angle') ? Math.max(-45, Math.min(45, angle)) : base.fieldAngleDeg,
    tissueMode: tissue === 'cardiac' || tissue === 'nerve' ? tissue : base.tissueMode,
    seed: base.seed,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('simulation');
  const [params, setParams] = useState<SimulationParams>(getInitialParamsFromUrl);
  const [simState, setSimState] = useState<ScaffoldState>(() =>
    runFullSimulationTo72h(getInitialParamsFromUrl())
  );
  const [isRunning, setIsRunning] = useState(false);
  const [compareMode, setCompareMode] = useState(true);
  const [showFieldVectors, setShowFieldVectors] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const [linkCopied, setLinkCopied] = useState(false);

  const [sweepVar, setSweepVar] = useState<SweepVariable>('magneticFieldMt');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const physics = useMemo(() => computeHydrogelPhysics(params), [params]);

  const sweepResults = useMemo(
    () => runParameterSweep(params, sweepVar),
    [params, sweepVar]
  );

  // Reset & re-seed scaffold when fabrication parameters change
  const updateParams = (patch: Partial<SimulationParams>, autoPlay = false) => {
    const next = { ...params, ...patch };
    setParams(next);
    if (autoPlay) {
      setSimState(createScaffoldSimulation(next));
      setIsRunning(true);
    } else {
      // Keep simulation responsive: immediately re-evaluate full trajectory if already finished,
      // or reset cleanly if mid-run
      setSimState(runFullSimulationTo72h(next));
      setIsRunning(false);
    }
  };

  const applyPreset = (key: keyof typeof PRESETS) => {
    const next = { ...PRESETS[key].params };
    setParams(next);
    setSimState(createScaffoldSimulation(next));
    setIsRunning(true);
  };

  // Animation loop for time-stepping cellular contact guidance
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSimState((prev) => {
        if (prev.timeHours >= MAX_TIME_HOURS) {
          setIsRunning(false);
          return prev;
        }
        return stepSimulation(prev, params);
      });
    }, 45);
    return () => window.clearInterval(id);
  }, [isRunning, params]);

  const handleReset = () => {
    setIsRunning(false);
    setSimState(createScaffoldSimulation(params));
  };

  const handleJumpEnd = () => {
    setIsRunning(false);
    setSimState(runFullSimulationTo72h(params));
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `anisogel_${params.tissueMode}_B${params.magneticFieldMt}mT.png`;
    a.click();
  };

  const handleCopyTryItLink = async () => {
    const q = new URLSearchParams({
      B: String(params.magneticFieldMt),
      phi: params.spionVolumePct.toFixed(1),
      eta: String(params.viscosityMpas),
      angle: String(params.fieldAngleDeg),
      tissue: params.tissueMode,
    });
    const shareUrl = `${window.location.origin}${window.location.pathname}?${q.toString()}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored if restricted
    }
  };

  const statusText =
    physics.orderParameterS >= 0.65
      ? { glyph: '●', label: 'Aligned Nano-Columns', tone: 'text-emerald-700' }
      : physics.orderParameterS >= 0.2
      ? { glyph: '▲', label: 'Partial Chaining', tone: 'text-amber-700' }
      : { glyph: '○', label: 'Isotropic Dispersion', tone: 'text-slate-600' };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single-element Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('simulation')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            AnisoGel
          </button>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav className="flex items-center gap-6 overflow-x-auto text-sm font-medium">
            {(
              [
                ['simulation', 'Simulation'],
                ['sweep', 'Sweep Lab'],
                ['theory', 'Theory'],
                ['report', 'Report'],
              ] as Array<[ActiveTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                  activeTab === id
                    ? 'border-blue-600 text-slate-900'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className="whitespace-nowrap shrink-0 rounded bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700"
            >
              Export Assignment
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {activeTab === 'simulation' && (
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
            {/* Left Control & Parameter Column */}
            <aside className="w-full shrink-0 space-y-5 border border-slate-200 bg-white p-5 lg:w-[340px]">
              {/* Presets */}
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Experimental Presets
                </h2>
                <div className="mt-2.5 grid grid-cols-1 gap-1.5">
                  {(Object.keys(PRESETS) as Array<keyof typeof PRESETS>).map((key) => {
                    const isActive =
                      params.magneticFieldMt === PRESETS[key].params.magneticFieldMt &&
                      params.tissueMode === PRESETS[key].params.tissueMode &&
                      params.spionVolumePct === PRESETS[key].params.spionVolumePct;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => applyPreset(key)}
                        className={`w-full rounded border px-3 py-2 text-left transition-colors ${
                          isActive
                            ? 'border-blue-600 bg-blue-50/60 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-semibold">{PRESETS[key].label}</div>
                        <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                          {PRESETS[key].description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Target Tissue Context
                </h2>
                <div className="mt-2 grid grid-cols-2 gap-1 rounded bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => updateParams({ tissueMode: 'nerve' })}
                    className={`whitespace-nowrap shrink-0 rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      params.tissueMode === 'nerve'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Peripheral Nerve
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParams({ tissueMode: 'cardiac' })}
                    className={`whitespace-nowrap shrink-0 rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      params.tissueMode === 'cardiac'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Cardiac Muscle
                  </button>
                </div>
              </div>

              {/* Fabrication Sliders */}
              <div className="space-y-4 border-t border-slate-200 pt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Magnetic Assembly Parameters
                </h2>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label htmlFor="b-field" className="font-medium text-slate-700">
                      Magnetic Flux Density (B)
                    </label>
                    <span className="font-mono font-semibold tabular-nums text-blue-700">
                      {params.magneticFieldMt} mT
                    </span>
                  </div>
                  <input
                    id="b-field"
                    type="range"
                    min={0}
                    max={150}
                    step={5}
                    value={params.magneticFieldMt}
                    onChange={(e) => updateParams({ magneticFieldMt: Number(e.target.value) })}
                    className="precision-slider w-full"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label htmlFor="spion-phi" className="font-medium text-slate-700">
                      SPION Volume Fraction (φ)
                    </label>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {params.spionVolumePct.toFixed(1)}% v/v
                    </span>
                  </div>
                  <input
                    id="spion-phi"
                    type="range"
                    min={0.2}
                    max={3.0}
                    step={0.1}
                    value={params.spionVolumePct}
                    onChange={(e) => updateParams({ spionVolumePct: Number(e.target.value) })}
                    className="precision-slider w-full"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label htmlFor="viscosity" className="font-medium text-slate-700">
                      Pre-Gel Viscosity (η)
                    </label>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {params.viscosityMpas} mPa·s
                    </span>
                  </div>
                  <input
                    id="viscosity"
                    type="range"
                    min={5}
                    max={80}
                    step={1}
                    value={params.viscosityMpas}
                    onChange={(e) => updateParams({ viscosityMpas: Number(e.target.value) })}
                    className="precision-slider w-full"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label htmlFor="angle" className="font-medium text-slate-700">
                      Field Orientation (θ_B)
                    </label>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {params.fieldAngleDeg}°
                    </span>
                  </div>
                  <input
                    id="angle"
                    type="range"
                    min={-45}
                    max={45}
                    step={5}
                    value={params.fieldAngleDeg}
                    onChange={(e) => updateParams({ fieldAngleDeg: Number(e.target.value) })}
                    className="precision-slider w-full"
                  />
                </div>
              </div>

              {/* Visualization Layers */}
              <div className="space-y-2 border-t border-slate-200 pt-4 text-xs">
                <h2 className="font-semibold uppercase tracking-wider text-slate-500">
                  Viewport Layers
                </h2>
                <label className="flex cursor-pointer items-center justify-between py-0.5 text-slate-700">
                  <span>Side-by-Side Control (0 mT)</span>
                  <input
                    type="checkbox"
                    checked={compareMode}
                    onChange={(e) => setCompareMode(e.target.checked)}
                    className="h-4 w-4 accent-blue-600"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between py-0.5 text-slate-700">
                  <span>Magnetic Flux Vectors</span>
                  <input
                    type="checkbox"
                    checked={showFieldVectors}
                    onChange={(e) => setShowFieldVectors(e.target.checked)}
                    className="h-4 w-4 accent-blue-600"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between py-0.5 text-slate-700">
                  <span>Cell Migration Trails</span>
                  <input
                    type="checkbox"
                    checked={showTrails}
                    onChange={(e) => setShowTrails(e.target.checked)}
                    className="h-4 w-4 accent-blue-600"
                  />
                </label>
              </div>

              {/* Playback Bar */}
              <div className="border-t border-slate-200 pt-4">
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (simState.timeHours >= MAX_TIME_HOURS) {
                        setSimState(createScaffoldSimulation(params));
                        setIsRunning(true);
                      } else {
                        setIsRunning((r) => !r);
                      }
                    }}
                    className="col-span-2 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded bg-slate-900 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700"
                  >
                    {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {isRunning ? 'Pause' : simState.timeHours >= MAX_TIME_HOURS ? 'Replay' : 'Run 72h'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRunning(false);
                      setSimState((s) => stepSimulation(s, params));
                    }}
                    title="Step +0.6 hours"
                    className="inline-flex items-center justify-center rounded border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700 hover:bg-slate-50"
                  >
                    <StepForward className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    title="Reset to t = 0 h"
                    className="inline-flex items-center justify-center rounded border border-slate-300 bg-white px-2 py-2 text-xs text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleJumpEnd}
                  className="mt-1.5 inline-flex w-full items-center justify-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <FastForward className="h-3.5 w-3.5" />
                  Compute Equilibrium (72 h)
                </button>
              </div>
            </aside>

            {/* Main Canvas + Telemetry Stage */}
            <div className="min-w-0 flex-1 space-y-4">
              {/* Top Telemetry Ribbon */}
              <div className="flex flex-wrap items-center justify-between gap-4 border border-slate-200 bg-white px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <span className={`font-semibold ${statusText.tone}`}>
                    {statusText.glyph} {statusText.label}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    |
                  </span>
                  <span className="font-mono tabular-nums text-slate-700">
                    Elapsed: {simState.timeHours.toFixed(1)} / {MAX_TIME_HOURS}.0 h
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    |
                  </span>
                  <span className="text-slate-600">
                    15 nm Fe₃O₄ in {params.tissueMode === 'nerve' ? '5% GelMA' : '8% GelMA'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyTryItLink}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    {linkCopied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    {linkCopied ? 'Link Copied' : 'Copy Try-It Link'}
                  </button>

                  <button
                    type="button"
                    onClick={handleExportPng}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Export Figure PNG
                  </button>
                </div>
              </div>

              {/* Primary Visualization Canvas */}
              <div className="border border-slate-200 bg-white p-3">
                <HydrogelCanvas
                  simState={simState}
                  params={params}
                  physics={physics}
                  compareMode={compareMode}
                  showFieldVectors={showFieldVectors}
                  showTrails={showTrails}
                  canvasRefOut={canvasRef}
                />
              </div>

              {/* 4-Column Quantitative KPI Strip */}
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <div className="border border-slate-200 bg-white p-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Orientational Order (S)
                  </div>
                  <div className="mt-1 flex items-baseline">
                    <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
                      {physics.orderParameterS.toFixed(3)}
                    </span>
                    <span className="ml-1.5 font-mono text-xs text-slate-400">0–1</span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                    Cell S = {simState.cellOrderS.toFixed(3)}
                  </div>
                </div>

                <div className="border border-slate-200 bg-white p-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Dipole Coupling (λ_eff)
                  </div>
                  <div className="mt-1 flex items-baseline">
                    <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
                      {physics.effectiveLambda.toFixed(2)}
                    </span>
                    <span className="ml-1.5 font-mono text-xs text-slate-400">λ &gt; 1</span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                    Spacing d = {physics.meanSpacingNm.toFixed(1)} nm
                  </div>
                </div>

                <div className="border border-slate-200 bg-white p-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Modulus Ratio (E∥ / E⊥)
                  </div>
                  <div className="mt-1 flex items-baseline">
                    <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
                      {physics.anisotropyRatio.toFixed(2)}
                    </span>
                    <span className="ml-1.5 font-mono text-xs text-slate-400">×</span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                    {physics.modulusParallelKpa.toFixed(1)} / {physics.modulusPerpKpa.toFixed(1)} kPa
                  </div>
                </div>

                <div className="border border-slate-200 bg-white p-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    400 µm Gap Bridged
                  </div>
                  <div className="mt-1 flex items-baseline">
                    <span className="font-mono text-2xl font-semibold tabular-nums text-cyan-700">
                      {simState.bridgedPct.toFixed(1)}
                    </span>
                    <span className="ml-1.5 font-mono text-xs text-slate-400">%</span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] tabular-nums text-amber-700">
                    Control: {simState.controlBridgedPct.toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Dual Live Plots */}
              <ScientificPlots
                cells={simState.cells}
                controlCells={simState.controlCells}
                kinetics={simState.kinetics}
                fieldAngleDeg={params.fieldAngleDeg}
              />
            </div>
          </div>
        )}

        {activeTab === 'sweep' && (
          <SweepView
            baseParams={params}
            sweepVar={sweepVar}
            sweepResults={sweepResults}
            onChangeSweepVar={setSweepVar}
            onRunSweep={(v) => {
              setSweepVar(v);
              setParams((p) => ({ ...p }));
            }}
          />
        )}

        {activeTab === 'theory' && <TheoryView params={params} physics={physics} />}

        {activeTab === 'report' && (
          <ReportView
            params={params}
            physics={physics}
            simState={simState}
            sweepResults={sweepResults}
          />
        )}
      </main>
    </div>
  );
}
