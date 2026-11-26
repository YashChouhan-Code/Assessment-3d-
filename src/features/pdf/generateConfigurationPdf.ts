import { jsPDF } from 'jspdf';
import { getProductDefinition } from '../product/productCatalog';
import { renderSectionToCanvas } from '../../three/textures/surfaceTextureRenderer';
import type { ProductConfiguration, SectionId } from '../../types/configuration';

function renderSectionPreviewDataUrl(
  config: ProductConfiguration,
  sectionId: SectionId
): string {
  const def = getProductDefinition(config.productId).surfaces[sectionId];
  const canvas = document.createElement('canvas');
  const scale = 0.6;
  canvas.width = Math.round(def.canvasWidth * scale);
  canvas.height = Math.round(def.canvasHeight * scale);
  renderSectionToCanvas(canvas, config.sections[sectionId], def.canvasHeight);
  return canvas.toDataURL('image/png');
}

export async function generateConfigurationPdf(
  config: ProductConfiguration,
  preview3DDataUrl: string | null
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentW = pageW - margin * 2;
  const product = getProductDefinition(config.productId);

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(config.productName, margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(`Configuration ID: ${config.configId}`, margin, 19);
  doc.text(`Generated: ${new Date().toLocaleString()}`, pageW - margin, 19, { align: 'right' });

  let y = 35;

  // 3D Preview + Variant & Pricing Summary Row
  const leftColW = 92;
  const rightColX = margin + leftColW + 6;
  const rightColW = contentW - leftColW - 6;

  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, leftColW, 66, 2, 2, 'FD');

  if (preview3DDataUrl) {
    doc.addImage(preview3DDataUrl, 'PNG', margin + 2, y + 2, leftColW - 4, 62);
  } else {
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(9);
    doc.text('3D Preview Snapshot Unavailable', margin + leftColW / 2, y + 33, {
      align: 'center',
    });
  }

  // Right column: Product Specs & Pricing
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Configuration Summary', rightColX, y + 5);

  const sizeObj = product.sizes.find((s) => s.id === config.variant.size);
  const fabricObj = product.fabrics.find((f) => f.id === config.variant.fabric);
  const frameObj = product.frameGrades.find((g) => g.id === config.variant.frameGrade);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  const specLines = [
    `Size Variant: ${sizeObj?.label ?? config.variant.size}`,
    `Shopify SKU: ${sizeObj?.sku ?? 'MVP-CANOPY-10X10'}`,
    `Fabric: ${fabricObj?.label ?? config.variant.fabric}`,
    `Frame: ${frameObj?.label ?? config.variant.frameGrade}`,
    `Frame Color: ${config.frame.color.toUpperCase()} (${config.frame.finish})`,
    `Weight Kit: ${config.frame.weightKit ? 'Included (4pc Sandbags)' : 'Not Selected'}`,
  ];
  specLines.forEach((line, idx) => {
    doc.text(line, rightColX, y + 12 + idx * 5);
  });

  // Pricing Box
  const priceBoxY = y + 44;
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(rightColX, priceBoxY, rightColW, 22, 1.5, 1.5, 'F');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Base Price: $${config.pricing.basePrice.toFixed(2)}`, rightColX + 3, priceBoxY + 6);
  doc.text(
    `Options: $${config.pricing.optionsPrice.toFixed(2)}   |   Print/Custom: $${config.pricing.customizationPrice.toFixed(2)}`,
    rightColX + 3,
    priceBoxY + 11.5
  );
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Total: $${config.pricing.totalPrice.toFixed(2)} ${config.pricing.currency}`,
    rightColX + 3,
    priceBoxY + 18.5
  );

  y += 74;

  // Section-by-Section Details & 2D Previews
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Section-Wise Specifications & 2D Artwork Proofs', margin, y);
  y += 5;

  const sectionOrder: SectionId[] = [
    'roof',
    'frontValance',
    'leftPanel',
    'rightPanel',
    'backPanel',
  ];

  for (const secId of sectionOrder) {
    const sec = config.sections[secId];
    const def = product.surfaces[secId];
    const cardH = 38;

    if (y + cardH > pageH - 18) {
      doc.addPage();
      y = 18;
    }

    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, y, contentW, cardH, 2, 2, 'FD');

    // Render 2D preview thumbnail
    const preview2D = renderSectionPreviewDataUrl(config, secId);
    const thumbMaxW = 46;
    const thumbMaxH = 32;
    const aspect = def.canvasWidth / def.canvasHeight;
    let tw = thumbMaxW;
    let th = tw / aspect;
    if (th > thumbMaxH) {
      th = thumbMaxH;
      tw = th * aspect;
    }
    const tx = margin + 3 + (thumbMaxW - tw) / 2;
    const ty = y + 3 + (thumbMaxH - th) / 2;
    doc.setDrawColor(203, 213, 225);
    doc.rect(tx, ty, tw, th);
    doc.addImage(preview2D, 'PNG', tx, ty, tw, th);

    // Section Text Metadata
    const infoX = margin + thumbMaxW + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    const statusLabel = !sec.visible || sec.panelStyle === 'none'
      ? 'Hidden / Open'
      : sec.panelStyle
        ? `${sec.panelStyle === 'full' ? 'Full Wall' : 'Half Wall'}`
        : 'Visible';
    doc.text(`${sec.label} (${statusLabel})`, infoX, y + 7);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(`Color: ${sec.color.toUpperCase()}`, infoX, y + 12);

    const visibleEls = sec.elements.filter((el) => el.visible);
    if (visibleEls.length === 0) {
      doc.text('Graphics: None (Solid Color)', infoX, y + 17.5);
    } else {
      visibleEls.slice(0, 3).forEach((el, idx) => {
        const posStr = `pos(${el.x.toFixed(2)}, ${el.y.toFixed(2)}) size(${el.width.toFixed(2)}×${el.height.toFixed(2)}) rot(${Math.round(el.rotation)}°)`;
        const detail =
          el.type === 'logo'
            ? `Logo: ${el.originalFilename} — ${posStr}`
            : `Text: "${el.text.replace(/\n/g, ' ')}" (${el.color}) — ${posStr}`;
        doc.text(detail.slice(0, 92), infoX, y + 17.5 + idx * 4.8);
      });
      if (visibleEls.length > 3) {
        doc.text(`+ ${visibleEls.length - 3} more layer(s)`, infoX, y + 32);
      }
    }

    y += cardH + 3.5;
  }

  // Footer Note for Shopify Order Association
  if (y + 16 > pageH - 10) {
    doc.addPage();
    y = 20;
  }
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Shopify Order Reference: Attach Configuration ID ${config.configId} (${sizeObj?.shopifyVariantId ?? ''}) to production order metadata.`,
    margin,
    pageH - 10
  );

  doc.save(`${config.configId}-${config.variant.size}-canopy-spec.pdf`);
}
