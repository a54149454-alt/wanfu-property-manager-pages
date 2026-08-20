(() => {
  const oldExporter = typeof exportReceiptPng === 'function' ? exportReceiptPng : null;
  const button = document.getElementById('exportReceiptPng');
  if (!button) return;
  if (oldExporter) button.removeEventListener('click', oldExporter);

  const FONT = '"PingFang SC","Microsoft YaHei","Songti SC",serif';
  const INK = '#080508';
  const BG = '#f1caef';

  function setFont(ctx, size, weight = 600, family = FONT) {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.fillStyle = INK;
    ctx.textBaseline = 'middle';
  }
  function text(ctx, value, x, y, opts = {}) {
    const { size = 30, weight = 600, align = 'left', family = FONT } = opts;
    setFont(ctx, size, weight, family); ctx.textAlign = align; ctx.fillText(String(value ?? ''), x, y);
  }
  function fitText(ctx, value, x, y, maxWidth, opts = {}) {
    const { size = 30, minSize = 18, weight = 600, align = 'center', family = FONT } = opts;
    let s = size; setFont(ctx, s, weight, family);
    while (s > minSize && ctx.measureText(String(value ?? '')).width > maxWidth) { s -= 1; setFont(ctx, s, weight, family); }
    ctx.textAlign = align; ctx.fillText(String(value ?? ''), x, y);
  }
  function wrapLines(ctx, value, maxWidth, maxLines = 3) {
    const source = String(value ?? '').replace(/\r/g, ''), paragraphs = source.split('\n'), lines = [];
    for (const paragraph of paragraphs) {
      if (!paragraph) { lines.push(''); continue; }
      let line = '';
      for (const char of paragraph) {
        const candidate = line + char;
        if (ctx.measureText(candidate).width > maxWidth && line) { lines.push(line); line = char; if (lines.length >= maxLines) break; }
        else line = candidate;
      }
      if (lines.length < maxLines && line) lines.push(line);
      if (lines.length >= maxLines) break;
    }
    if (lines.length === maxLines && lines.join('').length < source.replace(/\n/g, '').length) {
      let last = lines[maxLines - 1]; while (last && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1); lines[maxLines - 1] = last + '…';
    }
    return lines;
  }
  function drawBox(ctx, x, y, w, h, lineWidth = 2) { ctx.lineWidth = lineWidth; ctx.strokeStyle = INK; ctx.strokeRect(x, y, w, h); }
  function drawCentered(ctx, value, x, y, w, h, opts = {}) {
    const { size = 28, weight = 700, maxLines = 2 } = opts;
    setFont(ctx, size, weight); ctx.textAlign = 'center';
    const lines = wrapLines(ctx, value, Math.max(10, w - 18), maxLines), lineHeight = size * 1.22, start = y + h / 2 - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, i) => fitText(ctx, line, x + w / 2, start + i * lineHeight, w - 16, { size, minSize: 17, weight, align: 'center' }));
  }
  function moneyDigits(value) { return String(Math.round(Number(value || 0) * 100)).padStart(8, ' ').slice(-8).split(''); }

  function makeCanvasReceipt() {
    const receiptContext = getReceiptContext(); if (!receiptContext) throw new Error('请先选择租客和已有月份');
    const { room: r, month } = receiptContext, u = usage(r), groupedRent = num(r.rent) + num(r.hygiene) + num(r.internet), groupedOther = num(r.management) + num(r.tv) + num(r.other);
    const issueDate = (document.getElementById('receiptDate')?.value || '').replace(/-/g, '/'), payee = document.getElementById('receiptPayee')?.value || '', remark = document.getElementById('receiptRemark')?.value || '—';
    const W = 2000, H = 1220, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('当前浏览器无法创建图片画布');
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = INK; ctx.fillStyle = INK;
    text(ctx, '房租、水、电费(专用)收据', W / 2, 82, { size: 72, weight: 900, align: 'center', family: '"Songti SC","SimSun",serif' });
    text(ctx, `开票日期: ${issueDate}`, 95, 165, { size: 31, weight: 700 });
    text(ctx, `楼房门号: ${r.room}`, 95, 220, { size: 31, weight: 700 });
    text(ctx, `收费时段: ${receiptPeriod(month)}`, W - 95, 220, { size: 31, weight: 700, align: 'right' });

    const x0 = 75, y0 = 270, tableW = W - x0 * 2, colPct = [13,10,10,10,11,5.75,5.75,5.75,5.75,5.75,5.75,5.75,5.75], colW = colPct.map(p => tableW * p / 100), x = [x0]; colW.forEach(w => x.push(x[x.length - 1] + w));
    const rowH = [66,58,78,78,76,76,92,112], y = [y0]; rowH.forEach(h => y.push(y[y.length - 1] + h));
    drawBox(ctx, x0, y0, tableW, rowH.reduce((a,b)=>a+b,0), 2.5);
    for (let i = 1; i < y.length - 1; i++) { ctx.beginPath(); ctx.moveTo(x0, y[i]); ctx.lineTo(x0 + tableW, y[i]); ctx.stroke(); }
    for (let c = 1; c < x.length - 1; c++) { ctx.beginPath(); const startY = c >= 6 ? y[1] : y0; ctx.moveTo(x[c], startY); ctx.lineTo(x[c], y[6]); ctx.stroke(); }
    ctx.fillStyle = BG; ctx.fillRect(x0 + 1, y[1] - 2, x[5] - x0 - 2, 4); ctx.strokeStyle = INK;
    [1,2,3,4,5].forEach(c => { ctx.beginPath(); ctx.moveTo(x[c], y0); ctx.lineTo(x[c], y[6]); ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(x[5], y[1]); ctx.lineTo(x[13], y[1]); ctx.stroke();

    ['项目','上月','本月','实用','单价'].forEach((label, i) => drawCentered(ctx, label, x[i], y0, colW[i], rowH[0] + rowH[1], { size: 29, weight: 900 }));
    drawCentered(ctx, '金　额', x[5], y0, x[13]-x[5], rowH[0], { size: 31, weight: 900 });
    ['十','万','千','百','十','元','角','分'].forEach((label, i) => drawCentered(ctx, label, x[5+i], y[1], colW[5+i], rowH[1], { size: 26, weight: 800 }));

    const bodyRows = [
      ['电费(度)', r.prevElectric, r.currElectric, u.electric, `¥${num(r.electricRate).toFixed(2)}`, moneyDigits(u.electricFee)],
      ['水费(吨)', r.prevWater, r.currWater, u.water, `¥${num(r.waterRate).toFixed(2)}`, moneyDigits(u.waterFee)],
      ['房租', num(r.rent)||'-', '卫生费', num(r.hygiene)||'-', `网费 ${num(r.internet)||'-'}`, moneyDigits(groupedRent)],
      ['管理费', num(r.management)||'-', '电视费', num(r.tv)||'-', `${state.otherFeeLabel} ${num(r.other)||'-'}`, moneyDigits(groupedOther)]
    ];
    bodyRows.forEach((row, ri) => {
      const top = y[2 + ri], h = rowH[2 + ri];
      for (let c = 0; c < 5; c++) drawCentered(ctx, row[c], x[c], top, colW[c], h, { size: ri >= 2 ? 26 : 29, weight: ri >= 2 ? 700 : 800 });
      row[5].forEach((digit, di) => { if (digit !== ' ') drawCentered(ctx, digit, x[5+di], top, colW[5+di], h, { size: 30, weight: 800 }); });
      const first = row[5].findIndex(v => v !== ' '); if (first >= 0) text(ctx, '¥', x[5+first] + 12, top + h/2 - 18, { size: 18, weight: 800 });
    });

    const totalTop = y[6], totalH = rowH[6]; ctx.fillStyle = BG; ctx.fillRect(x[1]+1, totalTop+1, x[5]-x[1]-2, totalH-2); ctx.fillRect(x[5]+1, totalTop+1, x[13]-x[5]-2, totalH-2); ctx.strokeStyle = INK;
    [x[1],x[5]].forEach(v => { ctx.beginPath(); ctx.moveTo(v,totalTop); ctx.lineTo(v,totalTop+totalH); ctx.stroke(); });
    drawCentered(ctx, '合计人民币\n(大写)', x[0], totalTop, colW[0], totalH, { size: 26, weight: 900 });
    fitText(ctx, chineseAmount(u.total), (x[1]+x[5])/2, totalTop+totalH/2, x[5]-x[1]-24, { size: 38, minSize: 23, weight: 900, align: 'center', family: '"Songti SC","SimSun",serif' });
    fitText(ctx, money(u.total), (x[5]+x[13])/2, totalTop+totalH/2, x[13]-x[5]-24, { size: 48, minSize: 28, weight: 800, align: 'center', family: 'Georgia,"Times New Roman",serif' });

    const remarkTop = y[7], remarkH = rowH[7]; ctx.fillStyle = BG; ctx.fillRect(x[1]+1, remarkTop+1, x[13]-x[1]-2, remarkH-2); ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(x[1], remarkTop); ctx.lineTo(x[1], remarkTop+remarkH); ctx.stroke();
    drawCentered(ctx, '备注', x[0], remarkTop, colW[0], remarkH, { size: 30, weight: 900 });
    setFont(ctx, remark.length > 100 ? 22 : remark.length > 55 ? 25 : 29, 700); ctx.textAlign = 'left';
    const remarkLines = wrapLines(ctx, remark || '—', x[13]-x[1]-42, 3), lh = remark.length > 100 ? 27 : remark.length > 55 ? 31 : 36, startY = remarkTop + remarkH/2 - ((remarkLines.length-1)*lh)/2;
    remarkLines.forEach((line,i)=>ctx.fillText(line, x[1]+22, startY+i*lh));

    const signY = y[8] + 56; text(ctx, '开票人:', 120, signY, { size: 32, weight: 700 }); text(ctx, `收款人: ${payee}`, W/2, signY, { size: 32, weight: 700, align: 'center' }); text(ctx, '签章:', W-120, signY, { size: 32, weight: 700, align: 'right' });
    return { canvas, context: receiptContext };
  }

  function canvasBlob(canvas) {
    return new Promise((resolve, reject) => {
      if (canvas.toBlob) canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG 文件生成失败')), 'image/png');
      else { try { const data = atob(canvas.toDataURL('image/png').split(',')[1]), bytes = new Uint8Array(data.length); for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i); resolve(new Blob([bytes], { type: 'image/png' })); } catch (error) { reject(error); } }
    });
  }

  async function fixedExportReceiptPng() {
    const originalText = button.textContent; button.disabled = true; button.textContent = '正在生成图片…';
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const { canvas, context } = makeCanvasReceipt(), blob = await canvasBlob(canvas), fileName = `${context.room.room}_${monthLabel(context.month)}收费收据.png`, url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = fileName; link.rel = 'noopener'; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); toast('PNG 收据已生成', `${fileName} · ${(blob.size/1024).toFixed(1)} KB`);
    } catch (error) { console.error('[PNG FIX]', error); toast('PNG 导出失败', error?.message || '请稍后重试'); }
    finally { button.disabled = false; button.textContent = originalText || '导出 PNG 图片'; }
  }

  window.exportReceiptPng = fixedExportReceiptPng;
  button.addEventListener('click', fixedExportReceiptPng);
  button.title = 'v1.0：使用原生 Canvas 生成 PNG，不再依赖 SVG foreignObject';
})();
