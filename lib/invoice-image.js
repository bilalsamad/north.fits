import { formatPrice, paymentLabel } from './shop';

const WIDTH = 700;
const HEIGHT = 500;
const SCALE = 3;
const GREEN = '#052b19';
const ITEM_TOP = 187;
const ITEM_BOTTOM = 370;
const COLUMNS = [210, 448, 542, 583, 624, 688];

function wrap(ctx, value, width) {
  const lines = [];
  let line = '';
  for (let word of String(value ?? '').trim().split(/\s+/)) {
    if (line && ctx.measureText(line + ' ' + word).width > width) {
      lines.push(line);
      line = '';
    }
    while (ctx.measureText(word).width > width) {
      let end = 1;
      while (end < word.length && ctx.measureText(word.slice(0, end + 1)).width <= width) end++;
      lines.push(word.slice(0, end));
      word = word.slice(end);
    }
    line = line ? line + ' ' + word : word;
  }
  if (line) lines.push(line);
  return lines;
}

async function loadMonogram() {
  const image = new Image();
  image.src = '/NORTH%20FITS%20LOGO.png';
  await image.decode();
  const mark = document.createElement('canvas');
  mark.width = 360;
  mark.height = 260;
  const ctx = mark.getContext('2d');
  ctx.drawImage(image, image.width * .28, image.height * .33, image.width * .44, image.height * .36, 0, 0, 360, 260);
  const pixels = ctx.getImageData(0, 0, 360, 260);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const alpha = Math.max(0, Math.min(255, (pixels.data[i] - 48) * 1.6));
    pixels.data.set([5, 43, 25, alpha], i);
  }
  ctx.putImageData(pixels, 0, 0);
  return mark;
}

function renderPage(ctx, order, mark, rows, page, pageCount) {
  const customer = order.customer;
  function text(value, x, y, size, { bold = false, align = 'left', color = GREEN } = {}) {
    ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }
  function line(x, y, toX, toY) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(toX, toY);
    ctx.stroke();
  }
  function bar(label, x, y, width) {
    ctx.fillStyle = GREEN;
    ctx.fillRect(x, y, width, 19);
    text(label, x + 7, y + 14, 12, { bold: true, color: '#fff' });
  }
  function panel(lines, y, height, requested) {
    let size = requested;
    let formatted;
    do {
      ctx.font = `${size}px Georgia, serif`;
      formatted = lines.flatMap(value => wrap(ctx, value, 168));
      if (formatted.length * (size + 2) <= height) break;
      size -= .5;
    } while (size > 4);
    formatted.forEach((value, index) => text(value, 19, y + size + index * (size + 2), size));
  }

  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.strokeStyle = GREEN;
  ctx.lineWidth = 1.5;

  ctx.drawImage(mark, 286, 4, 128, 82);
  text('NORTH FITS', 350, 112, 41, { bold: true, align: 'center' });
  line(12, 125, 277, 125);
  line(423, 125, 688, 125);
  text('I N V O I C E', 350, 131, 19, { bold: true, align: 'center' });
  text('INVOICE NO.  ' + order.orderNumber, 15, 152, 11, { bold: true });
  text('DATE  ' + order.date, 350, 152, 10, { bold: true, align: 'center' });
  text(paymentLabel(order.paymentMethod, customer.city).toUpperCase(), 687, 152, 10, { bold: true, align: 'right' });
  line(12, 158, 688, 158);

  const billBottom = 260;
  ctx.strokeRect(12, 165, 181, 269);
  bar('BILL TO', 12, 165, 181);
  panel([customer.name, 'WhatsApp: ' + customer.whatsapp, 'Contact: ' + customer.contact], 188, 68, 13);
  bar('DELIVERY ADDRESS', 12, billBottom, 181);
  panel([customer.address, customer.landmark, [customer.city, customer.postal].filter(Boolean).join(' ')], billBottom + 23, 145, 12);

  ctx.strokeRect(203, 165, 491, 269);
  bar('ITEM DETAILS', COLUMNS[0], 165, 478);
  const headers = ['DESCRIPTION', 'COLOR', 'SIZE', 'QTY', 'PRICE'];
  headers.forEach((label, i) => text(label, (COLUMNS[i] + COLUMNS[i + 1]) / 2, ITEM_TOP + 13, 10, { bold: true, align: 'center' }));
  let y = ITEM_TOP + 19;
  line(COLUMNS[0], y, COLUMNS.at(-1), y);
  for (const row of rows) {
    row.cells.forEach((cell, column) => cell.forEach((entry, n) => {
      const left = COLUMNS[column], right = COLUMNS[column + 1];
      text(entry, column === 0 ? left + 6 : (left + right) / 2, y + 13 + n * 11, 10,
        { align: column === 0 ? 'left' : 'center' });
    }));
    y += row.height;
    line(COLUMNS[0], y, COLUMNS.at(-1), y);
  }
  line(COLUMNS[0], ITEM_TOP, COLUMNS.at(-1), ITEM_TOP);
  for (const x of COLUMNS) line(x, ITEM_TOP, x, y);

  if (page === pageCount) {
    const top = Math.max(285, y + 14);
    text('SUBTOTAL', 219, top, 11, { bold: true });
    text(formatPrice(order.subtotal), 681, top, 13, { bold: true, align: 'right' });
    line(210, top + 5, 688, top + 5);
    const discountSpace = order.discount ? 15 : 0;
    const extra = discountSpace + (order.printCharges ? 15 : 0);
    if (order.discount) {
      ctx.beginPath();
      ctx.moveTo(220, top + 8);
      ctx.lineTo(228, top + 8);
      ctx.lineTo(228, top + 14);
      ctx.lineTo(224, top + 18);
      ctx.lineTo(220, top + 14);
      ctx.closePath();
      ctx.stroke();
      text('12.12 · 12% DISCOUNT', 234, top + 17, 10, { bold: true });
      text('−' + formatPrice(order.discount), 681, top + 17, 11, { bold: true, align: 'right' });
    }
    if (order.printCharges) {
      text('CUSTOMIZATION CHARGES', 219, top + 17 + discountSpace, 10, { bold: true });
      text(formatPrice(order.printCharges), 681, top + 17 + discountSpace, 11, { bold: true, align: 'right' });
    }
    text('DELIVERY CHARGES', 219, top + 19 + extra, 11, { bold: true });
    text(formatPrice(order.delivery), 681, top + 19 + extra, 13, { bold: true, align: 'right' });
    bar('NET TOTAL', 210, top + 28 + extra, 478);
    text(formatPrice(order.total), 681, top + 42 + extra, 14, { bold: true, align: 'right', color: '#fff' });
  }
  line(12, 446, 688, 446);
  text('THANKS FOR SHOPPING FROM NORTH FITS', 350, 465, 13, { bold: true, align: 'center' });
  text('northfits.store    |    Facebook: north.fits    |    Instagram: north._fits', 350, 484, 10, { align: 'center' });
  if (pageCount > 1) text(page + ' / ' + pageCount, 687, 484, 9, { align: 'right' });
}

