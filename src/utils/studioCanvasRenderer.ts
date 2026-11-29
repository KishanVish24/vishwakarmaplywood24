export interface FreeDesignPlan {
  title: string;
  category: string;
  woodFinishName: string;
  primaryHex: string;
  secondaryHex: string;
  handleFinish: string;
  plywoodSpec: string;
  estimatedRangeInr: string;
  lightingMood: string;
  designSummary: string;
  carpenterNotes: string[];
}

function normalizeHex(raw: string, fallback: string): string {
  const clean = (raw || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(clean) ? clean : fallback;
}

function getDimensions(aspectRatio: string): { width: number; height: number } {
  switch (aspectRatio) {
    case '16:9':
      return { width: 1280, height: 720 };
    case '1:1':
      return { width: 1024, height: 1024 };
    case '3:4':
      return { width: 900, height: 1200 };
    case '4:3':
    default:
      return { width: 1200, height: 900 };
  }
}

function drawWoodGrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  baseHex: string
) {
  ctx.save();
  ctx.fillStyle = baseHex;
  ctx.fillRect(x, y, w, h);

  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1.2;
  for (let gx = x + 6; gx < x + w; gx += 12) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.bezierCurveTo(
      gx + 3,
      y + h * 0.33,
      gx - 3,
      y + h * 0.66,
      gx + 1,
      y + h
    );
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.restore();
}

function drawFooterSpecStrip(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  plan: FreeDesignPlan,
  primary: string,
  secondary: string
): number {
  const footerH = 128;
  const topY = height - footerH;

  ctx.fillStyle = '#1F1610';
  ctx.fillRect(0, topY, width, footerH);

  ctx.fillStyle = '#D97706';
  ctx.fillRect(0, topY, width, 3);

  // Swatches
  ctx.fillStyle = primary;
  ctx.fillRect(28, topY + 26, 36, 36);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, topY + 26, 36, 36);

  ctx.fillStyle = secondary;
  ctx.fillRect(72, topY + 26, 36, 36);
  ctx.strokeRect(72, topY + 26, 36, 36);

  // Text
  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(
    `VISHWAKARMA CARPENTER & PLYWOOD · ${plan.woodFinishName.toUpperCase()}`,
    126,
    topY + 34
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(plan.title.slice(0, 56), 126, topY + 64);

  ctx.fillStyle = '#D6D3D1';
  ctx.font = '14px sans-serif';
  ctx.fillText(
    `${plan.plywoodSpec.slice(0, 62)}  |  Handles: ${plan.handleFinish}`,
    126,
    topY + 92
  );

  // Estimate pill on right
  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 18px monospace';
  const estText = plan.estimatedRangeInr;
  const metrics = ctx.measureText(estText);
  ctx.fillText(estText, width - metrics.width - 28, topY + 64);

  ctx.fillStyle = '#A8A29E';
  ctx.font = '12px sans-serif';
  const labelText = 'Approx. Material & Craft';
  const lMetrics = ctx.measureText(labelText);
  ctx.fillText(labelText, width - lMetrics.width - 28, topY + 86);

  return topY;
}

