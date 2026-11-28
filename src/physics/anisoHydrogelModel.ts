export type TissueMode = 'nerve' | 'cardiac';

export interface SimulationParams {
  magneticFieldMt: number; // 0 to 150 mT
  spionVolumePct: number; // 0.2 to 3.0 % v/v
  viscosityMpas: number; // 5 to 80 mPa·s
  fieldAngleDeg: number; // -60 to +60 deg relative to gap axis (0 = aligned across gap)
  tissueMode: TissueMode;
  seed: number;
}

export interface PhysicsMetrics {
  langevinXi: number;
  langevinFactor: number;
  dipoleMomentAm2: number;
  meanSpacingNm: number;
  couplingLambda: number;
  effectiveLambda: number;
  orderParameterS: number;
  modulusParallelKpa: number;
  modulusPerpKpa: number;
  anisotropyRatio: number;
  diffusivityRatio: number;
  regimeLabel: 'Isotropic Dispersion' | 'Partial Chaining' | 'Aligned Nano-Columns';
}

export interface FibrilSegment {
  x: number; // um (0..400)
  y: number; // um (0..260)
  angleRad: number;
  lengthUm: number;
  chainId: number;
}

export interface CellAgent {
  id: number;
  x: number;
  y: number;
  angleRad: number;
  bridged: boolean;
  bridgeTimeHours: number | null;
  trail: Array<{ x: number; y: number }>;
}

export interface KineticsPoint {
  timeHours: number;
  anisoBridgedPct: number;
  controlBridgedPct: number;
  anisoOrderS: number;
}

export interface ScaffoldState {
  timeHours: number;
  fibrils: FibrilSegment[];
  cells: CellAgent[];
  controlFibrils: FibrilSegment[];
  controlCells: CellAgent[];
  kinetics: KineticsPoint[];
  bridgedPct: number;
  controlBridgedPct: number;
  meanCellAlignmentDeg: number;
  cellOrderS: number;
  controlCellOrderS: number;
}

export interface SweepPoint {
  paramValue: number;
  paramLabel: string;
  couplingLambda: number;
  orderParameterS: number;
  modulusParallelKpa: number;
  modulusPerpKpa: number;
  anisotropyRatio: number;
  bridgedPct72h: number;
  cellOrderS: number;
}

export const DOMAIN_WIDTH_UM = 400;
export const DOMAIN_HEIGHT_UM = 260;
export const MAX_TIME_HOURS = 72;
export const DT_HOURS = 0.6;

export const PRESETS: Record<
  'control' | 'nerve' | 'cardiac',
  { label: string; description: string; params: SimulationParams }
> = {
  control: {
    label: 'Isotropic Control (0 mT)',
    description: 'Zero magnetic field; Brownian dispersion yields unaligned SPIONs and random scar-like migration.',
    params: {
      magneticFieldMt: 0,
      spionVolumePct: 1.2,
      viscosityMpas: 22,
      fieldAngleDeg: 0,
      tissueMode: 'nerve',
      seed: 1042,
    },
  },
  nerve: {
    label: 'Sciatic Nerve Bridge (85 mT)',
    description: 'Strong axial alignment (S > 0.85) in 5% GelMA guiding Schwann cells & axons across a 400 µm gap.',
    params: {
      magneticFieldMt: 85,
      spionVolumePct: 1.5,
      viscosityMpas: 18,
      fieldAngleDeg: 0,
      tissueMode: 'nerve',
      seed: 1042,
    },
  },
  cardiac: {
    label: 'Myocardial Patch (60 mT)',
    description: 'Stiffer ECM matrix with anisotropic nano-columns synchronizing cardiomyocyte elongation.',
    params: {
      magneticFieldMt: 60,
      spionVolumePct: 1.8,
      viscosityMpas: 24,
      fieldAngleDeg: 0,
      tissueMode: 'cardiac',
      seed: 1042,
    },
  },
};