export async function renderInvoiceImages(order) {
  const mark = await loadMonogram();
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = '10px Georgia, serif';
  const pageRows = [[]];
  let height = ITEM_TOP + 19;
  for (const item of order.items) {
    const cells = [item.name, item.colorName || '—', item.size, item.qty, formatPrice(item.price * item.qty)]
      .map((value, i) => wrap(measure, value, COLUMNS[i + 1] - COLUMNS[i] - 11));
    const row = { cells, height: Math.max(...cells.map(cell => cell.length)) * 11 + 9 };
    if (height + row.height > ITEM_BOTTOM - (order.discount ? 15 : 0) - (order.printCharges ? 15 : 0) && pageRows.at(-1).length) {
      pageRows.push([]);
      height = ITEM_TOP + 19;
    }
    pageRows.at(-1).push(row);
    height += row.height;
  }
  return pageRows.map((rows, index) => {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH * SCALE;
    canvas.height = HEIGHT * SCALE;
    const ctx = canvas.getContext('2d');
    ctx.scale(SCALE, SCALE);
    renderPage(ctx, order, mark, rows, index + 1, pageRows.length);
    return canvas;
  });
}

// Canvas writes PNGs at 96 DPI. Set the pixel density for a 7×5-inch print at 300 DPI.
export async function invoicePng(canvas) {
  const encoded = await new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('Could not create invoice image.')), 'image/png',
  ));
  const bytes = new Uint8Array(await encoded.arrayBuffer());
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([112, 72, 89, 115], 4); // pHYs
  view.setUint32(8, 11811);
  view.setUint32(12, 11811);
  chunk[16] = 1;
  let crc = 0xffffffff;
  for (const byte of chunk.subarray(4, 17)) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  view.setUint32(17, (crc ^ 0xffffffff) >>> 0);

  const pieces = [bytes.subarray(0, 33), chunk]; // Insert after IHDR.
  const source = new DataView(bytes.buffer);
  for (let start = 33; start < bytes.length;) {
    const end = start + source.getUint32(start) + 12;
    if (source.getUint32(start + 4) !== 0x70485973) pieces.push(bytes.subarray(start, end));
    start = end;
  }
  return new Blob(pieces, { type: 'image/png' });
}
