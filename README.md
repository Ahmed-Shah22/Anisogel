# AnisoGel: Magnetically Aligned Anisotropic SPION–GelMA Hydrogel Simulator

> **Try It Yourself (Live Interactive Simulation):**  
> [Launch AnisoGel Simulator](https://ais-pre-32u6nn5fa6wr5es6tmohg5-833012451639.asia-southeast1.run.app/?B=85&phi=1.5&eta=18&angle=0&tissue=nerve)

An open-source computational design tool and physics-calibrated simulation exploring how 15 nm superparamagnetic iron oxide nanoparticles (SPIONs, Fe₃O₄) magnetically aligned inside gelatin methacryloyl (GelMA) hydrogels restore directional cellular bridging across peripheral nerve and cardiac myocardial defects.

## What This Tool Does (Plain Language)
Think of the simulator as two side-by-side microscope dishes spanning a 400 µm lesion gap:
- **Left Dish (0 mT Isotropic Control):** 15 nm magnetite cores stay randomly dispersed. Cells attach via RGD sites but migrate without a directional track and most stall before bridging the defect.
- **Right Dish (Magnetic Field On):** Before 405 nm photocrosslinking sets the gel, a uniform magnetic field chains the nanoparticles into parallel nano-columns across the wound. Once locked solid, cells sense the stiffer axial direction via focal adhesions and migrate straight across the 400 µm gap.

Four sliders adjust **Magnetic Flux Density ($B$, 0–150 mT)**, **SPION Volume Fraction ($\phi$, 0.2–3.0%)**, **Pre-Gel Viscosity ($\eta$, 5–80 mPa·s)**, and **Field Orientation ($\theta_B$)**. Any parameter set can be shared directly via URL query parameters (`?B=85&phi=1.5&eta=18&angle=0&tissue=nerve`).

## Repository Architecture
- `src/physics/anisoHydrogelModel.ts`: Analytical physics solver (`computeHydrogelPhysics`: Langevin dipole moments, viscous-damped dipolar coupling $\lambda_{\text{eff}}$, 2D orientational order $S$, Voigt–Reuss moduli $E_\parallel, E_\perp$), deterministic Mulberry32 stochastic scaffold/cell engine (`stepSimulation`), 7-point sweep generator (`runParameterSweep`), and peer-reviewed calibration table (`CALIBRATED_DATASET`).
- `src/components/MechanismSchematic.tsx`: 4-stage vector SVG mechanism figure (dispersion, dipolar chaining, 405 nm lock, contact guidance).
- `src/components/HydrogelCanvas.tsx`: High-DPI HTML5 canvas rendering micron grids, aligned SPION chains, magnetic flux lines, migration trails, and interactive coordinate probes.
- `src/components/ScientificPlots.tsx`: Live SVG 72-hour lesion bridging kinetics curve and 12-bin polar orientation rose plot.
- `src/components/SweepCharts.tsx` & `src/components/SweepView.tsx`: Automated parameter sweep lab with interactive dual-axis SVG plots and CSV export.
- `src/components/ReportView.tsx` & `src/utils/exportFigures.ts`: Synchronized **PDF Assignment Report** (with embedded Figures 1–4), **Overleaf LaTeX (`main.tex`)**, **GitHub README.md**, and 4-figure 2× PNG bundle exporter (`anisogel_mechanism_schematic.png`, `anisogel_comparison.png`, `anisogel_kinetics_rose.png`, `anisogel_sweep_curves.png`).
- `.github/workflows/deploy.yml`: Automated GitHub Pages build & publish workflow.

## Literature-Calibrated Constants
| Parameter | Model Value | Published Range | Reference |
| :--- | :--- | :--- | :--- |
| Magnetite Core Diameter ($d_p$) | 15.0 nm | 10–18 nm (superparamagnetic $< 20\text{ nm}$) | Laurent et al., *Chem. Rev.* 2008 [4] |
| Effective Saturation Magnetization ($M_s$) | $3.60 \times 10^5$ A/m (~69 emu/g) | 60–78 emu/g (with ~0.8 nm spin-canting shell) | Laurent et al., *Chem. Rev.* 2008 [4] |
| Hydrodynamic Diameter w/ PEG-Silane ($d_h$) | 21.0 nm | 19–26 nm via DLS | Gupta & Gupta, *Biomaterials* 2005 [5] |
| 5% GelMA Matrix Modulus (Nerve, $E_m$) | 4.0 kPa | 3.3–5.2 kPa | Nichol et al., *Biomaterials* 2010 [6] |
| 8% GelMA Matrix Modulus (Cardiac, $E_m$) | 12.0 kPa | 10.0–15.5 kPa | Yue et al., *Biomaterials* 2015 [7] |
| Pre-Gel Viscosity at 37 °C ($\eta$) | 18–24 mPa·s | 10–35 mPa·s | Billiet et al., *Biomaterials* 2014 [8] |
| Aligned Order Parameter ($S$) | 0.74–0.88 (60–100 mT) | 0.70–0.87 via 2D FFT / SAXS | Antman-Passig & Shefi, *Nano Lett.* 2016 [2] |
| Schwann / Neurite Speed | 5.6 µm/h basal (~10 µm/h guided) | 5–12 µm/h in 3D hydrogels | Rose et al., *Nano Lett.* 2017 [1] |

## Future Roadmap for Researchers & Industry
1. **Direct Micrograph Upload & 2D FFT Calibration** for fitting $S$ and $N_{\text{eff}}^2$ directly from cryo-SEM or confocal images.
2. **3D Non-Uniform Magnetostatics ($\nabla B$ & Halbach Array Designer)** for deep ($>1\text{ cm}$) clinical implants.
3. **405 nm Beer–Lambert Optical Cure-Depth Coupling** against magnetite loading $\phi$.
4. **Multi-Week MMP Degradation & MRI $T_2^*$ Clearance Modeling** extending beyond the 72 h migration window.
5. **Printable Wet-Lab Batch SOP Generator** outputting exact mg/mL mixing recipes and coil settings.

## Running Locally & Publishing to GitHub Pages
```bash
npm install
npm run dev
```
Push to `main` on GitHub and enable **Settings → Pages → Source: GitHub Actions** to publish your own live "Try It Yourself" URL automatically.

## References
1. Rose, J. C. et al. *Nano Letters* 17, 3782–3791 (2017).
2. Antman-Passig, M. & Shefi, O. *Nano Letters* 16, 2567–2573 (2016).
3. Pardo, A. et al. *ACS Nano* 15, 175–209 (2021).
4. Laurent, S. et al. *Chemical Reviews* 108, 2064–2110 (2008).
5. Gupta, A. K. & Gupta, M. *Biomaterials* 26, 3995–4021 (2005).
6. Nichol, J. W. et al. *Biomaterials* 31, 5536–5544 (2010).
7. Yue, K. et al. *Biomaterials* 73, 254–271 (2015).
8. Billiet, T. et al. *Biomaterials* 35, 49–62 (2014).
9. Ingber, D. E. *FASEB Journal* 20, 811–827 (2006).