function drawElevationIllustration(
  ctx: CanvasRenderingContext2D,
  width: number,
  areaHeight: number,
  plan: FreeDesignPlan,
  primary: string,
  secondary: string
) {
  // Architectural interior room wall + floor
  const wallGrad = ctx.createLinearGradient(0, 0, 0, areaHeight);
  wallGrad.addColorStop(0, '#F7F3EC');
  wallGrad.addColorStop(1, '#ECE5D8');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, width, areaHeight);

  const floorY = areaHeight - 54;
  ctx.fillStyle = '#DCD3C4';
  ctx.fillRect(0, floorY, width, 54);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, floorY, width, 2);

  if (plan.lightingMood === 'warm') {
    const glow = ctx.createRadialGradient(
      width * 0.5,
      areaHeight * 0.2,
      20,
      width * 0.5,
      areaHeight * 0.35,
      width * 0.55
    );
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, areaHeight);
  }

  const cat = (plan.category || '').toLowerCase();
  const padX = Math.round(width * 0.12);
  const unitW = width - padX * 2;

  if (cat.includes('wardrobe')) {
    const wTop = Math.round(areaHeight * 0.1);
    const wH = floorY - wTop;
    ctx.fillStyle = secondary;
    ctx.fillRect(padX - 10, wTop - 10, unitW + 20, wH + 10);

    // Loft cabinets
    const loftH = Math.round(wH * 0.22);
    const cols = 4;
    const colW = unitW / cols;
    for (let i = 0; i < cols; i++) {
      drawWoodGrain(ctx, padX + i * colW + 2, wTop + 2, colW - 4, loftH - 4, primary);
    }

    // Main doors
    const mainTop = wTop + loftH + 6;
    const mainH = Math.round(wH * 0.6);
    for (let i = 0; i < cols; i++) {
      const dx = padX + i * colW + 2;
      drawWoodGrain(ctx, dx, mainTop, colW - 4, mainH, primary);
      // Handle
      ctx.fillStyle = '#D6C7B2';
      const hx = i % 2 === 0 ? dx + colW - 18 : dx + 10;
      ctx.fillRect(hx, mainTop + mainH * 0.42, 4, 58);
    }

    // Bottom drawers
    const drwTop = mainTop + mainH + 6;
    const drwH = floorY - drwTop - 4;
    for (let i = 0; i < 2; i++) {
      const dx = padX + i * (unitW / 2) + 2;
      drawWoodGrain(ctx, dx, drwTop, unitW / 2 - 4, drwH, primary);
      ctx.fillStyle = '#D6C7B2';
      ctx.fillRect(dx + unitW / 4 - 28, drwTop + drwH / 2 - 2, 52, 4);
    }
  } else if (cat.includes('bed')) {
    const bedW = Math.round(unitW * 0.78);
    const bedX = Math.round((width - bedW) / 2);
    const headTop = Math.round(areaHeight * 0.22);
    const headH = Math.round(areaHeight * 0.34);

    // Headboard
    drawWoodGrain(ctx, bedX, headTop, bedW, headH, primary);
    ctx.fillStyle = secondary;
    ctx.fillRect(bedX + 32, headTop + 26, bedW - 64, headH - 52);

    // Mattress & Base box
    const baseY = headTop + headH - 12;
    const baseH = floorY - baseY;
    ctx.fillStyle = '#F8F6F2';
    ctx.fillRect(bedX + 14, baseY - 38, bedW - 28, 42);
    drawWoodGrain(ctx, bedX, baseY, bedW, baseH, primary);
    // Storage seam
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(bedX + bedW / 2, baseY + 8);
    ctx.lineTo(bedX + bedW / 2, floorY - 6);
    ctx.stroke();
  } else if (cat.includes('door')) {
    const doorW = Math.round(Math.min(width * 0.34, areaHeight * 0.45));
    const doorH = floorY - Math.round(areaHeight * 0.1);
    const doorX = Math.round((width - doorW) / 2);
    const doorY = floorY - doorH;

    // Chowkhat frame
    ctx.fillStyle = secondary;
    ctx.fillRect(doorX - 18, doorY - 18, doorW + 36, doorH + 18);

    drawWoodGrain(ctx, doorX, doorY, doorW, doorH, primary);
    // Decorative groove inlays
    ctx.fillStyle = secondary;
    ctx.fillRect(doorX + 28, doorY + 24, 6, doorH - 48);
    ctx.fillRect(doorX + 46, doorY + 24, 3, doorH - 48);
    // Handle
    ctx.fillStyle = '#D4AF37';
    ctx.fillRect(doorX + doorW - 36, doorY + doorH * 0.52, 22, 6);
  } else if (cat.includes('shelv')) {
    const rackTop = Math.round(areaHeight * 0.14);
    const rackH = floorY - rackTop;
    ctx.fillStyle = secondary;
    ctx.fillRect(padX, rackTop, unitW, rackH);
    const rows = 4;
    const cols = 4;
    const cellW = (unitW - 16) / cols;
    const cellH = (rackH - 16) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        drawWoodGrain(
          ctx,
          padX + 8 + c * cellW + 4,
          rackTop + 8 + r * cellH + 4,
          cellW - 8,
          cellH - 8,
          primary
        );
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(
          padX + 8 + c * cellW + 10,
          rackTop + 8 + r * cellH + 10,
          cellW - 20,
          cellH - 22
        );
      }
    }
  } else {
    // Modular Kitchen elevation (default)
    const upperTop = Math.round(areaHeight * 0.12);
    const upperH = Math.round(areaHeight * 0.27);
    const cols = 4;
    const colW = unitW / cols;

    // Upper wall cabinets
    for (let i = 0; i < cols; i++) {
      const cx = padX + i * colW + 2;
      drawWoodGrain(ctx, cx, upperTop, colW - 4, upperH, primary);
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(cx + colW / 2 - 14, upperTop + upperH - 18, 28, 3);
    }

    // Under-cabinet warm LED strip
    ctx.fillStyle = 'rgba(253, 224, 71, 0.75)';
    ctx.fillRect(padX, upperTop + upperH + 2, unitW, 4);

    // Backsplash
    const splashTop = upperTop + upperH + 6;
    const counterY = Math.round(areaHeight * 0.57);
    ctx.fillStyle = '#F5F2EB';
    ctx.fillRect(padX, splashTop, unitW, counterY - splashTop);

    // Countertop
    ctx.fillStyle = secondary;
    ctx.fillRect(padX - 8, counterY, unitW + 16, 18);

    // Lower base drawers & shutters
    const baseTop = counterY + 18;
    const baseH = floorY - baseTop;
    for (let i = 0; i < cols; i++) {
      const cx = padX + i * colW + 2;
      if (i === 1) {
        // 3 tandem drawers
        const dh = baseH / 3;
        for (let d = 0; d < 3; d++) {
          drawWoodGrain(ctx, cx, baseTop + d * dh + 2, colW - 4, dh - 4, primary);
          ctx.fillStyle = '#D4AF37';
          ctx.fillRect(cx + colW * 0.3, baseTop + d * dh + dh / 2 - 2, colW * 0.4, 3);
        }
      } else {
        drawWoodGrain(ctx, cx, baseTop + 2, colW - 4, baseH - 2, primary);
        ctx.fillStyle = '#D4AF37';
        ctx.fillRect(cx + 12, baseTop + 22, 3, 44);
      }
    }
  }
}

