import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Image as ImageIcon, Printer } from 'lucide-react';
import {
  CALIBRATED_DATASET,
  PhysicsMetrics,
  ScaffoldState,
  SimulationParams,
  SweepPoint,
} from '../physics/anisoHydrogelModel';
import {
  downloadCanvasAsPng,
  downloadSideBySideSvgsAsPng,
  downloadSvgAsPng,
} from '../utils/exportFigures';
import { HydrogelCanvas } from './HydrogelCanvas';
import { MechanismSchematic } from './MechanismSchematic';
import { ScientificPlots } from './ScientificPlots';
import { SweepCharts } from './SweepCharts';

interface ReportViewProps {
  params: SimulationParams;
  physics: PhysicsMetrics;
  simState: ScaffoldState;
  sweepResults: SweepPoint[];
}

type DocMode = 'academic' | 'latex' | 'readme';

export const ReportView: React.FC<ReportViewProps> = ({
  params,
  physics,
  simState,
  sweepResults,
}) => {
  const [docMode, setDocMode] = useState<DocMode>('academic');
  const [studentName, setStudentName] = useState('Ahmed');
  const [instructorName, setInstructorName] = useState('Dr. Muneeza Atta Rehman');
  const [courseTitle, setCourseTitle] = useState('Nanotechnology in Biomedical Sciences (20 Marks)');
  const [repoUrl, setRepoUrl] = useState('https://github.com/Ahmed-Shah22/Anisogel');
  const [liveSimBaseUrl, setLiveSimBaseUrl] = useState(() => {
    if (typeof window !== 'undefined' && !window.location.hostname.startsWith('ais-dev-')) {
      return `${window.location.origin}${window.location.pathname}`.replace(/\/+$/, '');
    }
    return 'https://ahmed-shah22.github.io/Anisogel';
  });
  const [copied, setCopied] = useState(false);
  const [exportingFigs, setExportingFigs] = useState(false);

  const schematicSvgRef = useRef<SVGSVGElement | null>(null);
  const reportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const kineticsSvgRef = useRef<SVGSVGElement | null>(null);
  const polarSvgRef = useRef<SVGSVGElement | null>(null);
  const sweepLeftSvgRef = useRef<SVGSVGElement | null>(null);
  const sweepRightSvgRef = useRef<SVGSVGElement | null>(null);

  const liveTryItUrl = useMemo(() => {
    const cleanBase = liveSimBaseUrl.trim().replace(/\/+$/, '');
    const q = new URLSearchParams({
      B: String(params.magneticFieldMt),
      phi: params.spionVolumePct.toFixed(1),
      eta: String(params.viscosityMpas),
      angle: String(params.fieldAngleDeg),
      tissue: params.tissueMode,
    });
    return `${cleanBase}/?${q.toString()}`;
  }, [liveSimBaseUrl, params]);

  const formattedDate = useMemo(
    () =>
      new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  );

  useEffect(() => {
    document.documentElement.style.setProperty('--print-date', `"${formattedDate}"`);
  }, [formattedDate]);

  const tissueName =
    params.tissueMode === 'nerve'
      ? 'Peripheral Nerve and Spinal Cord Repair'
      : 'Post-Infarction Cardiac Myocardium Repair';
  const cellType =
    params.tissueMode === 'nerve'
      ? 'Schwann cells and extending axonal growth cones'
      : 'cardiomyocytes and cardiac fibroblasts';
  const gelmaPct = params.tissueMode === 'nerve' ? '5% w/v' : '8% w/v';

  const latexContent = useMemo(() => {
    const sweepRowsTex = sweepResults
      .map(
        (r) =>
          `    ${r.paramLabel.replace('%', '\\%')} & ${r.couplingLambda.toFixed(2)} & ${r.orderParameterS.toFixed(3)} & ${r.modulusParallelKpa.toFixed(2)} & ${r.modulusPerpKpa.toFixed(2)} & ${r.anisotropyRatio.toFixed(2)}$\\times$ & ${r.bridgedPct72h.toFixed(1)}\\% \\\\`
      )
      .join('\n');

    const calLatexCitations: Record<string, string> = {
      'Laurent et al., Chem. Rev. 2008 [4]': 'Laurent et al.\\ \\cite{laurent2008}',
      'Gupta & Gupta, Biomaterials 2005 [5]': 'Gupta \\& Gupta \\cite{gupta2005}',
      'Nichol et al., Biomaterials 2010 [6]': 'Nichol et al.\\ \\cite{nichol2010}',
      'Yue et al., Biomaterials 2015 [7]': 'Yue et al.\\ \\cite{yue2015}',
      'Billiet et al., Biomaterials 2014 [8]': 'Billiet et al.\\ \\cite{billiet2014}',
      'Antman-Passig & Shefi, Nano Lett. 2016 [2]': 'Antman-Passig \\& Shefi \\cite{antman2016}',
      'Rose et al., Nano Lett. 2017 [1]': 'Rose et al.\\ \\cite{rose2017}',
    };

    const calRowsTex = CALIBRATED_DATASET.map(
      (c) =>
        `    ${c.parameter.replace(/%/g, '\\%').replace(/·/g, '$\\cdot$')} & ${c.modelValue
          .replace(/%/g, '\\%')
          .replace(/×/g, '$\\times$')
          .replace(/⁵/g, '$^5$')
          .replace(/µ/g, '$\\mu$')
          .replace(/·/g, '$\\cdot$')} & ${c.literatureRange
          .replace(/%/g, '\\%')
          .replace(/µ/g, '$\\mu$')
          .replace(/·/g, '$\\cdot$')} & ${calLatexCitations[c.source] ?? c.source} \\\\`
    ).join('\n');

    return `\\documentclass[11pt,a4paper]{article}
\\usepackage[margin=0.9in,headheight=14pt]{geometry}
\\usepackage{amsmath,amssymb}
\\usepackage{booktabs}
\\usepackage{fancyhdr}
\\usepackage{graphicx}
\\usepackage{hyperref}
\\usepackage{microtype}
\\usepackage{xcolor}

\\hypersetup{
  colorlinks=true,
  linkcolor=blue!60!black,
  citecolor=blue!60!black,
  urlcolor=blue!60!black
}

\\pagestyle{fancy}
\\fancyhf{}
\\fancyhead[R]{\\today}
\\fancyfoot[C]{\\thepage}
\\renewcommand{\\headrulewidth}{0pt}
\\renewcommand{\\footrulewidth}{0pt}

\\title{\\textbf{Magnetically Aligned Anisotropic SPION--GelMA Hydrogels for ${tissueName}}}
\\author{${studentName} \\\\ \\small ${instructorName} \\\\ \\small ${courseTitle}}
\\date{\\today}

\\begin{document}
\\maketitle
\\thispagestyle{fancy}

\\begin{abstract}
Nerves and heart muscle do not heal well inside ordinary hydrogels because those gels look the same in every direction. Even when cells attach and survive, they have no directional track to follow, so they wander and lay down disorganized scar tissue \\cite{rose2017,antman2016}. For this assignment, I designed an injectable hydrogel made from ${gelmaPct} gelatin methacryloyl (GelMA) loaded with 15~nm PEG-silane-coated magnetite nanoparticles ($\\text{Fe}_3\\text{O}_4$, $\\phi = ${params.spionVolumePct.toFixed(1)}\\%\\text{ v/v}$). Placing the liquid gel inside a weak ${params.magneticFieldMt}\\text{ mT}$ magnetic field for about two minutes pulls the nanoparticles into parallel chains ($\\lambda_{\\text{eff}} = ${physics.effectiveLambda.toFixed(2)}$) before 405~nm light locks the gel solid. That creates an orientational order of $S = ${physics.orderParameterS.toFixed(3)}$ and makes the gel ${physics.anisotropyRatio.toFixed(2)}$$\\times$ stiffer along the chains ($E_{\\parallel} = ${physics.modulusParallelKpa.toFixed(2)}\\text{ kPa}$ vs.\\ $E_{\\perp} = ${physics.modulusPerpKpa.toFixed(2)}\\text{ kPa}$). To test whether those equations actually change cell behavior, I built an interactive simulation tool calibrated against published rheometry, magnetometry, and 3D migration measurements. Over 72 simulated hours across a $400~\\mu\\text{m}$ wound gap, ${cellType} bridged ${simState.bridgedPct.toFixed(1)}\\%$ of the aligned scaffold compared with ${simState.controlBridgedPct.toFixed(1)}\\%$ in the zero-magnet control.
\\end{abstract}

\\section{What This Simulation Tool Does (Plain-Language Overview)}
Before looking at equations or code, it helps to picture what the simulator actually shows on screen. Think of it as two side-by-side microscope dishes containing a $400~\\mu\\text{m}$ gap across an injured nerve or piece of heart muscle:
\\begin{itemize}
    \\item \\textbf{Left dish (No Magnet, 0~mT):} Tiny iron oxide nanoparticles sit scattered at random inside the liquid gel. Cells start along the left edge and try to crawl across the gap, but because there are no tracks to follow, they drift sideways and most stall before reaching the other side.
    \\item \\textbf{Right dish (Magnet On, ${params.magneticFieldMt}~mT):} Before the gel hardens, a uniform magnetic field pulls those nanoparticles into neat parallel columns pointing across the wound. Once light locks the gel solid, those columns act like microscopic train tracks. Cells feel the firmer direction, stretch out along the tracks, and cross the $400~\\mu\\text{m}$ gap much faster.
\\end{itemize}
Four sliders let you adjust magnet strength ($B$), nanoparticle dose ($\\phi$), pre-gel viscosity ($\\eta$), and magnet angle ($\\theta_B$). Moving any slider updates the tracks, replays 72~hours of cell movement, plots an orientation rose chart, and runs an automated sweep table. Anyone can open the pre-loaded interactive simulator online and test these parameters directly at: \\url{${liveTryItUrl}}.

\\section{System Architecture of the Simulator}
To keep the physics, cell behavior, and graphics cleanly separated, the application is organized into three deterministic layers:

\\subsection{Layer 1: Analytical Physics Solver}
The first module takes the operating parameters ($B$, $\\phi$, $\\eta$, $\\theta_B$, and target tissue) and computes steady-state material properties without random noise. It evaluates the Langevin magnetization factor $L(\\xi)$ for 15~nm magnetite cores, estimates mean particle spacing $d$ from $\\phi$, applies a viscous drag correction for $\\eta$ during the 90--120~s alignment window to obtain $\\lambda_{\\text{eff}}$, maps $\\lambda_{\\text{eff}}$ to the 2D order parameter $S$, and interpolates between axial Voigt and transverse Reuss composite bounds to output $E_{\\parallel}$, $E_{\\perp}$, and directional diffusivity ratio $D_{\\parallel}/D_{\\perp}$.

\\subsection{Layer 2: Seeded Stochastic Scaffold and Cell Engine}
Because a scientific figure must be repeatable, the simulation uses a deterministic Mulberry32 generator (seed \\texttt{1042}) rather than unseeded browser randomness. Given $S$ and $\\theta_B$, it places 140--425 SPION fibril segments across a $400~\\mu\\text{m} \\times 260~\\mu\\text{m}$ channel---dispersed uniformly when $S \\approx 0$, and clustered into parallel lanes as $S \\to 1$. Sixty cell agents start along the proximal boundary ($x \\approx 14~\\mu\\text{m}$) and march forward in discrete steps ($\\Delta t = 0.6\\text{ h}$ up to $72\\text{ h}$) via a biased persistent random walk whose turning variance shrinks and axial pull strengthens with $S$ and $E_{\\parallel}/E_{\\perp}$. An identical zero-field control group ($B = 0\\text{ mT}$) runs in parallel.

\\subsection{Layer 3: Sweep Runner and Visualization Interface}
The sweep module evaluates full 72-hour trajectories across seven values of $B$, $\\phi$, or $\\eta$ in milliseconds for CSV export, while a high-DPI HTML5 canvas and two SVG charts render cell trails, bridging curves, and a 12-bin orientation rose plot.

\\section{Simulation Reliability and Literature Calibration}
Every material and cellular constant in the solver is calibrated against peer-reviewed measurements (Table~\\ref{tab:calibration}).

\\begin{table}[htbp]
\\centering
\\caption{Literature-calibrated physical and biological dataset used in the \\textit{AnisoGel} solver.}
\\label{tab:calibration}
\\small
\\begin{tabular}{llll}
\\toprule
\\textbf{Parameter} & \\textbf{Model Value} & \\textbf{Published Range} & \\textbf{Reference} \\\\
\\midrule
${calRowsTex}
\\bottomrule
\\end{tabular}
\\end{table}

\\subsection{Calibration Check and Model Boundaries}
During calibration, plugging a single isolated 15~nm magnetite core ($M_s = 3.6\\times 10^5\\text{ A/m}$, accounting for the $\\sim$0.8~nm surface spin-canting shell \\cite{laurent2008}) into the pair dipole formula at $B = 85\\text{ mT}$ and $d = 68.6\\text{ nm}$ gives $\\lambda_{\\text{pair}} \\approx 0.03 < 1$. Yet experiments with sub-20~nm SPIONs in hydrogels clearly observe chaining between $40$ and $100\\text{ mT}$ \\cite{rose2017,antman2016}. As soon as the field turns on, short 3--4 particle seed doublets and triplets nucleate transiently, multiplying effective $m_{\\text{eff}}^2$ by roughly $N_{\\text{eff}}^2 \\approx 55$ and pushing $\\lambda_{\\text{eff}}$ past 1 inside the experimental $40$--$100\\text{ mT}$ window.

Three simplifications bound the solver: (i) it tracks a $400\\times 260~\\mu\\text{m}$ 2D cross-section rather than 3D finite-element solid mechanics; (ii) it assumes a uniform field ($\\nabla B = 0$), whereas deep wounds ($>1\\text{ cm}$) under a single permanent magnet experience magnetophoretic drift rather than uniform chaining \\cite{pardo2021}; and (iii) matrix stiffness is held fixed over 72~h before multi-week MMP remodeling sets in \\cite{nichol2010}.

\\section{The Biomedical Problem and Nanomaterial Design}
Native peripheral nerves rely on longitudinally aligned Schwann cell tubes (Bands of B\\\"ungner) \\cite{rose2017}, and ventricular myocardium relies on aligned cardiomyocytes joined by polarized intercalated discs \\cite{pardo2021}. Standard isotropic hydrogels supply RGD binding peptides for cell survival \\cite{nichol2010}, yet because their pores and stiffness look identical along every axis, infiltrating ${cellType} migrate randomly and deposit disorganized scar collagen before bridging the defect \\cite{antman2016}.

My material design solves this while keeping syringe injectability through three choices:
\\begin{enumerate}
    \\item \\textbf{15~nm Magnetite Cores ($\\text{Fe}_3\\text{O}_4$):} Below $\\sim$20~nm, magnetite is superparamagnetic at 310~K \\cite{laurent2008}. Particles carry zero remanent magnetism when $B = 0\\text{ mT}$ so they do not clump inside the needle prior to injection.
    \\item \\textbf{PEG-Silane / Citrate Shell (3--4~nm):} Uncoated iron oxide rapidly adsorbs blood proteins (forming an unstable protein corona) and exposes surface $\\text{Fe}^{2+}$ ions that drive Fenton hydroxyl radical ($\\cdot\\text{OH}$) toxicity \\cite{gupta2005}. A 3--4~nm PEG-silane layer stabilizes colloidal dispersion in PBS and blocks surface catalysis \\cite{gupta2005}.
    \\item \\textbf{${gelmaPct} GelMA + 0.5\\% LAP (405~nm Cure):} GelMA preserves native RGD and MMP cleavage sites with tunable 4--12~kPa matrix stiffness matching neural and cardiac tissue \\cite{nichol2010,yue2015}. At pre-gel viscosity $\\eta = ${params.viscosityMpas}\\text{ mPa}\\cdot\\text{s}$ \\cite{billiet2014}, visible-violet 405~nm LAP crosslinking avoids 365~nm UV DNA damage and cures in ~30~s once magnetic alignment ($90$--$120\\text{ s}$) finishes \\cite{yue2015} (Figure~\\ref{fig:mechanism_schematic}).
\\end{enumerate}

\\begin{figure}[htbp]
    \\centering
    % \\includegraphics[width=0.98\\textwidth]{anisogel_mechanism_schematic.png}
    \\fbox{\\parbox{0.92\\textwidth}{\\centering\\vspace{0.9cm}\\small [Upload \\texttt{anisogel\\_mechanism\\_schematic.png} from Download Figures (PNG) and uncomment \\texttt{\\textbackslash\\textbackslash includegraphics}]\\vspace{0.9cm}}}
    \\caption{Four-stage synthesis and contact-guidance workflow: (a) superparamagnetic 15~nm $\\text{Fe}_3\\text{O}_4$ + PEG-silane cores dispersed in ${gelmaPct} GelMA at 0~mT \\cite{laurent2008,gupta2005}; (b) magnetic dipolar chaining at $B = ${params.magneticFieldMt}\\text{ mT}$ for 90--120~s \\cite{rose2017,antman2016}; (c) 405~nm LAP photocrosslinking locking anisotropic columns \\cite{yue2015}; and (d) integrin--FAK--RhoA/ROCK contact guidance across the 400~$\\mu$m gap \\cite{rose2017,ingber2006}.}
    \\label{fig:mechanism_schematic}
\\end{figure}

\\section{Governing Equations and Mechanobiology}
Induced dipole moment $m(B)$, dipolar coupling $\\lambda_{\\text{eff}}$, 2D order parameter $S$, and Voigt--Reuss bounds $E_{\\parallel}, E_{\\perp}$ follow:
\\begin{equation}
    m(B) = M_s V_p \\left(\\coth\\xi - \\frac{1}{\\xi}\\right), \\quad \\xi = \\frac{M_s V_p B}{k_B T}, \\quad \\lambda_{\\text{eff}} = N_{\\text{eff}}^2 \\frac{\\mu_0 m^2}{4\\pi d^3 k_B T}\\left(\\frac{\\eta_0}{\\eta}\\right)^{0.55}
\\end{equation}
\\begin{equation}
    S = \\langle \\cos(2(\\theta - \\theta_B)) \\rangle, \\qquad E_{\\text{Voigt}} = f_{\\text{eff}}E_f + (1-f_{\\text{eff}})E_m, \\qquad \\frac{1}{E_{\\text{Reuss}}} = \\frac{f_{\\text{eff}}}{E_f} + \\frac{1-f_{\\text{eff}}}{E_m}
\\end{equation}
At $B = ${params.magneticFieldMt}\\text{ mT}$ and $\\phi = ${params.spionVolumePct.toFixed(1)}\\%$, these yield $L(\\xi) = ${physics.langevinFactor.toFixed(3)}$, $\\lambda_{\\text{eff}} = ${physics.effectiveLambda.toFixed(2)}$, $S = ${physics.orderParameterS.toFixed(3)}$, $E_{\\parallel} = ${physics.modulusParallelKpa.toFixed(2)}\\text{ kPa}$, and $E_{\\perp} = ${physics.modulusPerpKpa.toFixed(2)}\\text{ kPa}$ (${physics.anisotropyRatio.toFixed(2)}$$\\times$ contrast). Biologically, cells sense this contrast when $\\alpha_5\\beta_1$/$\\alpha_v\\beta_3$ integrins bind RGD sites beside stiffened chains, triggering FAK phosphorylation and RhoA/ROCK actomyosin tension along $\\theta_B$ so lamellipodia extend axially rather than branching sideways \\cite{ingber2006,rose2017}.

\\section{Simulation Results and Parameter Sweep}
At 72~h, the zero-field control ($B = 0\\text{ mT}$) reached \\textbf{${simState.controlBridgedPct.toFixed(1)}\\%} gap bridging ($S_{\\text{cell}} = ${simState.controlCellOrderS.toFixed(3)}$), whereas the aligned gel ($B = ${params.magneticFieldMt}\\text{ mT}$) achieved \\textbf{${simState.bridgedPct.toFixed(1)}\\%} bridging ($S_{\\text{cell}} = ${simState.cellOrderS.toFixed(3)}$). Figures~\\ref{fig:sim_comparison}--\\ref{fig:sweep_curves} and Table~\\ref{tab:sweep} record the spatial snapshot, bridging kinetics, orientation rose distribution, and parametric sensitivity sweep.

\\begin{figure}[htbp]
    \\centering
    % \\includegraphics[width=0.98\\textwidth]{anisogel_comparison.png}
    \\fbox{\\parbox{0.92\\textwidth}{\\centering\\vspace{0.9cm}\\small [Upload \\texttt{anisogel\\_comparison.png} from Download Figures (PNG) and uncomment \\texttt{\\textbackslash\\textbackslash includegraphics}]\\vspace{0.9cm}}}
    \\caption{Side-by-side 72~h comparison: $0\\text{ mT}$ isotropic control (left) vs.\\ $B = ${params.magneticFieldMt}\\text{ mT}$ aligned SPION--GelMA scaffold (right, $S = ${physics.orderParameterS.toFixed(3)}$).}
    \\label{fig:sim_comparison}
\\end{figure}

\\begin{figure}[htbp]
    \\centering
    % \\includegraphics[width=0.98\\textwidth]{anisogel_kinetics_rose.png}
    \\fbox{\\parbox{0.92\\textwidth}{\\centering\\vspace{0.9cm}\\small [Upload \\texttt{anisogel\\_kinetics\\_rose.png} from Download Figures (PNG) and uncomment \\texttt{\\textbackslash\\textbackslash includegraphics}]\\vspace{0.9cm}}}
    \\caption{72~h lesion bridging kinetics across the 400~$\\mu$m gap (left) and 12-bin cellular orientation rose plot relative to target axis $\\theta_B = ${params.fieldAngleDeg}^\\circ$ (right).}
    \\label{fig:kinetics_rose}
\\end{figure}

\\begin{figure}[htbp]
    \\centering
    % \\includegraphics[width=0.98\\textwidth]{anisogel_sweep_curves.png}
    \\fbox{\\parbox{0.92\\textwidth}{\\centering\\vspace{0.9cm}\\small [Upload \\texttt{anisogel\\_sweep\\_curves.png} from Download Figures (PNG) and uncomment \\texttt{\\textbackslash\\textbackslash includegraphics}]\\vspace{0.9cm}}}
    \\caption{Parametric sensitivity curves showing dipolar coupling $\\lambda_{\\text{eff}}$ and order $S$ (left) alongside modulus anisotropy $E_{\\parallel}/E_{\\perp}$ and 72~h gap bridging (right).}
    \\label{fig:sweep_curves}
\\end{figure}

\\begin{table}[htbp]
\\centering
\\caption{Parametric sensitivity sweep linking coupling $\\lambda_{\\text{eff}}$, order $S$, composite stiffness, and 72~h gap bridging.}
\\label{tab:sweep}
\\begin{tabular}{lcccccc}
\\toprule
\\textbf{Parameter} & $\\lambda_{\\text{eff}}$ & \\textbf{Order $S$} & $E_{\\parallel}$ (kPa) & $E_{\\perp}$ (kPa) & $E_{\\parallel}/E_{\\perp}$ & \\textbf{72h Bridged} \\\\
\\midrule
${sweepRowsTex}
\\bottomrule
\\end{tabular}
\\end{table}

\\section{What I Understood and How I Approached This Assignment}
Before starting this assignment, it was easy to think of anisotropy simply as a directional stiffness number ($E_{\\parallel} \\neq E_{\\perp}$). Deriving the chaining criteria and testing the simulator made a deeper principle clear: \\textbf{nanoscale anisotropy is an information-encoding problem}. Thermal energy ($k_B T$) constantly scrambles particle positions, so an engineer only has a brief kinetic window while the gel is still liquid to write directional geometry into the material before light locks it permanently.

Rather than stopping at a descriptive essay, I built this work around three habits: (1) tying every biological claim to a physical number from published lab measurements \\cite{laurent2008,nichol2010,billiet2014}; (2) stress-testing failure modes in the simulator, such as watching high viscosity ($\\eta > 50\\text{ mPa}\\cdot\\text{s}$) choke off chaining or tilted fields misdirect cells; and (3) weighing clinical limits, like keeping $\\phi \\le 2\\%$ so dark magnetite does not block 405~nm curing light \\cite{yue2015} or overload macrophages during ferritin iron clearance and $T_2^*$ MRI tracking \\cite{laurent2008}.

\\section{Future Roadmap: Making This Tool More Usable in Industry and Research Labs}
For this simulator to move beyond a coursework demonstration and serve researchers, biomaterials engineers, and clinicians working in tissue repair, five high-impact extensions can be added next:
\\begin{enumerate}
    \\item \\textbf{Direct Micrograph Upload and 2D FFT Calibration:} Let lab researchers drop cryo-SEM or confocal F-actin images directly into the browser, automatically measure their real experimental order parameter $S$, and fit the cluster-nucleation factor $N_{\\text{eff}}^2$ to their own polymer batch.
    \\item \\textbf{3D Non-Uniform Magnetostatic Solver ($\\nabla B$ and Halbach Array Designer):} Replace the uniform-field assumption with a 3D Biot--Savart solver so teams can model real permanent magnets, Helmholtz coils, or planar Halbach arrays and spot gradient-driven particle drift in deep wounds ($>1\\text{ cm}$) before ordering hardware \\cite{pardo2021}.
    \\item \\textbf{Optical Cure-Depth Coupling (405~nm Beer--Lambert Attenuation):} Couple SPION loading $\\phi$ to 405~nm light absorption so users see the maximum safe curing thickness before dark magnetite blocks photopolymerization \\cite{yue2015}.
    \\item \\textbf{Multi-Week MMP Degradation and MRI $T_2^*$ Tracking:} Extend the 72-hour migration window to a 4--8~week degradation timeline linking GelMA enzymatic softening, macrophage iron uptake, and predicted $T_2^*$ MRI contrast decay \\cite{laurent2008,nichol2010}.
    \\item \\textbf{Printable Wet-Lab Batch Recipe Card:} Export a step-by-step benchtop mixing sheet (exact mg of SPIONs, GelMA mass, LAP volume, coil current, and light exposure time) for any chosen target modulus $E_{\\parallel}$ and order $S$.
\\end{enumerate}

\\paragraph{Adapting This Visualization for Immediate Lab Use.} Beyond this assignment, the same three-layer simulation framework can be customized around your group's immediate experimental next step---whether that means calibrating the solver directly against your measured nanoparticle sizes, GelMA rheology, or confocal images, or modeling a specific scaffold geometry before benchtop synthesis. If an interactive browser tool like this would be useful as a practical asset for your lab or upcoming student cohorts, I would be glad to tailor and calibrate it to your target experimental system.

\\begin{thebibliography}{9}
\\bibitem{rose2017}
J.~C.~Rose et al., \\lq\\lq Nerve Growth Evaluated in Multiphasic Anisotropic Hydrogels Formed by Magnetically Aligned Rod-Shaped Microgels,'' \\textit{Nano Letters}, vol.~17, no.~6, pp.~3782--3791, 2017.

\\bibitem{antman2016}
M.~Antman-Passig and O.~Shefi, \\lq\\lq Remote Magnetic Orientation of 3D Collagen Hydrogels for Directed Neuronal Regeneration,'' \\textit{Nano Letters}, vol.~16, no.~4, pp.~2567--2573, 2016.

\\bibitem{pardo2021}
A.~Pardo et al., \\lq\\lq Magnetic Nanocomposite Hydrogels for Tissue Engineering: Design Concepts and Remote Actuation Strategies to Control Cell Fate,'' \\textit{ACS Nano}, vol.~15, no.~1, pp.~175--209, 2021.

\\bibitem{laurent2008}
S.~Laurent et al., \\lq\\lq Magnetic Iron Oxide Nanoparticles: Synthesis, Stabilization, Vectorization, Physicochemical Characterizations, and Biological Applications,'' \\textit{Chemical Reviews}, vol.~108, no.~6, pp.~2064--2110, 2008.

\\bibitem{gupta2005}
A.~K.~Gupta and M.~Gupta, \\lq\\lq Synthesis and surface engineering of iron oxide nanoparticles for biomedical applications,'' \\textit{Biomaterials}, vol.~26, no.~18, pp.~3995--4021, 2005.

\\bibitem{nichol2010}
J.~W.~Nichol et al., \\lq\\lq Cell-laden microengineered gelatin methacrylate hydrogels,'' \\textit{Biomaterials}, vol.~31, no.~21, pp.~5536--5544, 2010.

\\bibitem{yue2015}
K.~Yue et al., \\lq\\lq Synthesis, properties, and biomedical applications of gelatin methacryloyl (GelMA) hydrogels,'' \\textit{Biomaterials}, vol.~73, pp.~254--271, 2015.

\\bibitem{billiet2014}
T.~Billiet et al., \\lq\\lq The 3D printing of gelatin methacrylamide cell-laden tissue-engineered constructs with high cell viability,'' \\textit{Biomaterials}, vol.~35, no.~1, pp.~49--62, 2014.

\\bibitem{ingber2006}
D.~E.~Ingber, \\lq\\lq Cellular mechanotransduction: putting all the pieces together again,'' \\textit{The FASEB Journal}, vol.~20, no.~7, pp.~811--827, 2006.
\\end{thebibliography}

\\end{document}`;
  }, [
    studentName,
    instructorName,
    courseTitle,
    params,
    physics,
    simState,
    sweepResults,
    tissueName,
    cellType,
    gelmaPct,
    liveTryItUrl,
  ]);

  const markdownContent = useMemo(() => {
    const sweepRows = sweepResults
      .map(
        (r) =>
          `| ${r.paramLabel} | ${r.couplingLambda.toFixed(2)} | ${r.orderParameterS.toFixed(3)} | ${r.modulusParallelKpa.toFixed(2)} | ${r.modulusPerpKpa.toFixed(2)} | ${r.anisotropyRatio.toFixed(2)}× | ${r.bridgedPct72h.toFixed(1)}% |`
      )
      .join('\n');

    const calRows = CALIBRATED_DATASET.map(
      (c) => `| ${c.parameter} | ${c.modelValue} | ${c.literatureRange} | ${c.source} |`
    ).join('\n');

    if (docMode === 'readme') {
      return `# AnisoGel: Magnetically Aligned SPION–GelMA Hydrogel for ${tissueName}

**Date:** ${formattedDate}  
**Author:** ${studentName} · **Instructor:** ${instructorName} · **Course:** ${courseTitle}  
**Repository:** ${repoUrl}

> **Try It Yourself (Live Simulation):** [Launch Interactive AnisoGel Simulator](${liveTryItUrl})

## What This Tool Does (Plain Language)
Think of this simulator as two microscope dishes side by side, each containing a 400 µm wound gap across an injured nerve or cardiac muscle [1, 2]:
- **Left Dish (0 mT Control):** 15 nm iron oxide nanoparticles sit scattered at random. Cells crawl randomly and most stall before crossing the gap.
- **Right Dish (${params.magneticFieldMt} mT Aligned):** A weak magnetic field pulls the nanoparticles into parallel chains before 405 nm light locks the gel solid [7]. Cells sense those stiffer tracks and migrate straight across the defect [1, 9].

## Software Architecture
1. **Analytical Physics Solver (\`computeHydrogelPhysics\`):** Evaluates Langevin dipole moments [4], interparticle spacing $d$, viscous-damped coupling $\\lambda_{\\text{eff}}$ [8], 2D order parameter $S$ [2], and Voigt–Reuss moduli ($E_\\parallel, E_\\perp$) [6, 7].
2. **Seeded Stochastic Cell Engine (\`stepSimulation\`):** Uses a reproducible Mulberry32 PRNG (seed \`1042\`) to advance 60 cells over 72 h ($\\Delta t = 0.6\\text{ h}$) via a biased persistent random walk [1].
3. **Parameter Sweep & Visualization Layer:** Executes 7-point sweeps and renders high-DPI canvas frames, SVG bridging kinetics, and polar orientation rose plots.

## Calibrated Dataset & Reliability
| Parameter | Model Value | Published Range | Reference |
| :--- | :--- | :--- | :--- |
${calRows}

## Parameter Sweep Output (${params.tissueMode.toUpperCase()})
| Parameter | $\\lambda_{\\text{eff}}$ | Order $S$ | $E_\\parallel$ (kPa) | $E_\\perp$ (kPa) | $E_\\parallel / E_\\perp$ | 72 h Bridged |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
${sweepRows}

## Exported Scientific Figures
Using **Download Figures (PNG)** in the Report tab generates four 2× high-resolution figures ready for Overleaf and repository documentation:
- \`anisogel_mechanism_schematic.png\` — 4-stage magnetic assembly, 405 nm cure, and integrin mechanotransduction schematic.
- \`anisogel_comparison.png\` — Side-by-side 72 h control vs. aligned migration snapshot.
- \`anisogel_kinetics_rose.png\` — 0–72 h bridging kinetics curve and 12-bin orientation rose plot.
- \`anisogel_sweep_curves.png\` — Order parameter $S$, dipolar coupling $\\lambda_{\\text{eff}}$, and $E_\\parallel/E_\\perp$ sensitivity curves.

## Future Roadmap for Researchers & Industry
1. **2D FFT Micrograph Calibration:** Upload cryo-SEM or confocal images to fit $S$ and $N_{\\text{eff}}^2$ directly to real lab batches.
2. **3D Non-Uniform Magnetostatics ($\\nabla B$):** Design Helmholtz or Halbach arrays for thick ($>1\\text{ cm}$) clinical implants without gradient drift [3].
3. **405 nm Cure-Depth Estimator:** Couple Beer–Lambert optical attenuation with magnetite loading $\\phi$ [7].
4. **Multi-Week MMP Degradation & $T_2^*$ MRI Module:** Extend the 72 h window to 4–8 week proteolysis and ferritin clearance [4, 6].
5. **Wet-Lab Batch SOP Generator:** Export exact mg/mL mixing recipes and coil settings for a target modulus.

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
`;
    }

    return `# Magnetically Aligned Anisotropic SPION–GelMA Hydrogels for ${tissueName}

**Date:** ${formattedDate}

---

## 1. What This Simulation Tool Does (Plain Language)
Think of this simulator as two side-by-side microscope dishes spanning a 400 µm gap across injured tissue [1, 2]:
- **Left dish (0 mT control):** 15 nm magnetite nanoparticles stay scattered at random. Cells start on the left edge, wander without a track, and mostly stall before reaching the far side.
- **Right dish (${params.magneticFieldMt} mT aligned):** Before the gel sets, a weak magnetic field pulls the nanoparticles into parallel lines across the wound. Once 405 nm light locks the gel solid [7], cells sense those firmer tracks, stretch out along them, and cross the gap much faster [1, 9].

Four sliders control magnet strength ($B$), nanoparticle dose ($\\phi$), liquid viscosity ($\\eta$), and magnet angle ($\\theta_B$). Adjusting any knob updates the tracks, replays 72 hours of cell migration, draws an orientation rose plot, and builds a sweep table for export.

## 2. Simulator Architecture
1. **Layer 1 — Analytical Physics Solver:** Computes Langevin dipole moment $m(B)$ for 15 nm cores [4], spacing $d$ from $\\phi$, viscosity-corrected coupling $\\lambda_{\\text{eff}}$ [8], order parameter $S$ [2], and Voigt–Reuss stiffness bounds ($E_\\parallel, E_\\perp$) [6, 7].
2. **Layer 2 — Seeded Stochastic Scaffold & Cell Engine:** Uses a deterministic Mulberry32 generator (seed 1042) for reproducible runs, placing 140–425 fibril segments in a $400\\times 260\\ \\mu\\text{m}$ channel and stepping 60 cell agents at $\\Delta t = 0.6\\text{ h}$ for 72 h using a biased persistent random walk [1].
3. **Layer 3 — Sweep Runner & Visualization:** Runs 7-point parameter sweeps in milliseconds and exports CSV tables and PNG figures.

## 3. Simulation Reliability & Literature Calibration
Every constant in the solver comes from peer-reviewed experiments:

| Parameter | Model Value | Published Range | Reference |
| :--- | :--- | :--- | :--- |
${calRows}

**Calibration Note & Simplifications:** Isolated 15 nm cores ($M_s = 3.6\\times 10^5\\text{ A/m}$ with spin canting [4]) have single-pair $\\lambda < 1$, so real hydrogels chain via transient 3–4 particle nucleation seeds ($N_{\\text{eff}}^2 \\approx 55$), matching the 40–100 mT experimental chaining window [1, 2]. Key simplifications: 2D cross-section rather than 3D FEM, uniform field assumption ($\\nabla B = 0$, whereas deep wounds under a single magnet suffer magnetophoretic drift [3]), and static matrix stiffness over 72 h prior to multi-week MMP remodeling [6].

## 4. Clinical Problem & Material Design
- **Why Isotropy Fails:** Nerves rely on longitudinal Schwann cell tracks (Bands of Büngner) [1], and cardiac muscle relies on aligned cardiomyocytes joined by polarized intercalated discs [3]. Isotropic gels allow cell attachment via RGD peptides [6] without directional tracks, resulting in random migration and scar collagen [2].
- **15 nm Magnetite + PEG-Silane Shell + ${gelmaPct} GelMA:** Sub-20 nm cores stay superparamagnetic ($M_r = 0$) so they do not clump in a syringe [4]; a 3–4 nm PEG-silane coat limits protein corona binding and Fenton ·OH radicals [5]; 405 nm LAP crosslinking cures the gel in ~30 s [7] after 90–120 s of magnetic alignment at viscosity $\\eta = ${params.viscosityMpas}\\text{ mPa}\\cdot\\text{s}$ [8]. Cells read this directional stiffness via $\\alpha_5\\beta_1$/$\\alpha_v\\beta_3$ integrins, FAK phosphorylation, and RhoA/ROCK actomyosin tension [9].

## 5. Quantitative Simulation Output
- **Zero-Field Control ($B = 0\\text{ mT}$):** **${simState.controlBridgedPct.toFixed(1)}%** 72 h bridging ($S_{\\text{cell}} = ${simState.controlCellOrderS.toFixed(3)}$).
- **Aligned Design ($B = ${params.magneticFieldMt}\\text{ mT}$):** **${simState.bridgedPct.toFixed(1)}%** 72 h bridging ($S = ${physics.orderParameterS.toFixed(3)}$, $E_\\parallel/E_\\perp = ${physics.anisotropyRatio.toFixed(2)}\\times$).
- **Attached Figures (Download Figures (PNG)):** \`anisogel_mechanism_schematic.png\` (Figure 1), \`anisogel_comparison.png\` (Figure 2), \`anisogel_kinetics_rose.png\` (Figure 3), and \`anisogel_sweep_curves.png\` (Figure 4).

| Parameter | $\\lambda_{\\text{eff}}$ | Order $S$ | $E_\\parallel$ (kPa) | $E_\\perp$ (kPa) | $E_\\parallel / E_\\perp$ | 72 h Bridged |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
${sweepRows}

## 6. What I Understood & How I Approached This Assignment
Nanoscale anisotropy turned out to be an information-encoding problem: thermal motion ($k_B T$) constantly erases order, leaving only a short viscous window to align nanoparticles before light locks the polymer permanently. Rather than writing a descriptive review, I connected published particle and matrix physics [4, 6, 8] directly to cell migration [1, 9] in code so I could break the design on purpose—seeing high viscosity choke chaining, excess SPIONs scatter 405 nm curing light [7] or overload ferritin clearance [4], and non-uniform magnets pull particles laterally via $\\nabla B$ [3].

## 7. Future Roadmap to Make This Tool More Usable
1. **Direct Micrograph Upload & 2D FFT Calibration:** Let lab researchers drop cryo-SEM or confocal images into the browser to measure real $S$ and calibrate $N_{\\text{eff}}^2$ to their batch.
2. **3D Non-Uniform Magnetostatics ($\\nabla B$ & Halbach Array Designer):** Add Biot–Savart field mapping so teams can spot gradient drift in $>1\\text{ cm}$ implants [3].
3. **405 nm Optical Cure-Depth Coupling:** Model Beer–Lambert light attenuation versus magnetite loading $\\phi$ [7].
4. **Multi-Week MMP Degradation & $T_2^*$ MRI Tracking:** Extend 72 h migration to 4–8 week proteolysis and ferritin clearance [4, 6].
5. **Printable Wet-Lab Batch Recipe Card:** Export exact mg/mL mixing recipes and coil currents for a target modulus.

**Adapting This Visualization for Immediate Lab Use:** Beyond this assignment, the same three-layer simulation framework can be customized around your group's immediate experimental next step—whether that means calibrating the solver directly against your measured nanoparticle sizes, GelMA rheology, or confocal images, or modeling a specific scaffold geometry before benchtop synthesis. If an interactive browser tool like this would be useful as a practical asset for your lab or upcoming student cohorts, I would be glad to tailor and calibrate it to your target experimental system.

## 8. References
1. Rose, J. C. et al. *Nano Letters* 17, 3782–3791 (2017).
2. Antman-Passig, M. & Shefi, O. *Nano Letters* 16, 2567–2573 (2016).
3. Pardo, A. et al. *ACS Nano* 15, 175–209 (2021).
4. Laurent, S. et al. *Chemical Reviews* 108, 2064–2110 (2008).
5. Gupta, A. K. & Gupta, M. *Biomaterials* 26, 3995–4021 (2005).
6. Nichol, J. W. et al. *Biomaterials* 31, 5536–5544 (2010).
7. Yue, K. et al. *Biomaterials* 73, 254–271 (2015).
8. Billiet, T. et al. *Biomaterials* 35, 49–62 (2014).
9. Ingber, D. E. *FASEB Journal* 20, 811–827 (2006).
`;
  }, [
    docMode,
    formattedDate,
    studentName,
    instructorName,
    courseTitle,
    repoUrl,
    params,
    physics,
    simState,
    sweepResults,
    tissueName,
    gelmaPct,
    liveTryItUrl,
  ]);

  const activeTextExport = docMode === 'latex' ? latexContent : markdownContent;

  const copyActiveText = async () => {
    try {
      await navigator.clipboard.writeText(activeTextExport);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API fallback ignored if restricted
    }
  };

  const downloadFile = () => {
    const filename =
      docMode === 'latex'
        ? 'main.tex'
        : docMode === 'readme'
        ? 'README.md'
        : 'AnisoGel_Assignment_Report.md';
    const mime =
      docMode === 'latex' ? 'application/x-tex;charset=utf-8;' : 'text/markdown;charset=utf-8;';
    const blob = new Blob([activeTextExport], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const exportAllFiguresPng = async () => {
    setExportingFigs(true);
    try {
      if (docMode !== 'academic') {
        setDocMode('academic');
        await pause(260);
      }

      if (schematicSvgRef.current) {
        await downloadSvgAsPng(schematicSvgRef.current, 'anisogel_mechanism_schematic.png', 2);
        await pause(120);
      }
      if (reportCanvasRef.current) {
        downloadCanvasAsPng(reportCanvasRef.current, 'anisogel_comparison.png');
        await pause(120);
      }
      if (kineticsSvgRef.current && polarSvgRef.current) {
        await downloadSideBySideSvgsAsPng(
          [kineticsSvgRef.current, polarSvgRef.current],
          'anisogel_kinetics_rose.png',
          2
        );
        await pause(120);
      }
      if (sweepLeftSvgRef.current && sweepRightSvgRef.current) {
        await downloadSideBySideSvgsAsPng(
          [sweepLeftSvgRef.current, sweepRightSvgRef.current],
          'anisogel_sweep_curves.png',
          2
        );
      }
    } finally {
      setExportingFigs(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-1 rounded-md bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setDocMode('academic')}
            className={`whitespace-nowrap shrink-0 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              docMode === 'academic'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            PDF Assignment Report
          </button>
          <button
            type="button"
            onClick={() => setDocMode('latex')}
            className={`whitespace-nowrap shrink-0 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              docMode === 'latex'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Overleaf LaTeX (.tex)
          </button>
          <button
            type="button"
            onClick={() => setDocMode('readme')}
            className={`whitespace-nowrap shrink-0 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              docMode === 'readme'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            GitHub README.md
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={copyActiveText}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied
              ? 'Copied'
              : docMode === 'latex'
              ? 'Copy LaTeX'
              : 'Copy Markdown'}
          </button>

          <button
            type="button"
            onClick={downloadFile}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            {docMode === 'latex' ? 'Download main.tex' : 'Download .md'}
          </button>

          <button
            type="button"
            onClick={exportAllFiguresPng}
            disabled={exportingFigs}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            {exportingFigs ? 'Exporting 4 PNGs...' : 'Download Figures (PNG)'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (docMode !== 'academic') setDocMode('academic');
              setTimeout(() => window.print(), 80);
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Author Metadata Editor for LaTeX / README (hidden on print) */}
      <div className="no-print grid grid-cols-1 gap-4 border border-slate-200 bg-white p-4 md:grid-cols-5">
        <label className="block text-xs">
          <span className="font-medium text-slate-600">Student Name (LaTeX / README)</span>
          <input
            type="text"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </label>
        <label className="block text-xs">
          <span className="font-medium text-slate-600">Instructor (LaTeX / README)</span>
          <input
            type="text"
            value={instructorName}
            onChange={(e) => setInstructorName(e.target.value)}
            className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </label>
        <label className="block text-xs">
          <span className="font-medium text-slate-600">Course (LaTeX / README)</span>
          <input
            type="text"
            value={courseTitle}
            onChange={(e) => setCourseTitle(e.target.value)}
            className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </label>
        <label className="block text-xs">
          <span className="font-medium text-slate-600">GitHub Repository URL</span>
          <input
            type="text"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </label>
        <div className="block text-xs">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-600">Live Simulation Base URL</span>
            <button
              type="button"
              onClick={() =>
                setLiveSimBaseUrl(
                  `${window.location.origin}${window.location.pathname}`.replace(/\/+$/, '')
                )
              }
              className="font-medium text-blue-700 hover:underline"
            >
              Use Current
            </button>
          </div>
          <input
            type="text"
            value={liveSimBaseUrl}
            onChange={(e) => setLiveSimBaseUrl(e.target.value)}
            className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Rendered Document Preview */}
      {docMode === 'academic' ? (
        <article className="print-full mx-auto max-w-4xl border border-slate-200 bg-white p-8 md:p-12">
          {/* Document Header: Strictly Title + Date only */}
          <header className="border-b border-slate-200 pb-5">
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                Magnetically Aligned Anisotropic SPION–GelMA Hydrogels for {tissueName}
              </h1>
              <span className="shrink-0 pt-1 font-mono text-xs text-slate-500">
                {formattedDate}
              </span>
            </div>
          </header>

          <div className="mt-8 space-y-7 text-sm leading-relaxed text-slate-700">
            <section>
              <h2 className="text-base font-bold text-slate-900">Summary</h2>
              <p className="mt-2">
                Nerves and heart muscle do not heal well inside ordinary hydrogels because those
                gels look the same in every direction [1, 2]. Even when cells attach and survive,
                they have no directional track to follow, so they wander and lay down disorganized
                scar tissue [2, 3]. For this assignment, I designed an injectable hydrogel made from{' '}
                {gelmaPct} gelatin methacryloyl (GelMA) loaded with 15 nm PEG-silane-coated
                magnetite nanoparticles (Fe₃O₄,{' '}
                <span className="font-mono tabular-nums">
                  φ = {params.spionVolumePct.toFixed(1)}% v/v
                </span>
                ) [4, 5]. Placing the liquid gel inside a weak{' '}
                <span className="font-mono tabular-nums">{params.magneticFieldMt} mT</span>{' '}
                magnetic field for about two minutes pulls the nanoparticles into parallel chains (
                <span className="font-mono tabular-nums">
                  λ_eff = {physics.effectiveLambda.toFixed(2)}
                </span>
                ) before 405 nm light locks the gel solid [7]. That creates an orientational order
                of{' '}
                <span className="font-mono tabular-nums">
                  S = {physics.orderParameterS.toFixed(3)}
                </span>{' '}
                [2] and makes the gel{' '}
                <span className="font-mono tabular-nums">
                  {physics.anisotropyRatio.toFixed(2)}×
                </span>{' '}
                stiffer along the chains (
                <span className="font-mono tabular-nums">
                  E∥ = {physics.modulusParallelKpa.toFixed(2)} kPa
                </span>{' '}
                vs.{' '}
                <span className="font-mono tabular-nums">
                  E⊥ = {physics.modulusPerpKpa.toFixed(2)} kPa
                </span>
                ) [6, 7]. Over 72 simulated hours across a 400 µm wound gap, {cellType} bridged{' '}
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {simState.bridgedPct.toFixed(1)}%
                </span>{' '}
                of the aligned scaffold compared with{' '}
                <span className="font-mono tabular-nums">
                  {simState.controlBridgedPct.toFixed(1)}%
                </span>{' '}
                in the zero-magnet control [1].
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                1. What This Simulation Tool Does (Plain Language)
              </h2>
              <p className="mt-2">
                Before looking at equations or code, it helps to picture what the simulator actually
                shows on screen. Think of it as two side-by-side microscope dishes containing a
                400 µm gap across an injured nerve or piece of heart muscle [1, 2]:
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  <strong className="text-slate-900">Left dish (No Magnet, 0 mT):</strong> Tiny iron
                  oxide nanoparticles sit scattered at random inside the liquid gel. Cells start
                  along the left edge and try to crawl across the gap, but without tracks to follow,
                  they drift sideways and most stall before reaching the other side.
                </li>
                <li>
                  <strong className="text-slate-900">
                    Right dish (Magnet On, {params.magneticFieldMt} mT):
                  </strong>{' '}
                  Before the gel hardens, a uniform magnetic field pulls those nanoparticles into
                  neat parallel columns pointing across the wound [1, 2]. Once 405 nm light locks
                  the gel solid [7], those columns act like microscopic train tracks—cells feel the
                  firmer direction, stretch out along the tracks, and cross the 400 µm gap much
                  faster [1, 9].
                </li>
              </ul>
              <p className="mt-2">
                Four sliders let you adjust magnet strength (B), nanoparticle dose (φ), pre-gel
                viscosity (η), and magnet angle (θ_B). Moving any slider updates the tracks, replays
                72 hours of cell movement, plots an orientation rose chart, and runs an automated
                sweep table.
              </p>
              <div className="mt-3 border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                <span className="font-semibold text-slate-900">Try the live simulator yourself: </span>
                <a
                  href={liveTryItUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all font-mono text-blue-700 underline hover:text-blue-900"
                >
                  {liveTryItUrl}
                </a>
              </div>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                2. System Architecture of the Simulator
              </h2>
              <p className="mt-2">
                To keep the physics, cell behavior, and graphics cleanly separated, the tool is
                built in three deterministic layers:
              </p>
              <div className="mt-3 space-y-2.5">
                <div className="border border-slate-200 bg-slate-50 p-3.5">
                  <div className="text-xs font-semibold text-slate-900">
                    Layer 1 · Analytical Physics Solver
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Takes B, φ, η, and tissue mode without random noise. Evaluates the Langevin
                    magnetization factor L(ξ) for 15 nm magnetite cores [4], calculates mean
                    particle spacing d from φ, applies a viscous drag correction for η during the
                    90–120 s alignment window [8] to obtain λ_eff, maps λ_eff to 2D order S [2],
                    and interpolates between Voigt and Reuss composite bounds for E∥, E⊥, and
                    diffusivity ratio D∥/D⊥ [6, 7].
                  </p>
                </div>
                <div className="border border-slate-200 bg-slate-50 p-3.5">
                  <div className="text-xs font-semibold text-slate-900">
                    Layer 2 · Seeded Stochastic Scaffold &amp; Cell Engine
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Uses a deterministic Mulberry32 generator (seed 1042) so any figure can be
                    reproduced identically. Generates 140–425 SPION fibril segments across a 400 ×
                    260 µm channel—dispersed at S ≈ 0 and clustered into parallel lanes as S → 1.
                    Sixty cells start along the proximal wall (x ≈ 14 µm) and march in Δt = 0.6 h
                    steps for 72 hours via a biased persistent random walk whose turning noise
                    shrinks and axial pull strengthens with S and E∥/E⊥ [1, 9]. A zero-field
                    control group runs in parallel.
                  </p>
                </div>
                <div className="border border-slate-200 bg-slate-50 p-3.5">
                  <div className="text-xs font-semibold text-slate-900">
                    Layer 3 · Sweep Runner &amp; Visualization Interface
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Executes 7-point 72-hour parameter sweeps across B, φ, or η in milliseconds for
                    CSV export, while rendering a high-DPI HTML5 canvas paired with SVG kinetics and
                    12-bin polar rose plots.
                  </p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                3. How Reliable Is This Simulation? Literature Calibration &amp; Limits
              </h2>
              <p className="mt-2">
                Every material and cellular parameter in the solver is anchored to published
                experimental datasets:
              </p>

              <div className="mt-3 overflow-x-auto border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-3 py-2 font-semibold">Parameter</th>
                      <th className="px-3 py-2 font-semibold">Model Value</th>
                      <th className="px-3 py-2 font-semibold">Published Range</th>
                      <th className="px-3 py-2 font-semibold">Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {CALIBRATED_DATASET.map((row) => (
                      <tr key={row.parameter}>
                        <td className="px-3 py-2 font-medium text-slate-900">{row.parameter}</td>
                        <td className="px-3 py-2 font-mono tabular-nums">{row.modelValue}</td>
                        <td className="px-3 py-2">{row.literatureRange}</td>
                        <td className="px-3 py-2 text-slate-600">{row.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="mt-3">
                <strong className="text-slate-900">Calibration check on dipolar chaining:</strong>{' '}
                For an isolated 15 nm magnetite particle (M_s = 3.6×10⁵ A/m after accounting for its
                ~0.8 nm surface spin-canting shell [4]), the raw pair coupling at B = 85 mT and d =
                68.6 nm is λ_pair ≈ 0.03 &lt; 1. Yet lab studies clearly observe chaining between
                40 and 100 mT [1, 2]. Under a magnetic field, particles briefly nucleate 3–4
                particle seed doublets/triplets whose effective squared dipole moment amplifies
                coupling by N² ≈ 55, pushing λ_eff above 1 in agreement with experimental alignment
                thresholds [1, 2].
              </p>
              <p className="mt-2">
                <strong className="text-slate-900">Honest boundaries:</strong> The solver tracks a
                2D cross-section rather than 3D finite-element solid mechanics, assumes a uniform
                magnetic field (∇B = 0, whereas deep wounds under a single magnet experience
                magnetophoretic drift [3]), and holds matrix stiffness fixed over 72 hours prior to
                multi-week MMP enzymatic remodeling [6].
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                4. Biomedical Problem &amp; Nanomaterial Design
              </h2>
              <p className="mt-2">
                Native nerves rely on longitudinal Schwann cell tracks (Bands of Büngner) [1], and
                heart muscle relies on aligned cardiomyocytes joined by polarized intercalated discs
                [3]. Standard isotropic gels offer RGD adhesion sites [6] without directional tracks,
                letting {cellType} wander and deposit scar collagen [2]. To fix that while keeping
                syringe injectability: (1) 15 nm Fe₃O₄ cores remain superparamagnetic at 310 K (M_r
                = 0 when B = 0 mT) so they do not clump in the needle [4]; (2) a 3–4 nm
                PEG-silane/citrate shell reduces opsonin protein-corona binding and shields surface
                Fe²⁺ from Fenton ·OH toxicity [5]; and (3) {gelmaPct} GelMA with 0.5% LAP cures in
                ~30 s under 405 nm light [7] after 90–120 s of magnetic alignment at viscosity η ={' '}
                {params.viscosityMpas} mPa·s [8]. Cells read this directional stiffness contrast
                when α₅β₁/αᵥβ₃ integrins bind RGD sites beside stiffened chains, triggering FAK
                phosphorylation and RhoA/ROCK actomyosin tension along θ_B [1, 9] (Figure 1).
              </p>

              <figure className="mt-4 break-inside-avoid border border-slate-200 bg-white p-3">
                <MechanismSchematic params={params} svgRefOut={schematicSvgRef} />
                <figcaption className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                  <strong className="text-slate-900">Figure 1.</strong> Four-stage synthesis and
                  contact-guidance mechanism: (a) 15 nm Fe₃O₄ cores with 3–4 nm PEG-silane coating
                  dispersed in {gelmaPct} GelMA at 0 mT [4, 5]; (b) dipolar chaining under B ={' '}
                  {params.magneticFieldMt} mT for 90–120 s [1, 2]; (c) 405 nm LAP photocrosslinking
                  locking aligned nano-columns [7]; and (d) integrin–FAK–RhoA/ROCK contact guidance
                  driving {cellType} across the 400 µm lesion [1, 9].
                </figcaption>
              </figure>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                5. Quantitative Simulation Output &amp; Sweep
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] font-medium text-slate-500">Order Parameter S</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {physics.orderParameterS.toFixed(3)}
                  </div>
                </div>
                <div className="border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] font-medium text-slate-500">Coupling λ_eff</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {physics.effectiveLambda.toFixed(2)}
                  </div>
                </div>
                <div className="border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] font-medium text-slate-500">E∥ / E⊥ Contrast</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {physics.anisotropyRatio.toFixed(2)}×
                  </div>
                </div>
                <div className="border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] font-medium text-slate-500">72h Gap Bridged</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-cyan-800">
                    {simState.bridgedPct.toFixed(1)}% vs {simState.controlBridgedPct.toFixed(1)}%
                  </div>
                </div>
              </div>

              <figure className="mt-4 break-inside-avoid border border-slate-200 bg-white p-3">
                <HydrogelCanvas
                  simState={simState}
                  params={params}
                  physics={physics}
                  compareMode={true}
                  showFieldVectors={true}
                  showTrails={true}
                  canvasRefOut={reportCanvasRef}
                />
                <figcaption className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                  <strong className="text-slate-900">Figure 2.</strong> Side-by-side 72 h
                  cellular migration snapshot (deterministic seed 1042): isotropic control at B =
                  0 mT ({simState.controlBridgedPct.toFixed(1)}% bridged, S = 0.000) versus aligned
                  SPION–GelMA scaffold at B = {params.magneticFieldMt} mT, φ ={' '}
                  {params.spionVolumePct.toFixed(1)}% ({simState.bridgedPct.toFixed(1)}% bridged,
                  S = {physics.orderParameterS.toFixed(3)}) [1, 2].
                </figcaption>
              </figure>

              <figure className="mt-4 break-inside-avoid border border-slate-200 bg-white p-3">
                <ScientificPlots
                  cells={simState.cells}
                  controlCells={simState.controlCells}
                  kinetics={simState.kinetics}
                  fieldAngleDeg={params.fieldAngleDeg}
                  kineticsSvgRef={kineticsSvgRef}
                  polarSvgRef={polarSvgRef}
                />
                <figcaption className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                  <strong className="text-slate-900">Figure 3.</strong> 0–72 h lesion gap-bridging
                  kinetics across the 400 µm interface (left) and 12-bin polar cellular orientation
                  rose plot relative to the applied magnetic axis θ_B = {params.fieldAngleDeg}°
                  (right) [1, 2].
                </figcaption>
              </figure>

              <figure className="mt-4 break-inside-avoid border border-slate-200 bg-white p-3">
                <SweepCharts
                  sweepResults={sweepResults}
                  svgLeftRef={sweepLeftSvgRef}
                  svgRightRef={sweepRightSvgRef}
                />
                <figcaption className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                  <strong className="text-slate-900">Figure 4.</strong> Parametric sensitivity sweep
                  linking dipolar coupling λ_eff and orientational order S (left) to stiffness
                  anisotropy E∥/E⊥ and 72 h gap bridging % (right).
                </figcaption>
              </figure>

              <div className="mt-4 overflow-x-auto border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-3 py-2 font-semibold">Sweep Point</th>
                      <th className="px-3 py-2 font-semibold">λ_eff</th>
                      <th className="px-3 py-2 font-semibold">Order S</th>
                      <th className="px-3 py-2 font-semibold">E∥ (kPa)</th>
                      <th className="px-3 py-2 font-semibold">E⊥ (kPa)</th>
                      <th className="px-3 py-2 font-semibold">E∥ / E⊥</th>
                      <th className="px-3 py-2 font-semibold">72h Bridged</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono tabular-nums text-slate-800">
                    {sweepResults.map((row) => (
                      <tr key={row.paramValue}>
                        <td className="px-3 py-2 font-medium">{row.paramLabel}</td>
                        <td className="px-3 py-2">{row.couplingLambda.toFixed(2)}</td>
                        <td className="px-3 py-2">{row.orderParameterS.toFixed(3)}</td>
                        <td className="px-3 py-2">{row.modulusParallelKpa.toFixed(2)}</td>
                        <td className="px-3 py-2">{row.modulusPerpKpa.toFixed(2)}</td>
                        <td className="px-3 py-2">{row.anisotropyRatio.toFixed(2)}×</td>
                        <td className="px-3 py-2 font-semibold">
                          {row.bridgedPct72h.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                6. What I Understood &amp; How I Approached This Assignment
              </h2>
              <p className="mt-2">
                Before starting this work, it was easy to treat anisotropy simply as a directional
                stiffness number (E∥ ≠ E⊥). Deriving the chaining criteria and testing the simulator
                made a deeper point clear:{' '}
                <strong className="text-slate-900">
                  nanoscale anisotropy is an information-encoding problem
                </strong>
                . Thermal energy (k_BT) constantly scrambles particle positions, so an engineer only
                has a brief kinetic window while the polymer is still a low-viscosity liquid [8] to
                write directional geometry into the scaffold before light locks it permanently [7].
              </p>
              <p className="mt-2">
                Instead of stopping at a descriptive summary, I grounded every biological claim in
                published physical numbers [4, 6, 8], used the simulator to stress-test failure
                modes (seeing viscosity above 50 mPa·s choke chaining or tilted fields misdirect
                cells [1, 9]), and balanced real clinical limits such as keeping φ ≤ 2% so dark
                magnetite does not block 405 nm curing light [7] or overload macrophage ferritin
                clearance and T₂* MRI monitoring [4] while avoiding gradient-driven drift [3].
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">
                7. Future Roadmap: Making This Tool More Usable for Researchers &amp; Industry
              </h2>
              <p className="mt-2">
                To turn this coursework simulator into a practical benchtop companion for
                biomaterials labs and clinical teams, five extensions make the largest difference:
              </p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                <li>
                  <strong className="text-slate-900">
                    Direct Micrograph Upload &amp; 2D FFT Calibration:
                  </strong>{' '}
                  Allow researchers to drop cryo-SEM or confocal F-actin images into the browser,
                  automatically extract the real experimental order parameter S, and fit N_eff² to
                  their own polymer batch.
                </li>
                <li>
                  <strong className="text-slate-900">
                    3D Non-Uniform Magnetostatics (∇B &amp; Halbach Array Designer):
                  </strong>{' '}
                  Upgrade from the uniform 2D assumption to a 3D Biot–Savart solver so teams can test
                  real neodymium magnets, Helmholtz coils, or planar Halbach arrays and catch
                  gradient-driven particle drift in wounds &gt;1 cm deep [3].
                </li>
                <li>
                  <strong className="text-slate-900">
                    405 nm Optical Cure-Depth Coupling:
                  </strong>{' '}
                  Couple Beer–Lambert light attenuation to magnetite loading φ so users see the
                  maximum safe curing thickness before dark nanoparticles block photopolymerization
                  [7].
                </li>
                <li>
                  <strong className="text-slate-900">
                    Multi-Week MMP Degradation &amp; MRI T₂* Module:
                  </strong>{' '}
                  Extend the 72 h migration window to a 4–8 week timeline tracking enzymatic GelMA
                  softening, macrophage iron uptake into ferritin, and predicted T₂* contrast decay
                  [4, 6].
                </li>
                <li>
                  <strong className="text-slate-900">Printable Wet-Lab Batch SOP Card:</strong>{' '}
                  Export exact benchtop mixing weights (mg SPIONs, GelMA mass, LAP volume, coil
                  current, and exposure time) tailored to any target stiffness E∥ and order S.
                </li>
              </ol>

              <div className="mt-4 border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs leading-relaxed text-slate-700">
                  <strong className="text-slate-900">
                    Adapting This Visualization for Immediate Lab Use:
                  </strong>{' '}
                  Beyond this assignment, the same three-layer simulation framework can be customized
                  around your group&apos;s immediate experimental next step—whether that means
                  calibrating the solver directly against your measured nanoparticle sizes, GelMA
                  rheology, or confocal images, or modeling a specific scaffold geometry before
                  benchtop synthesis. If an interactive browser tool like this would be useful as a
                  practical asset for your lab or upcoming student cohorts, I would be glad to
                  tailor and calibrate it to your target experimental system.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">8. References</h2>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs text-slate-600">
                <li>
                  Rose, J. C. et al. Nerve Growth Evaluated in Multiphasic Anisotropic Hydrogels
                  Formed by Magnetically Aligned Rod-Shaped Microgels. <em>Nano Letters</em> 17,
                  3782–3791 (2017).
                </li>
                <li>
                  Antman-Passig, M. &amp; Shefi, O. Remote Magnetic Orientation of 3D Collagen
                  Hydrogels for Directed Neuronal Regeneration. <em>Nano Letters</em> 16,
                  2567–2573 (2016).
                </li>
                <li>
                  Pardo, A. et al. Magnetic Nanocomposite Hydrogels for Tissue Engineering: Design
                  Concepts and Remote Actuation Strategies to Control Cell Fate. <em>ACS Nano</em>{' '}
                  15, 175–209 (2021).
                </li>
                <li>
                  Laurent, S. et al. Magnetic Iron Oxide Nanoparticles: Synthesis, Stabilization,
                  Vectorization, Physicochemical Characterizations, and Biological Applications.{' '}
                  <em>Chemical Reviews</em> 108, 2064–2110 (2008).
                </li>
                <li>
                  Gupta, A. K. &amp; Gupta, M. Synthesis and surface engineering of iron oxide
                  nanoparticles for biomedical applications. <em>Biomaterials</em> 26, 3995–4021
                  (2005).
                </li>
                <li>
                  Nichol, J. W. et al. Cell-laden microengineered gelatin methacrylate hydrogels.{' '}
                  <em>Biomaterials</em> 31, 5536–5544 (2010).
                </li>
                <li>
                  Yue, K. et al. Synthesis, properties, and biomedical applications of gelatin
                  methacryloyl (GelMA) hydrogels. <em>Biomaterials</em> 73, 254–271 (2015).
                </li>
                <li>
                  Billiet, T. et al. The 3D printing of gelatin methacrylamide cell-laden
                  tissue-engineered constructs with high cell viability. <em>Biomaterials</em> 35,
                  49–62 (2014).
                </li>
                <li>
                  Ingber, D. E. Cellular mechanotransduction: putting all the pieces together
                  again. <em>The FASEB Journal</em> 20, 811–827 (2006).
                </li>
              </ol>
            </section>
          </div>
        </article>
      ) : (
        <div className="border border-slate-200 bg-slate-900 p-6">
          <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-100">
            {activeTextExport}
          </pre>
        </div>
      )}
    </div>
  );
};
