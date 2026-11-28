import React, { useEffect, useRef, useState } from 'react';
import {
  CellAgent,
  DOMAIN_HEIGHT_UM,
  DOMAIN_WIDTH_UM,
  FibrilSegment,
  PhysicsMetrics,
  ScaffoldState,
  SimulationParams,
} from '../physics/anisoHydrogelModel';

interface HydrogelCanvasProps {
  simState: ScaffoldState;
  params: SimulationParams;
  physics: PhysicsMetrics;
  compareMode: boolean;
  showFieldVectors: boolean;
  showTrails: boolean;
  canvasRefOut?: React.RefObject<HTMLCanvasElement | null>;
}

interface PanelSpec {
  title: string;
  subtitle: string;
  fibrils: FibrilSegment[];
  cells: CellAgent[];
  orderS: number;
  fieldMt: number;
  angleDeg: number;
  bridgedPct: number;
  isControl: boolean;
}

function drawPanel(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number,
  spec: PanelSpec,
  tissueMode: SimulationParams['tissueMode'],
  showFieldVectors: boolean,
  showTrails: boolean
) {
  const headerH = 34;
  const pad = 12;
  const plotX = x0 + pad;
  const plotY = y0 + headerH + 6;
  const plotW = w - pad * 2;
  const plotH = h - headerH - pad - 14;

  // Panel background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x0, y0, w, h);

  // Panel border
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);

  // Header strip
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x0 + 1, y0 + 1, w - 2, headerH - 1);
  ctx.beginPath();
  ctx.moveTo(x0, y0 + headerH);
  ctx.lineTo(x0 + w, y0 + headerH);
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  // Header title
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.title, x0 + 12, y0 + headerH / 2);

  // Header right telemetry
  ctx.fillStyle = spec.isControl ? '#b45309' : '#0369a1';
  ctx.font = '500 11px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(
    `S = ${spec.orderS.toFixed(2)}  |  Bridged: ${spec.bridgedPct.toFixed(0)}%`,
    x0 + w - 12,
    y0 + headerH / 2
  );

  // Scaffold plot area
  ctx.save();
  ctx.beginPath();
  ctx.rect(plotX, plotY, plotW, plotH);
  ctx.clip();

  // GelMA matrix background
  ctx.fillStyle = spec.isControl ? '#fcfcfd' : '#f8fbff';
  ctx.fillRect(plotX, plotY, plotW, plotH);

  const sx = plotW / DOMAIN_WIDTH_UM;
  const sy = plotH / DOMAIN_HEIGHT_UM;

  // 50 um coordinate grid
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 0.75;
  for (let gx = 50; gx < DOMAIN_WIDTH_UM; gx += 50) {
    const px = plotX + gx * sx;
    ctx.beginPath();
    ctx.moveTo(px, plotY);
    ctx.lineTo(px, plotY + plotH);
    ctx.stroke();
  }
  for (let gy = 50; gy < DOMAIN_HEIGHT_UM; gy += 50) {
    const py = plotY + gy * sy;
    ctx.beginPath();
    ctx.moveTo(plotX, py);
    ctx.lineTo(plotX + plotW, py);
    ctx.stroke();
  }

  // Proximal & Distal tissue boundary zones
  ctx.fillStyle = 'rgba(15, 23, 42, 0.04)';
  ctx.fillRect(plotX, plotY, 16 * sx, plotH);
  ctx.fillStyle = 'rgba(8, 145, 178, 0.08)';
  ctx.fillRect(plotX + (DOMAIN_WIDTH_UM - 18) * sx, plotY, 18 * sx, plotH);

  // Distal target dashed line
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = '#0891b2';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(plotX + (DOMAIN_WIDTH_UM - 18) * sx, plotY);
  ctx.lineTo(plotX + (DOMAIN_WIDTH_UM - 18) * sx, plotY + plotH);
  ctx.stroke();
  ctx.restore();

  // Magnetic field flux lines (if enabled and B > 0)
  if (showFieldVectors && spec.fieldMt > 0) {
    const rad = (spec.angleDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    ctx.save();
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.14)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    for (let row = -1; row <= 5; row++) {
      const cy = plotY + ((row + 0.5) / 5) * plotH;
      const cx = plotX + plotW / 2;
      const halfSpan = plotW * 0.7;
      ctx.beginPath();
      ctx.moveTo(cx - cos * halfSpan, cy - sin * halfSpan);
      ctx.lineTo(cx + cos * halfSpan, cy + sin * halfSpan);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw SPION nano-columns / dispersed nanoparticles
  for (const fib of spec.fibrils) {
    const fx = plotX + fib.x * sx;
    const fy = plotY + fib.y * sy;
    const halfL = (fib.lengthUm * sx) / 2;
    const dx = Math.cos(fib.angleRad) * halfL;
    const dy = Math.sin(fib.angleRad) * halfL;

    if (spec.orderS < 0.12) {
      // Unchained dispersed SPION aggregates
      ctx.fillStyle = 'rgba(71, 85, 105, 0.48)';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Chained magnetic SPION nano-columns
      ctx.strokeStyle = spec.isControl ? 'rgba(71, 85, 105, 0.45)' : 'rgba(30, 58, 138, 0.42)';
      ctx.lineWidth = 1.6 + spec.orderS * 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx - dx, fy - dy);
      ctx.lineTo(fx + dx, fy + dy);
      ctx.stroke();

      // Core magnetite beads along chain
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.beginPath();
      ctx.arc(fx - dx * 0.5, fy - dy * 0.5, 1.25, 0, Math.PI * 2);
      ctx.arc(fx + dx * 0.5, fy + dy * 0.5, 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draw cell / neurite migration trails
  if (showTrails) {
    for (const cell of spec.cells) {
      if (cell.trail.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(plotX + cell.trail[0].x * sx, plotY + cell.trail[0].y * sy);
      for (let i = 1; i < cell.trail.length; i++) {
        ctx.lineTo(plotX + cell.trail[i].x * sx, plotY + cell.trail[i].y * sy);
      }
      ctx.strokeStyle = cell.bridged
        ? 'rgba(8, 145, 178, 0.55)'
        : spec.isControl
        ? 'rgba(217, 119, 6, 0.35)'
        : 'rgba(37, 99, 235, 0.38)';
      ctx.lineWidth = cell.bridged ? 1.5 : 1.1;
      ctx.stroke();
    }
  }

  // Draw cells / axonal growth cones
  for (const cell of spec.cells) {
    const cx = plotX + cell.x * sx;
    const cy = plotY + cell.y * sy;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(cell.angleRad);

    // Elongated morphology increases with contact guidance alignment
    const aspect = tissueMode === 'nerve' ? 2.2 : 1.75;
    const rx = 3.2 + spec.orderS * aspect;
    const ry = 2.4 - spec.orderS * 0.45;

    ctx.fillStyle = cell.bridged ? '#0891b2' : spec.isControl ? '#d97706' : '#2563eb';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nucleus marker
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(rx * 0.2, 0, 1.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Boundary labels inside plot
  ctx.fillStyle = '#64748b';
  ctx.font = '500 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('PROXIMAL (0 µm)', plotX + 6, plotY + 6);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0e7490';
  ctx.fillText('DISTAL TARGET (400 µm)', plotX + plotW - 6, plotY + 6);

  // Magnetic vector compass badge in bottom-right of plot
  if (spec.fieldMt > 0) {
    const vx = plotX + plotW - 44;
    const vy = plotY + plotH - 26;
    const rad = (spec.angleDeg * Math.PI) / 180;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.fillRect(vx - 34, vy - 16, 68, 28);
    ctx.strokeRect(vx - 34, vy - 16, 68, 28);

    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(vx - 16 * Math.cos(rad), vy - 16 * Math.sin(rad));
    ctx.lineTo(vx + 16 * Math.cos(rad), vy + 16 * Math.sin(rad));
    ctx.stroke();

    ctx.fillStyle = '#1e3a8a';
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`B ${spec.fieldMt}mT`, vx, vy - 13);
  }

  ctx.restore();

  // Outer plot border
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.strokeRect(plotX + 0.5, plotY + 0.5, plotW - 1, plotH - 1);

  // Bottom footer note
  ctx.fillStyle = '#64748b';
  ctx.font = '400 10px "IBM Plex Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.subtitle, x0 + 12, y0 + h - 9);
}

export const HydrogelCanvas: React.FC<HydrogelCanvasProps> = ({
  simState,
  params,
  physics,
  compareMode,
  showFieldVectors,
  showTrails,
  canvasRefOut,
}) => {
  const internalRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = canvasRefOut ?? internalRef;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [probe, setProbe] = useState<{ xUm: number; yUm: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const render = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(560, Math.floor(rect.width));
      const height = compareMode ? 380 : 420;
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, width, height);

      const tissueLabel =
        params.tissueMode === 'nerve' ? 'Schwann / Axonal Growth Cones' : 'Cardiomyocytes';

      if (compareMode) {
        const gap = 12;
        const panelW = Math.floor((width - gap) / 2);

        drawPanel(
          ctx,
          0,
          0,
          panelW,
          height,
          {
            title: 'Isotropic Control (B = 0 mT)',
            subtitle: `Random SPION dispersion · Disorganized ${tissueLabel.toLowerCase()}`,
            fibrils: simState.controlFibrils,
            cells: simState.controlCells,
            orderS: 0,
            fieldMt: 0,
            angleDeg: 0,
            bridgedPct: simState.controlBridgedPct,
            isControl: true,
          },
          params.tissueMode,
          showFieldVectors,
          showTrails
        );

        drawPanel(
          ctx,
          panelW + gap,
          0,
          width - panelW - gap,
          height,
          {
            title: `Anisotropic Design (B = ${params.magneticFieldMt} mT, θ = ${params.fieldAngleDeg}°)`,
            subtitle: `Aligned nano-columns · Contact-guided ${tissueLabel.toLowerCase()}`,
            fibrils: simState.fibrils,
            cells: simState.cells,
            orderS: physics.orderParameterS,
            fieldMt: params.magneticFieldMt,
            angleDeg: params.fieldAngleDeg,
            bridgedPct: simState.bridgedPct,
            isControl: false,
          },
          params.tissueMode,
          showFieldVectors,
          showTrails
        );
      } else {
        drawPanel(
          ctx,
          0,
          0,
          width,
          height,
          {
            title: `Anisotropic SPION–GelMA Hydrogel (B = ${params.magneticFieldMt} mT, φ = ${params.spionVolumePct.toFixed(1)}%)`,
            subtitle: `${physics.regimeLabel} · ${tissueLabel} across 400 µm lesion gap`,
            fibrils: simState.fibrils,
            cells: simState.cells,
            orderS: physics.orderParameterS,
            fieldMt: params.magneticFieldMt,
            angleDeg: params.fieldAngleDeg,
            bridgedPct: simState.bridgedPct,
            isControl: params.magneticFieldMt === 0,
          },
          params.tissueMode,
          showFieldVectors,
          showTrails
        );
      }
    };

    render();
    const observer = new ResizeObserver(render);
    observer.observe(container);
    return () => observer.disconnect();
  }, [simState, params, physics, compareMode, showFieldVectors, showTrails, canvasRef]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;

    const localX = compareMode ? (relX > 0.5 ? (relX - 0.5) * 2 : relX * 2) : relX;
    const xUm = Math.max(0, Math.min(DOMAIN_WIDTH_UM, localX * DOMAIN_WIDTH_UM));
    const yUm = Math.max(0, Math.min(DOMAIN_HEIGHT_UM, relY * DOMAIN_HEIGHT_UM));
    setProbe({ xUm, yUm });
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setProbe(null)}
        className="block w-full cursor-crosshair rounded-sm"
      />
      {probe && (
        <div className="pointer-events-none absolute top-11 left-4 border border-slate-300 bg-white/95 px-2.5 py-1 font-mono text-[11px] tabular-nums text-slate-700">
          x: {probe.xUm.toFixed(0)} µm · y: {probe.yUm.toFixed(0)} µm
        </div>
      )}
    </div>
  );
};