export async function renderWoodworkCanvasConcept(
  plan: FreeDesignPlan,
  aspectRatio: string,
  referenceImageUrl?: string | null
): Promise<string> {
  const { width, height } = getDimensions(aspectRatio);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const primary = normalizeHex(plan.primaryHex, '#7C4A2D');
  const secondary = normalizeHex(plan.secondaryHex, '#F2ECE1');
  const areaHeight = height - 128;

  if (referenceImageUrl) {
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const scale = Math.max(width / img.width, areaHeight / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const dx = (width - drawW) / 2;
        const dy = (areaHeight - drawH) / 2;

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, width, areaHeight);
        ctx.clip();
        ctx.drawImage(img, dx, dy, drawW, drawH);

        // Apply finish color-grade & lighting mood
        ctx.globalCompositeOperation = 'color';
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = primary;
        ctx.fillRect(0, 0, width, areaHeight);

        ctx.globalCompositeOperation = 'soft-light';
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = secondary;
        ctx.fillRect(0, 0, width, areaHeight);

        ctx.globalCompositeOperation = 'source-over';
        if (plan.lightingMood === 'warm') {
          const warm = ctx.createRadialGradient(
            width * 0.5,
            areaHeight * 0.2,
            20,
            width * 0.5,
            areaHeight * 0.4,
            width * 0.7
          );
          warm.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
          warm.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
          ctx.fillStyle = warm;
          ctx.fillRect(0, 0, width, areaHeight);
        }
        ctx.restore();
        resolve();
      };
      img.onerror = () => {
        drawElevationIllustration(ctx, width, areaHeight, plan, primary, secondary);
        resolve();
      };
      img.src = referenceImageUrl;
    });
  } else {
    drawElevationIllustration(ctx, width, areaHeight, plan, primary, secondary);
  }

  drawFooterSpecStrip(ctx, width, height, plan, primary, secondary);
  return canvas.toDataURL('image/png');
}