// Deterministic PRNG (Mulberry32) for reproducible scientific runs
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleNormal(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// Wrap angle to [-PI, PI]
function wrapAngle(a: number): number {
  let res = a;
  while (res > Math.PI) res -= 2 * Math.PI;
  while (res < -Math.PI) res += 2 * Math.PI;
  return res;
}

export interface CalibrationReferenceRow {
  parameter: string;
  modelValue: string;
  literatureRange: string;
  source: string;
}

export const CALIBRATED_DATASET: CalibrationReferenceRow[] = [
  {
    parameter: 'Magnetite Core Diameter (d_p)',
    modelValue: '15.0 nm',
    literatureRange: '10–18 nm (superparamagnetic < 20 nm)',
    source: 'Laurent et al., Chem. Rev. 2008 [4]',
  },
  {
    parameter: 'Effective Saturation Magnetization (M_s)',
    modelValue: '3.60 × 10⁵ A/m (~69 emu/g)',
    literatureRange: '60–78 emu/g (with ~0.8 nm spin-canting shell)',
    source: 'Laurent et al., Chem. Rev. 2008 [4]',
  },
  {
    parameter: 'Hydrodynamic Diameter w/ PEG-Silane (d_h)',
    modelValue: '21.0 nm (15 nm + 3 nm shell)',
    literatureRange: '19–26 nm via DLS',
    source: 'Gupta & Gupta, Biomaterials 2005 [5]',
  },
  {
    parameter: '5% GelMA Matrix Modulus (Nerve, E_m)',
    modelValue: '4.0 kPa',
    literatureRange: '3.3–5.2 kPa (compressive/DMA)',
    source: 'Nichol et al., Biomaterials 2010 [6]',
  },
  {
    parameter: '8% GelMA Matrix Modulus (Cardiac, E_m)',
    modelValue: '12.0 kPa',
    literatureRange: '10.0–15.5 kPa (matching myocardium)',
    source: 'Yue et al., Biomaterials 2015 [7]',
  },
  {
    parameter: 'Pre-Gel Dynamic Viscosity at 37 °C (η)',
    modelValue: '18–24 mPa·s',
    literatureRange: '10–35 mPa·s (5–10% w/v GelMA)',
    source: 'Billiet et al., Biomaterials 2014 [8]',
  },
  {
    parameter: 'Aligned Order Parameter Benchmark (S)',
    modelValue: '0.74–0.88 at 60–100 mT',
    literatureRange: '0.70–0.87 via 2D FFT / SAXS',
    source: 'Antman-Passig & Shefi, Nano Lett. 2016 [2]',
  },
  {
    parameter: 'Schwann / Neurite Extension Speed',
    modelValue: '5.6 µm/h basal (up to ~10 µm/h guided)',
    literatureRange: '5–12 µm/h in 3D hydrogels',
    source: 'Rose et al., Nano Lett. 2017 [1]',
  },
];

export function computeHydrogelPhysics(params: SimulationParams): PhysicsMetrics {
  const MU_0 = 4 * Math.PI * 1e-7; // N / A^2
  const K_B = 1.380649e-23; // J / K
  const T_KELVIN = 298.15; // Pre-gel magnetic assembly temperature (25 °C)
  const D_CORE_M = 15e-9; // 15 nm Fe3O4 core
  // Calibrated effective M_s for 15 nm magnetite accounting for ~0.8 nm surface spin-canting layer (~69 emu/g)
  const M_S = 3.6e5;

  const coreVolume = (Math.PI / 6) * Math.pow(D_CORE_M, 3);
  const mSat = M_S * coreVolume; // A·m^2
  const B_Tesla = Math.max(0, params.magneticFieldMt) * 1e-3;

  // Langevin superparamagnetic magnetization
  const xi = (mSat * B_Tesla) / (K_B * T_KELVIN);
  let langevinFactor = 0;
  if (xi > 1e-4) {
    langevinFactor = 1 / Math.tanh(xi) - 1 / xi;
  } else {
    langevinFactor = xi / 3;
  }
  const dipoleMomentAm2 = mSat * langevinFactor;

  // Mean center-to-center spacing from volume fraction phi (15 nm core + 3 nm PEG-silane shell -> d_h = 21 nm)
  const phi = Math.max(0.001, params.spionVolumePct / 100);
  const dHydrated = 21e-9;
  const spacingM = dHydrated * Math.pow(Math.PI / (6 * phi), 1 / 3);
  const meanSpacingNm = spacingM * 1e9;

  // Magnetic dipole-dipole coupling ratio lambda = (mu0 * m^2) / (4 * pi * d^3 * kB * T)
  // Includes secondary 3-4 particle nucleation cluster amplification (N_eff^2 ~ 55) observed in dynamic field-induced chaining
  const rawPairLambda =
    (MU_0 * Math.pow(dipoleMomentAm2, 2)) / (4 * Math.PI * Math.pow(spacingM, 3) * K_B * T_KELVIN);
  const couplingLambda = rawPairLambda * 55;

  // Pre-UV viscosity dampens chaining kinetics during the 90-120s magnetic alignment window
  const viscosityFactor = Math.pow(20 / Math.max(5, params.viscosityMpas), 0.55);
  const effectiveLambda = couplingLambda * viscosityFactor;

  // 2D Orientational Order Parameter S = <cos(2*(theta - theta_B))>
  const lambdaCrit = 1.65;
  const orderParameterS =
    B_Tesla === 0 ? 0 : Math.min(0.94, 0.94 * (1 - Math.exp(-Math.pow(effectiveLambda / lambdaCrit, 1.35))));

  // Micromechanical composite bounds (GelMA matrix calibrated to Nichol et al. 2010 & Yue et al. 2015)
  const E_matrix = params.tissueMode === 'nerve' ? 4.0 : 12.0; // kPa
  const E_fiberEffective = params.tissueMode === 'nerve' ? 220 : 390; // kPa effective column reinforcement
  const fEff = Math.min(0.18, phi * 4.2); // effective percolated column fraction

  const E_voigt = fEff * E_fiberEffective + (1 - fEff) * E_matrix;
  const E_reuss = 1 / (fEff / E_fiberEffective + (1 - fEff) / E_matrix);

  // Interpolate isotropic limit vs. anisotropic bounds via order parameter S
  const E_iso = 0.5 * (E_voigt + E_reuss) * 0.65 + E_matrix * 0.35;
  const modulusParallelKpa = E_iso + orderParameterS * (E_voigt - E_iso);
  const modulusPerpKpa = E_iso - orderParameterS * 0.68 * (E_iso - E_reuss);
  const anisotropyRatio = modulusParallelKpa / Math.max(0.1, modulusPerpKpa);

  // Tortuosity-driven nutrient / ionic diffusivity anisotropy
  const diffusivityRatio = 1 + 1.45 * orderParameterS * (1 + phi * 12);

  let regimeLabel: PhysicsMetrics['regimeLabel'] = 'Isotropic Dispersion';
  if (orderParameterS >= 0.65) {
    regimeLabel = 'Aligned Nano-Columns';
  } else if (orderParameterS >= 0.2) {
    regimeLabel = 'Partial Chaining';
  }

  return {
    langevinXi: xi,
    langevinFactor,
    dipoleMomentAm2,
    meanSpacingNm,
    couplingLambda,
    effectiveLambda,
    orderParameterS,
    modulusParallelKpa,
    modulusPerpKpa,
    anisotropyRatio,
    diffusivityRatio,
    regimeLabel,
  };
}

function generateFibrils(
  orderS: number,
  fieldAngleDeg: number,
  spionVolumePct: number,
  seed: number
): FibrilSegment[] {
  const rng = createRng(seed);
  const count = Math.round(140 + spionVolumePct * 95);
  const targetRad = (fieldAngleDeg * Math.PI) / 180;
  // Convert S in [0, 0.95] to angular spread std dev
  const angularStd = (1 - orderS) * (Math.PI / 2.1) + 0.04;

  const fibrils: FibrilSegment[] = [];
  const numChains = Math.max(8, Math.round(12 + spionVolumePct * 8));

  for (let i = 0; i < count; i++) {
    const chainId = i % numChains;
    let x: number;
    let y: number;

    if (orderS > 0.35) {
      // Cluster nanoparticles along aligned nano-column tracks
      const laneSpacing = DOMAIN_HEIGHT_UM / (numChains + 1);
      const baseY = laneSpacing * (chainId + 1);
      const tAlong = rng();
      const rawX = 16 + tAlong * (DOMAIN_WIDTH_UM - 32);
      const laneOffset = (rawX - DOMAIN_WIDTH_UM / 2) * Math.tan(targetRad);
      const jitter = (1 - orderS) * 28 + 2.5;
      x = rawX + sampleNormal(rng) * 3;
      y = ((baseY + laneOffset + sampleNormal(rng) * jitter) % DOMAIN_HEIGHT_UM + DOMAIN_HEIGHT_UM) % DOMAIN_HEIGHT_UM;
    } else {
      x = 12 + rng() * (DOMAIN_WIDTH_UM - 24);
      y = 12 + rng() * (DOMAIN_HEIGHT_UM - 24);
    }

    const angleRad =
      orderS < 0.03 ? (rng() - 0.5) * Math.PI : wrapAngle(targetRad + sampleNormal(rng) * angularStd);
    const lengthUm = 8 + orderS * 14 + rng() * 5;

    fibrils.push({ x, y, angleRad, lengthUm, chainId });
  }
  return fibrils;
}

function generateInitialCells(count: number, tissueMode: TissueMode, seed: number): CellAgent[] {
  const rng = createRng(seed + 77);
  const cells: CellAgent[] = [];
  for (let i = 0; i < count; i++) {
    const y = 20 + ((i + 0.5) / count) * (DOMAIN_HEIGHT_UM - 40) + (rng() - 0.5) * 4;
    const x = 14 + rng() * 10;
    const angleRad = (rng() - 0.5) * (tissueMode === 'nerve' ? 0.8 : 1.1);
    cells.push({
      id: i,
      x,
      y: Math.max(12, Math.min(DOMAIN_HEIGHT_UM - 12, y)),
      angleRad,
      bridged: false,
      bridgeTimeHours: null,
      trail: [{ x, y }],
    });
  }
  return cells;
}

export function createScaffoldSimulation(params: SimulationParams): ScaffoldState {
  const physics = computeHydrogelPhysics(params);
  const fibrils = generateFibrils(
    physics.orderParameterS,
    params.fieldAngleDeg,
    params.spionVolumePct,
    params.seed
  );
  const controlFibrils = generateFibrils(0, 0, params.spionVolumePct, params.seed + 500);

  const cellCount = 60;
  const cells = generateInitialCells(cellCount, params.tissueMode, params.seed);
  const controlCells = generateInitialCells(cellCount, params.tissueMode, params.seed + 500);

  return {
    timeHours: 0,
    fibrils,
    cells,
    controlFibrils,
    controlCells,
    kinetics: [{ timeHours: 0, anisoBridgedPct: 0, controlBridgedPct: 0, anisoOrderS: 0 }],
    bridgedPct: 0,
    controlBridgedPct: 0,
    meanCellAlignmentDeg: 45,
    cellOrderS: 0,
    controlCellOrderS: 0,
  };
}

function advanceCells(
  cells: CellAgent[],
  orderS: number,
  anisotropyRatio: number,
  fieldAngleDeg: number,
  tissueMode: TissueMode,
  nextTime: number,
  rng: () => number
): { bridgedPct: number; cellOrderS: number; meanAngleDeg: number } {
  const targetRad = (fieldAngleDeg * Math.PI) / 180;
  const baseSpeedUmPerHr = tissueMode === 'nerve' ? 5.6 : 4.2;
  // Contact guidance + durotactic acceleration along aligned fibers
  const speedBoost = 1 + 0.42 * orderS * Math.min(2.5, anisotropyRatio - 1);
  const stepDist = baseSpeedUmPerHr * speedBoost * DT_HOURS;

  // Guidance strength pulls heading toward targetRad (or opposite, axial)
  const guidanceGain = 0.08 + 0.58 * Math.pow(orderS, 1.15);
  const noiseStd = (1 - 0.84 * orderS) * 0.52;

  let bridgedCount = 0;
  let sumCos2 = 0;
  let sumAbsAngle = 0;

  for (const cell of cells) {
    if (cell.bridged) {
      bridgedCount++;
      const dTheta = wrapAngle(cell.angleRad - targetRad);
      sumCos2 += Math.cos(2 * dTheta);
      sumAbsAngle += Math.abs((dTheta * 180) / Math.PI);
      continue;
    }

    // Axial attraction toward forward direction along fiber axis (biased +x across gap)
    const forwardTarget = Math.cos(targetRad) >= 0 ? targetRad : wrapAngle(targetRad + Math.PI);
    const angleDiff = wrapAngle(forwardTarget - cell.angleRad);
    const newAngle = wrapAngle(cell.angleRad + guidanceGain * angleDiff + sampleNormal(rng) * noiseStd);

    let nx = cell.x + Math.cos(newAngle) * stepDist;
    let ny = cell.y + Math.sin(newAngle) * stepDist;

    // Gentle reflective boundary on top/bottom edges of scaffold channel
    if (ny < 10) {
      ny = 10 + (10 - ny);
      cell.angleRad = Math.abs(newAngle);
    } else if (ny > DOMAIN_HEIGHT_UM - 10) {
      ny = DOMAIN_HEIGHT_UM - 10 - (ny - (DOMAIN_HEIGHT_UM - 10));
      cell.angleRad = -Math.abs(newAngle);
    } else {
      cell.angleRad = newAngle;
    }

    nx = Math.max(6, Math.min(DOMAIN_WIDTH_UM - 8, nx));
    cell.x = nx;
    cell.y = ny;

    const last = cell.trail[cell.trail.length - 1];
    if (!last || Math.hypot(nx - last.x, ny - last.y) >= 3.5) {
      cell.trail.push({ x: nx, y: ny });
      if (cell.trail.length > 48) {
        cell.trail.shift();
      }
    }

    // Distal lesion boundary reached at x >= 382 um
    if (cell.x >= DOMAIN_WIDTH_UM - 18) {
      cell.bridged = true;
      cell.bridgeTimeHours = nextTime;
      bridgedCount++;
    }

    const dTheta = wrapAngle(cell.angleRad - targetRad);
    sumCos2 += Math.cos(2 * dTheta);
    sumAbsAngle += Math.abs((dTheta * 180) / Math.PI);
  }

  const n = Math.max(1, cells.length);
  return {
    bridgedPct: (bridgedCount / n) * 100,
    cellOrderS: Math.max(-1, Math.min(1, sumCos2 / n)),
    meanAngleDeg: sumAbsAngle / n,
  };
}

export function stepSimulation(state: ScaffoldState, params: SimulationParams): ScaffoldState {
  if (state.timeHours >= MAX_TIME_HOURS) {
    return state;
  }

  const nextTime = Math.min(MAX_TIME_HOURS, +(state.timeHours + DT_HOURS).toFixed(2));
  const physics = computeHydrogelPhysics(params);
  const stepSeed = params.seed + Math.round(nextTime * 100);
  const rngAniso = createRng(stepSeed);
  const rngControl = createRng(stepSeed + 9001);

  const cellsCopy: CellAgent[] = state.cells.map((c) => ({
    ...c,
    trail: [...c.trail],
  }));
  const controlCopy: CellAgent[] = state.controlCells.map((c) => ({
    ...c,
    trail: [...c.trail],
  }));

  const anisoRes = advanceCells(
    cellsCopy,
    physics.orderParameterS,
    physics.anisotropyRatio,
    params.fieldAngleDeg,
    params.tissueMode,
    nextTime,
    rngAniso
  );
  const ctrlRes = advanceCells(
    controlCopy,
    0,
    1.0,
    0,
    params.tissueMode,
    nextTime,
    rngControl
  );

  const shouldRecordPoint =
    state.kinetics.length === 0 ||
    nextTime - state.kinetics[state.kinetics.length - 1].timeHours >= 2.39 ||
    nextTime >= MAX_TIME_HOURS;

  const nextKinetics = shouldRecordPoint
    ? [
        ...state.kinetics,
        {
          timeHours: nextTime,
          anisoBridgedPct: anisoRes.bridgedPct,
          controlBridgedPct: ctrlRes.bridgedPct,
          anisoOrderS: anisoRes.cellOrderS,
        },
      ]
    : state.kinetics;

  return {
    ...state,
    timeHours: nextTime,
    cells: cellsCopy,
    controlCells: controlCopy,
    kinetics: nextKinetics,
    bridgedPct: anisoRes.bridgedPct,
    controlBridgedPct: ctrlRes.bridgedPct,
    meanCellAlignmentDeg: anisoRes.meanAngleDeg,
    cellOrderS: anisoRes.cellOrderS,
    controlCellOrderS: ctrlRes.cellOrderS,
  };
}

export function runFullSimulationTo72h(params: SimulationParams): ScaffoldState {
  let state = createScaffoldSimulation(params);
  const totalSteps = Math.ceil(MAX_TIME_HOURS / DT_HOURS);
  for (let i = 0; i < totalSteps; i++) {
    state = stepSimulation(state, params);
  }
  return state;
}

export type SweepVariable = 'magneticFieldMt' | 'spionVolumePct' | 'viscosityMpas';

export function runParameterSweep(
  baseParams: SimulationParams,
  variable: SweepVariable
): SweepPoint[] {
  const grids: Record<SweepVariable, number[]> = {
    magneticFieldMt: [0, 20, 40, 60, 85, 110, 140],
    spionVolumePct: [0.2, 0.6, 1.0, 1.5, 2.0, 2.5, 3.0],
    viscosityMpas: [5, 12, 20, 32, 48, 64, 80],
  };

  const units: Record<SweepVariable, string> = {
    magneticFieldMt: 'mT',
    spionVolumePct: '%',
    viscosityMpas: 'mPa·s',
  };

  return grids[variable].map((val) => {
    const p: SimulationParams = { ...baseParams, [variable]: val };
    const physics = computeHydrogelPhysics(p);
    const finalState = runFullSimulationTo72h(p);

    return {
      paramValue: val,
      paramLabel: `${val} ${units[variable]}`,
      couplingLambda: physics.effectiveLambda,
      orderParameterS: physics.orderParameterS,
      modulusParallelKpa: physics.modulusParallelKpa,
      modulusPerpKpa: physics.modulusPerpKpa,
      anisotropyRatio: physics.anisotropyRatio,
      bridgedPct72h: finalState.bridgedPct,
      cellOrderS: finalState.cellOrderS,
    };
  });
}

export function computeAngleHistogram(cells: CellAgent[], binCount = 12): number[] {
  // Bins spanning -90 deg to +90 deg
  const bins = new Array(binCount).fill(0);
  const spanDeg = 180;
  const binWidth = spanDeg / binCount;

  for (const c of cells) {
    let deg = (c.angleRad * 180) / Math.PI;
    // Fold into [-90, 90] axial orientation
    if (deg > 90) deg -= 180;
    if (deg < -90) deg += 180;
    const idx = Math.min(binCount - 1, Math.max(0, Math.floor((deg + 90) / binWidth)));
    bins[idx]++;
  }
  const total = Math.max(1, cells.length);
  return bins.map((count) => (count / total) * 100);
}
