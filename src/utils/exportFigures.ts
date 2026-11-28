function inlineComputedStyles(source: Element, target: Element): void {
  const computed = window.getComputedStyle(source);
  const tag = source.tagName.toLowerCase();

  if (tag === 'text' || tag === 'tspan') {
    const el = target as SVGElement;
    el.style.fill = computed.fill;
    el.style.fontFamily = computed.fontFamily;
    el.style.fontSize = computed.fontSize;
    el.style.fontWeight = computed.fontWeight;
    el.style.letterSpacing = computed.letterSpacing;
  } else if (
    tag === 'path' ||
    tag === 'line' ||
    tag === 'rect' ||
    tag === 'circle' ||
    tag === 'ellipse' ||
    tag === 'polygon'
  ) {
    const el = target as SVGElement;
    if (computed.fill && !el.getAttribute('fill')) el.style.fill = computed.fill;
    if (computed.stroke && !el.getAttribute('stroke')) el.style.stroke = computed.stroke;
  }

  const srcChildren = source.children;
  const dstChildren = target.children;
  for (let i = 0; i < srcChildren.length && i < dstChildren.length; i++) {
    inlineComputedStyles(srcChildren[i], dstChildren[i]);
  }
}

function serializeSvg(svg: SVGSVGElement): { url: string; width: number; height: number } {
  const viewBox = svg.viewBox.baseVal;
  const width = viewBox && viewBox.width ? viewBox.width : svg.clientWidth || 800;
  const height = viewBox && viewBox.height ? viewBox.height : svg.clientHeight || 300;

  const clone = svg.cloneNode(true) as SVGSVGElement;
  inlineComputedStyles(svg, clone);
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

  const svgString = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  return { url: URL.createObjectURL(svgBlob), width, height };
}

export function downloadCanvasAsPng(canvas: HTMLCanvasElement, filename: string): void {
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
}

export function downloadSvgAsPng(
  svg: SVGSVGElement,
  filename: string,
  scale = 2
): Promise<void> {
  return new Promise((resolve) => {
    const { url, width, height } = serializeSvg(svg);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        downloadCanvasAsPng(canvas, filename);
      }
      URL.revokeObjectURL(url);
      resolve();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve();
    };
    img.src = url;
  });
}

export function downloadSideBySideSvgsAsPng(
  svgs: SVGSVGElement[],
  filename: string,
  scale = 2
): Promise<void> {
  return new Promise((resolve) => {
    if (svgs.length === 0) {
      resolve();
      return;
    }

    const items = svgs.map((svg) => serializeSvg(svg));
    const loadedImgs: HTMLImageElement[] = [];
    let count = 0;

    items.forEach((item, idx) => {
      const img = new Image();
      img.onload = () => {
        loadedImgs[idx] = img;
        count++;
        if (count === items.length) {
          const gap = 24;
          const totalW = items.reduce((acc, it) => acc + it.width, 0) + gap * (items.length - 1);
          const maxH = Math.max(...items.map((it) => it.height));
          const canvas = document.createElement('canvas');
          canvas.width = totalW * scale;
          canvas.height = maxH * scale;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            let cursorX = 0;
            items.forEach((it, i) => {
              ctx.drawImage(loadedImgs[i], cursorX * scale, 0, it.width * scale, it.height * scale);
              cursorX += it.width + gap;
            });
            downloadCanvasAsPng(canvas, filename);
          }
          items.forEach((it) => URL.revokeObjectURL(it.url));
          resolve();
        }
      };
      img.onerror = () => {
        count++;
        URL.revokeObjectURL(item.url);
        if (count === items.length) resolve();
      };
      img.src = item.url;
    });
  });
}
