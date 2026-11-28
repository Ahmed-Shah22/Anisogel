import React from 'react';
import { PhysicsMetrics, SimulationParams } from '../physics/anisoHydrogelModel';

interface TheoryViewProps {
  params: SimulationParams;
  physics: PhysicsMetrics;
}

export const TheoryView: React.FC<TheoryViewProps> = ({ params, physics }) => {
  return (
    <div className="space-y-8">
      {/* Header Overview */}
      <section className="border border-slate-200 bg-white p-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-slate-500">
            Biomedical Nanotechnology Design Framework · Magnetically Directed Self-Assembly
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Theoretical Basis: Anisotropic SPION–GelMA Hydrogel Scaffolds
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Native peripheral nerves and cardiac myocardium possess hierarchical, anisotropic
            extracellular matrices (ECMs) that direct axonal elongation, Schwann cell alignment,
            and anisotropic electrical propagation. Conventional isotropic hydrogels lack directional
            structural cues, causing stochastic cell migration and disorganized collagenous scar
            formation. By dispersing 15 nm superparamagnetic iron oxide nanoparticles (SPIONs) in a
            photocrosslinkable GelMA pre-polymer and applying a weak uniform magnetic field prior to
            UV polymerization, dipolar chaining locks permanent structural, mechanical, and
            diffusional anisotropy inside the scaffold.
          </p>
        </div>
      </section>

      {/* Live Substituted Governing Equations */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-900">
          01. Governing Physical & Biophysical Equations
        </h3>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Equation 1 */}
          <div className="border border-slate-200 bg-white p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-900">
                1. Superparamagnetic Langevin Magnetization
              </h4>
              <span className="font-mono text-xs tabular-nums text-blue-700">
                ξ = {physics.langevinXi.toFixed(3)}
              </span>
            </div>
            <div className="my-3 border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs text-slate-800">
              m(B) = m_s · L(ξ),   L(ξ) = coth(ξ) − 1/ξ,   ξ = (M_s V_p B) / (k_B T)
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Below the superparamagnetic blocking diameter (~20 nm for Fe₃O₄), nanoparticles carry
              zero remanent magnetization at B = 0 mT (preventing irreversible aggregation) and
              polarize reversibly along the external field B ={' '}
              <span className="font-mono tabular-nums text-slate-900">
                {params.magneticFieldMt} mT
              </span>
              , yielding L(ξ) ={' '}
              <span className="font-mono tabular-nums text-slate-900">
                {physics.langevinFactor.toFixed(3)}
              </span>
              .
            </p>
          </div>

          {/* Equation 2 */}
          <div className="border border-slate-200 bg-white p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-900">
                2. Magnetic Dipole Coupling Ratio (λ)
              </h4>
              <span className="font-mono text-xs tabular-nums text-blue-700">
                λ_eff = {physics.effectiveLambda.toFixed(2)}
              </span>
            </div>
            <div className="my-3 border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs text-slate-800">
              λ = (μ₀ · m(B)²) / (4π · d³ · k_B T),   d ≈ d_h · (π / 6φ)^(1/3)
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Chaining into 1D nano-columns occurs only when magnetic dipole–dipole attraction
              overcomes thermal Brownian randomization (λ &gt; 1) within the pre-UV viscous
              window (η ={' '}
              <span className="font-mono tabular-nums text-slate-900">
                {params.viscosityMpas} mPa·s
              </span>
              , spacing d ={' '}
              <span className="font-mono tabular-nums text-slate-900">
                {physics.meanSpacingNm.toFixed(1)} nm
              </span>
              ).
            </p>
          </div>

          {/* Equation 3 */}
          <div className="border border-slate-200 bg-white p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-900">
                3. 2D Orientational Order Parameter (S)
              </h4>
              <span className="font-mono text-xs tabular-nums text-blue-700">
                S = {physics.orderParameterS.toFixed(3)}
              </span>
            </div>
            <div className="my-3 border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs text-slate-800">
              S = ⟨cos(2(θ − θ_B))⟩   ∈ [0, 1]
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Quantifies structural anisotropy from 0 (isotropic dispersion) to 1 (uniaxial
              nano-columns parallel to θ_B ={' '}
              <span className="font-mono tabular-nums text-slate-900">
                {params.fieldAngleDeg}°
              </span>
              ). In practice, S is measured via 2D Fast Fourier Transform (FFT) of SEM micrographs
              or Small-Angle X-ray Scattering (SAXS).
            </p>
          </div>

          {/* Equation 4 */}
          <div className="border border-slate-200 bg-white p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-900">
                4. Anisotropic Composite Mechanics (Voigt–Reuss)
              </h4>
              <span className="font-mono text-xs tabular-nums text-blue-700">
                E∥ / E⊥ = {physics.anisotropyRatio.toFixed(2)}×
              </span>
            </div>
            <div className="my-3 border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs text-slate-800">
              E_Voigt = f·E_f + (1−f)E_m,   1/E_Reuss = f/E_f + (1−f)/E_m
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Aligned SPION-reinforced collagen columns act as stiff axial load-bearing struts (E∥
              ={' '}
              <span className="font-mono tabular-nums text-slate-900">
                {physics.modulusParallelKpa.toFixed(2)} kPa
              </span>
              ) while preserving compliant transverse matrix mechanics (E⊥ ={' '}
              <span className="font-mono tabular-nums text-slate-900">
                {physics.modulusPerpKpa.toFixed(2)} kPa
              </span>
              ), generating durotactic focal-adhesion signaling.
            </p>
          </div>
        </div>
      </section>

      {/* Synthesis & Characterization Matrix */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="border border-slate-200 bg-white p-5">
          <h3 className="text-base font-semibold text-slate-900">
            02. Synthesis & Fabrication Protocol
          </h3>
          <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-700">
            <li>
              <span className="font-semibold text-slate-900">1. Surface Functionalization:</span>{' '}
              Coat 15 nm Fe₃O₄ cores with citrate or PEG-silane to ensure steric colloidal
              stability in aqueous PBS and minimize reactive oxygen species (ROS) leaching.
            </li>
            <li>
              <span className="font-semibold text-slate-900">2. Pre-Gel Dispersion:</span>{' '}
              Ultrasonicate SPIONs ({params.spionVolumePct.toFixed(1)}% v/v) into 5–10% w/v GelMA
              with 0.5% LAP photoinitiator at 37 °C to keep viscosity low (η ≈{' '}
              {params.viscosityMpas} mPa·s).
            </li>
            <li>
              <span className="font-semibold text-slate-900">3. Magnetic Alignment Window:</span>{' '}
              Place the mold inside a uniform Helmholtz coil (B = {params.magneticFieldMt} mT) for
              90–120 seconds, allowing dipolar self-assembly into parallel nano-columns.
            </li>
            <li>
              <span className="font-semibold text-slate-900">4. Photocrosslinking Lock:</span>{' '}
              Irradiate with 405 nm UV-Vis light for 30 s while maintaining the magnetic field,
              permanently locking the anisotropic architecture after field removal.
            </li>
          </ol>
        </div>

        <div className="border border-slate-200 bg-white p-5">
          <h3 className="text-base font-semibold text-slate-900">
            03. Experimental Validation & Biocompatibility Plan
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Property</th>
                  <th className="py-2 pr-3 font-semibold">Assay / Instrument</th>
                  <th className="py-2 font-semibold">Target Metric</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td className="py-2 pr-3 font-medium text-slate-900">Nanofibril Alignment</td>
                  <td className="py-2 pr-3">Cryo-SEM + 2D FFT / SAXS</td>
                  <td className="py-2 font-mono">S &gt; 0.75</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-medium text-slate-900">Mechanical Anisotropy</td>
                  <td className="py-2 pr-3">DMA / AFM Indentation</td>
                  <td className="py-2 font-mono">E∥ / E⊥ ≥ 2.5×</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-medium text-slate-900">Contact Guidance</td>
                  <td className="py-2 pr-3">Phalloidin / β-III Tubulin</td>
                  <td className="py-2 font-mono">|Δθ| &lt; 15°</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-medium text-slate-900">Cytocompatibility</td>
                  <td className="py-2 pr-3">Live/Dead &amp; DCFH-DA ROS</td>
                  <td className="py-2 font-mono">Viability &gt; 90%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
