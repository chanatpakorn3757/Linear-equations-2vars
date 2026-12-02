document.addEventListener('DOMContentLoaded', () => {
  // ==========================================
  // 1. ระบบเปลี่ยน THEME ร่วมกันทั้งเครือข่าย SEIKO
  // ==========================================
  const themes = [
    { id: 'abyssal',  label: 'ABYSSAL' },
    { id: 'phosphor', label: 'PHOSPHOR' },
    { id: 'amber',    label: 'AMBER CRT' },
    { id: 'titanium', label: 'TITANIUM' }
  ];

  let currentThemeIdx = 0;
  const savedThemeId = localStorage.getItem('seiko_labs_theme');
  if (savedThemeId) {
    const idx = themes.findIndex(t => t.id === savedThemeId);
    if (idx !== -1) currentThemeIdx = idx;
  }

  function applyTheme(idx) {
    const t = themes[idx];
    document.documentElement.setAttribute('data-theme', t.id);
    document.getElementById('themeLabel').textContent = t.label;
    localStorage.setItem('seiko_labs_theme', t.id);
  }

  document.getElementById('themeBtn').addEventListener('click', () => {
    currentThemeIdx = (currentThemeIdx + 1) % themes.length;
    applyTheme(currentThemeIdx);
  });
  applyTheme(currentThemeIdx);

  // ==========================================
  // 2. สลับโหมด (Graph / Solver / Practice / Theory)
  // ==========================================
  const modeTabs = document.querySelectorAll('.m-tab');
  const modeSections = document.querySelectorAll('.mode-section');

  modeTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      modeTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = 'mode-' + tab.dataset.mode;
      modeSections.forEach(sec => {
        sec.classList.toggle('hidden', sec.id !== target);
      });
    });
  });

  // ==========================================
  // 3. ฟังก์ชันคำนวณระบบสมการ & วาดกราฟบน CANVAS
  // ==========================================
  const a1In = document.getElementById('a1Input');
  const b1In = document.getElementById('b1Input');
  const c1In = document.getElementById('c1Input');
  const a2In = document.getElementById('a2Input');
  const b2In = document.getElementById('b2Input');
  const c2In = document.getElementById('c2Input');

  const eq1TextDisplay = document.getElementById('eq1TextDisplay');
  const eq2TextDisplay = document.getElementById('eq2TextDisplay');
  const eq1SlopeTag = document.getElementById('eq1SlopeTag');
  const eq2SlopeTag = document.getElementById('eq2SlopeTag');
  const intersectionBadge = document.getElementById('intersectionBadge');
  const systemAnalysisBox = document.getElementById('systemAnalysisBox');

  const canvas = document.getElementById('graphCanvas');
  const ctx = canvas.getContext('2d');

  let solverMode = 'elimination'; // 'elimination' | 'substitution'

  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) { const t = b; b = a % b; a = t; }
    return a || 1;
  }

  function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
  }

  function formatFrac(num, den) {
    if (num === 0) return '0';
    if (den < 0) { num = -num; den = -den; }
    const g = gcd(num, den);
    const sn = num / g;
    const sd = den / g;
    return sd === 1 ? `${sn}` : `${sn}/${sd}`;
  }

  function formatLinear2V(a, b, c) {
    let terms = [];
    if (a !== 0) terms.push(a === 1 ? 'x' : a === -1 ? '-x' : `${a}x`);
    if (b !== 0) {
      if (terms.length === 0) terms.push(b === 1 ? 'y' : b === -1 ? '-y' : `${b}y`);
      else terms.push(b > 0 ? (b === 1 ? '+ y' : `+ ${b}y`) : (b === -1 ? '− y' : `− ${Math.abs(b)}y`));
    }
    if (terms.length === 0) terms.push('0');
    return `${terms.join(' ')} = ${c}`;
  }

  function updateSystemAll() {
    const a1 = Number(a1In.value) || 0;
    const b1 = Number(b1In.value) || 0;
    const c1 = Number(c1In.value) || 0;
    const a2 = Number(a2In.value) || 0;
    const b2 = Number(b2In.value) || 0;
    const c2 = Number(c2In.value) || 0;

    eq1TextDisplay.textContent = formatLinear2V(a1, b1, c1);
    eq2TextDisplay.textContent = formatLinear2V(a2, b2, c2);

    eq1SlopeTag.textContent = b1 === 0 ? 'เส้นตรงแนวตั้ง (m₁ หาค่าไม่ได้)' : `ความชัน m₁ = ${formatFrac(-a1, b1)}`;
    eq2SlopeTag.textContent = b2 === 0 ? 'เส้นตรงแนวตั้ง (m₂ หาค่าไม่ได้)' : `ความชัน m₂ = ${formatFrac(-a2, b2)}`;

    // คำนวณ Determinant: D = a1*b2 - a2*b1
    const D = a1 * b2 - a2 * b1;
    const Dx = c1 * b2 - c2 * b1;
    const Dy = a1 * c2 - a2 * c1;

    let statusType = 'unique'; // 'unique' | 'parallel' | 'coincide'
    let solX = 0, solY = 0;

    if (D !== 0) {
      statusType = 'unique';
      solX = Dx / D;
      solY = Dy / D;
      const xStr = formatFrac(Dx, D);
      const yStr = formatFrac(Dy, D);
      intersectionBadge.textContent = `✓ จุดตัด (x, y) = (${xStr}, ${yStr})`;
      systemAnalysisBox.innerHTML =
        `<strong>สถานะกราฟ: เส้นตรงทั้งสองตัดกัน 1 จุด (มีคำตอบเดียว)</strong><br>` +
        `• ความชันไม่เท่ากัน (m₁ ≠ m₂) ทำให้เส้นตรงตัดกันที่จุด <strong>(${xStr}, ${yStr})</strong>` +
        (xStr.includes('/') || yStr.includes('/') ? ` หรือประมาณ <strong>(${solX.toFixed(2)}, ${solY.toFixed(2)})</strong>` : '');
    } else if (Dx === 0 && Dy === 0) {
      statusType = 'coincide';
      intersectionBadge.textContent = '≡ กราฟทับกันสนิท (คำตอบไม่จำกัด)';
      systemAnalysisBox.innerHTML =
        `<strong>สถานะกราฟ: เส้นตรงทั้งสองทับกันเป็นเส้นเดียวกัน (มีคำตอบไม่จำกัด)</strong><br>` +
        `• อัตราส่วนสัมประสิทธิ์เท่ากันทั้งหมด (a₁/a₂ = b₁/b₂ = c₁/c₂) คู่อันดับ (x, y) ทุกจุดบนเส้นตรงนี้เป็นคำตอบของระบบสมการ`;
    } else {
      statusType = 'parallel';
      intersectionBadge.textContent = '∥ กราฟขนานกัน (ไม่มีคำตอบ)';
      systemAnalysisBox.innerHTML =
        `<strong>สถานะกราฟ: เส้นตรงทั้งสองขนานกัน (ไม่มีคำตอบ — No Solution)</strong><br>` +
        `• ความชันเท่ากัน (m₁ = m₂) แต่จุดตัดแกน Y ต่างกัน ทำให้เส้นตรงไม่มีวันตัดกัน`;
    }

    drawCoordinateGraph(a1, b1, c1, a2, b2, c2, statusType, solX, solY);
    renderStepSolver(a1, b1, c1, a2, b2, c2, statusType, Dx, Dy, D);
  }

  function drawCoordinateGraph(a1, b1, c1, a2, b2, c2, statusType, solX, solY) {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const scale = 24; // 24 px = 1 หน่วย (-10 ถึง +10)

    // วาดตารางกริด (Grid)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let gx = -10; gx <= 10; gx++) {
      const px = cx + gx * scale;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke();
    }
    for (let gy = -8; gy <= 8; gy++) {
      const py = cy - gy * scale;
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(w, py); ctx.stroke();
    }

    // แกน X และแกน Y หลัก
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, cy); ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
    ctx.stroke();

    // ตัวเลขบนแกน
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let i = -8; i <= 8; i += 2) {
      if (i !== 0) {
        ctx.fillText(i, cx + i * scale, cy + 12);
        ctx.fillText(i, cx - 12, cy - i * scale + 3);
      }
    }

    // ฟังก์ชันวาดเส้นตรง ax + by = c
    function plotLine(a, b, c, color, dash = []) {
      if (a === 0 && b === 0) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.setLineDash(dash);
      ctx.beginPath();
      if (Math.abs(b) > 0.001) {
        const xMin = -11, xMax = 11;
        const yMin = (c - a * xMin) / b;
        const yMax = (c - a * xMax) / b;
        ctx.moveTo(cx + xMin * scale, cy - yMin * scale);
        ctx.lineTo(cx + xMax * scale, cy - yMax * scale);
      } else {
        const xConst = c / a;
        ctx.moveTo(cx + xConst * scale, 0);
        ctx.lineTo(cx + xConst * scale, h);
      }
      ctx.stroke();
      ctx.restore();
    }

    plotLine(a1, b1, c1, '#38bdf8');
    plotLine(a2, b2, c2, '#fbbf24', statusType === 'coincide' ? [8, 6] : []);

    // วาดจุดตัด (x, y) ถ้าตัดกัน 1 จุด
    if (statusType === 'unique') {
      const px = cx + solX * scale;
      const py = cy - solY * scale;
      if (px >= 0 && px <= w && py >= 0 && py <= h) {
        // เส้นประบอกพิกัด
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.5)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, py); ctx.lineTo(px, cy);
        ctx.moveTo(px, py); ctx.lineTo(cx, py);
        ctx.stroke();
        ctx.setLineDash([]);

        // จุดวงกลมสีเขียว
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#03060c';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(`(${Number(solX.toFixed(2))}, ${Number(solY.toFixed(2))})`, px + 36, py - 10);
      }
    }
  }

  // ==========================================
  // 4. โหมดที่ 2: แสดงวิธีทำทีละขั้น (Elimination vs Substitution)
  // ==========================================
  const solverSysBanner = document.getElementById('solverSysBanner');
  const solverStepsOutput = document.getElementById('solverStepsOutput');
  const btnElimination = document.getElementById('btnElimination');
  const btnSubstitution = document.getElementById('btnSubstitution');

  btnElimination.addEventListener('click', () => {
    solverMode = 'elimination';
    btnElimination.classList.add('primary-action');
    btnSubstitution.classList.remove('primary-action');
    updateSystemAll();
  });

  btnSubstitution.addEventListener('click', () => {
    solverMode = 'substitution';
    btnSubstitution.classList.add('primary-action');
    btnElimination.classList.remove('primary-action');
    updateSystemAll();
  });

  function renderStepSolver(a1, b1, c1, a2, b2, c2, statusType, Dx, Dy, D) {
    const eq1Str = formatLinear2V(a1, b1, c1);
    const eq2Str = formatLinear2V(a2, b2, c2);
    solverSysBanner.innerHTML = `สมการที่ (1): ${eq1Str} &nbsp;&nbsp;|&nbsp;&nbsp; สมการที่ (2): ${eq2Str}`;

    if (statusType !== 'unique') {
      solverStepsOutput.innerHTML = `<div class="step-row"><strong>ผลลัพธ์พิเศษ:</strong><span>${statusType === 'parallel' ? 'สัมประสิทธิ์ของ x และ y เป็นสัดส่วนเดียวกัน แต่ค่าคงที่ต่างกัน (กราฟขนานกัน จึงไม่มีคำตอบ)' : 'สมการทั้งสองสมมูลกัน (กราฟทับกัน จึงมีคำตอบไม่จำกัด)'}</span></div>`;
      return;
    }

    const xAns = formatFrac(Dx, D);
    const yAns = formatFrac(Dy, D);
    let html = '';

    if (solverMode === 'elimination') {
      // กำจัดตัวแปร y
      if (b1 !== 0 && b2 !== 0) {
        const L = lcm(b1, b2);
        const m1 = L / Math.abs(b1);
        const m2 = L / Math.abs(b2);
        const na1 = a1 * m1, nb1 = b1 * m1, nc1 = c1 * m1;
        const na2 = a2 * m2, nb2 = b2 * m2, nc2 = c2 * m2;

        html += `<div class="step-row"><strong>ขั้นที่ 1: ปรับสัมประสิทธิ์หน้า y ให้เท่ากัน (หา ค.ร.น. ของ |${b1}| และ |${b2}| = ${L})</strong><span>นำ ${m1} คูณสมการที่ (1) ได้สมการที่ (3): ${formatLinear2V(na1, nb1, nc1)}<br>นำ ${m2} คูณสมการที่ (2) ได้สมการที่ (4): ${formatLinear2V(na2, nb2, nc2)}</span></div>`;

        const sameSign = (nb1 > 0 && nb2 > 0) || (nb1 < 0 && nb2 < 0);
        const opName = sameSign ? 'นำสมการที่ (3) ลบด้วยสมการที่ (4) เพื่อกำจัด y' : 'นำสมการที่ (3) บวกกับสมการที่ (4) เพื่อกำจัด y';
        const resA = sameSign ? (na1 - na2) : (na1 + na2);
        const resC = sameSign ? (nc1 - nc2) : (nc1 + nc2);

        html += `<div class="step-row"><strong>ขั้นที่ 2: ${opName}</strong><span>จะได้ ${resA}x = ${resC} &nbsp;⇒&nbsp; <strong>x = ${xAns}</strong></span></div>`;
        html += `<div class="step-row"><strong>ขั้นที่ 3: แทนค่า x = ${xAns} ลงในสมการที่ (1) เพื่อหาค่า y</strong><span>${a1}(${xAns}) + ${b1}y = ${c1} &nbsp;⇒&nbsp; <strong>y = ${yAns}</strong></span></div>`;
        html += `<div class="step-row"><strong>สรุปคำตอบของระบบสมการ:</strong><span>คู่อันดับ <strong>(x, y) = (${xAns}, ${yAns})</strong></span></div>`;
      } else {
        html += `<div class="step-row"><strong>ขั้นที่ 1: แก้หาตัวแปรที่ปรากฏตัวเดียวก่อน</strong><span>ได้ <strong>x = ${xAns}</strong> และแทนค่ากลับได้ <strong>y = ${yAns}</strong></span></div>`;
      }
    } else {
      // วิธีแทนค่าตัวแปร (Substitution)
      if (b1 !== 0) {
        html += `<div class="step-row"><strong>ขั้นที่ 1: จัดรูปสมการที่ (1) ให้ y อยู่ในเทอมของ x</strong><span>จาก ${eq1Str} &nbsp;⇒&nbsp; y = (${c1} ${a1 >= 0 ? '− ' + a1 : '+ ' + Math.abs(a1)}x) / ${b1}</span></div>`;
        html += `<div class="step-row"><strong>ขั้นที่ 2: นำนิพจน์ของ y ไปแทนในสมการที่ (2)</strong><span>${a2}x + ${b2}[(${c1} ${a1 >= 0 ? '− ' + a1 : '+ ' + Math.abs(a1)}x) / ${b1}] = ${c2}</span></div>`;
        html += `<div class="step-row"><strong>ขั้นที่ 3: แก้สมการเชิงเส้นตัวแปรเดียวหาค่า x</strong><span>คูณ ${b1} ตลอดทั้งสมการแล้วย้ายข้างจะได้ <strong>x = ${xAns}</strong></span></div>`;
        html += `<div class="step-row"><strong>ขั้นที่ 4: แทนค่า x = ${xAns} กลับลงในสมการขั้นที่ 1</strong><span>จะได้ <strong>y = ${yAns}</strong> &nbsp;⇒&nbsp; คำตอบคือ <strong>(${xAns}, ${yAns})</strong></span></div>`;
      } else {
        html += `<div class="step-row"><strong>ขั้นที่ 1: หาค่า x โดยตรงจากสมการที่ (1)</strong><span>${a1}x = ${c1} &nbsp;⇒&nbsp; <strong>x = ${xAns}</strong> แล้วนำไปแทนในสมการที่ (2) ได้ <strong>y = ${yAns}</strong></span></div>`;
      }
    }

    solverStepsOutput.innerHTML = html;
  }

  [a1In, b1In, c1In, a2In, b2In, c2In].forEach(el => {
    el.addEventListener('input', updateSystemAll);
  });

  // ปุ่ม Preset กราฟ 3 กรณี
  document.getElementById('presetUniqueBtn').addEventListener('click', () => {
    a1In.value = 2; b1In.value = 1; c1In.value = 5;
    a2In.value = 1; b2In.value = -1; c2In.value = 1;
    updateSystemAll();
  });

  document.getElementById('presetParallelBtn').addEventListener('click', () => {
    a1In.value = 2; b1In.value = -1; c1In.value = 4;
    a2In.value = 4; b2In.value = -2; c2In.value = 2;
    updateSystemAll();
  });

  document.getElementById('presetCoincideBtn').addEventListener('click', () => {
    a1In.value = 1; b1In.value = 2; c1In.value = 4;
    a2In.value = 2; b2In.value = 4; c2In.value = 8;
    updateSystemAll();
  });

  document.getElementById('randomSysBtn').addEventListener('click', () => {
    const x = Math.floor(Math.random() * 9) - 4;
    const y = Math.floor(Math.random() * 9) - 4;
    const a1 = Math.floor(Math.random() * 3) + 1;
    const b1 = Math.random() > 0.5 ? 1 : -1;
    const a2 = Math.floor(Math.random() * 3) + 1;
    const b2 = b1 === 1 ? -2 : 2;
    a1In.value = a1; b1In.value = b1; c1In.value = a1 * x + b1 * y;
    a2In.value = a2; b2In.value = b2; c2In.value = a2 * x + b2 * y;
    updateSystemAll();
  });

  // ==========================================
  // 5. โหมดที่ 3: แบบฝึกหัดและโจทย์ปัญหา 4 ระดับ
  // ==========================================
  const practiceLevelSelect = document.getElementById('practiceLevelSelect');
  const sysProbPrompt = document.getElementById('sysProbPrompt');
  const ansXInput = document.getElementById('ansXInput');
  const ansYInput = document.getElementById('ansYInput');
  const sysPracticeFeedback = document.getElementById('sysPracticeFeedback');

  let currentSysProb = { prompt: '', x: 0, y: 0, steps: '' };

  function generateSysPractice() {
    const lvl = practiceLevelSelect.value;
    ansXInput.value = '';
    ansYInput.value = '';
    sysPracticeFeedback.classList.add('hidden');

    if (lvl === '1') {
      const x = Math.floor(Math.random() * 9) - 3;
      const y = Math.floor(Math.random() * 9) - 3;
      const a1 = Math.floor(Math.random() * 3) + 2;
      const a2 = Math.floor(Math.random() * 3) + 1;
      const c1 = a1 * x + y;
      const c2 = a2 * x - y;
      currentSysProb = {
        prompt: `จงแก้ระบบสมการ:<br><strong>(1)</strong> &nbsp; <code>${formatLinear2V(a1, 1, c1)}</code><br><strong>(2)</strong> &nbsp; <code>${formatLinear2V(a2, -1, c2)}</code>`,
        x, y,
        steps: `1) นำสมการ (1) + (2) เพื่อกำจัด y: (${a1 + a2})x = ${c1 + c2} &nbsp;⇒&nbsp; <strong>x = ${x}</strong><br>2) แทน x = ${x} ใน (1): ${a1}(${x}) + y = ${c1} &nbsp;⇒&nbsp; <strong>y = ${y}</strong>`
      };
    } else if (lvl === '2') {
      const x = Math.floor(Math.random() * 7) - 2;
      const y = Math.floor(Math.random() * 7) - 2;
      const c1 = 3 * x + 2 * y;
      const c2 = 2 * x - 3 * y;
      currentSysProb = {
        prompt: `จงแก้ระบบสมการ (คูณปรับสัมประสิทธิ์):<br><strong>(1)</strong> &nbsp; <code>3x + 2y = ${c1}</code><br><strong>(2)</strong> &nbsp; <code>2x − 3y = ${c2}</code>`,
        x, y,
        steps: `1) นำ 3 คูณสมการ (1) ได้: 9x + 6y = ${3 * c1}<br>2) นำ 2 คูณสมการ (2) ได้: 4x − 6y = ${2 * c2}<br>3) นำทั้งสองสมการบวกกัน: 13x = ${3 * c1 + 2 * c2} &nbsp;⇒&nbsp; <strong>x = ${x}</strong> และแทนค่ากลับได้ <strong>y = ${y}</strong>`
      };
    } else if (lvl === '3') {
      // ระบบสมการเศษส่วน
      const x = 6;
      const y = 4;
      // (1) x/2 + y/4 = 4   (คูณ 4 -> 2x + y = 16)
      // (2) x/3 - y/2 = 0   (คูณ 6 -> 2x - 3y = 0)
      currentSysProb = {
        prompt: `จงแก้ระบบสมการเศษส่วน:<br><strong>(1)</strong> &nbsp; <code>x/2 + y/4 = 4</code><br><strong>(2)</strong> &nbsp; <code>x/3 − y/2 = 0</code>`,
        x, y,
        steps: `1) นำ 4 คูณสมการ (1) ได้สมการ (3): 2x + y = 16<br>2) นำ 6 คูณสมการ (2) ได้สมการ (4): 2x − 3y = 0<br>3) นำ (3) − (4): 4y = 16 &nbsp;⇒&nbsp; <strong>y = 4</strong> และแทนค่ากลับได้ <strong>x = 6</strong>`
      };
    } else {
      // โจทย์ปัญหาประยุกต์
      const scenarios = [
        {
          prompt: `<strong>โจทย์ปัญหานับจำนวนสัตว์:</strong> ในฟาร์มแห่งหนึ่งมีไก่ (<strong>x</strong> ตัว) และหมู (<strong>y</strong> ตัว) นับหัวรวมกันได้ <strong>35 หัว</strong> แต่นับขารวมกันได้ <strong>94 ขา</strong> จงหาจำนวนไก่ (x) และจำนวนหมู (y)`,
          x: 23, y: 12,
          steps: `1) ตั้งสมการจำนวนหัว: x + y = 35<br>2) ตั้งสมการจำนวนขา: 2x + 4y = 94 (หาร 2 ตลอดได้ x + 2y = 47)<br>3) นำสมการลบกัน: y = 47 − 35 = <strong>12 ตัว (หมู)</strong> และ <strong>x = 23 ตัว (ไก่)</strong>`
        },
        {
          prompt: `<strong>โจทย์ปัญหาทวนน้ำ-ตามน้ำ:</strong> เรือลำหนึ่งพายตามน้ำระยะทาง <strong>24 กม.</strong> ใช้เวลา <strong>2 ชั่วโมง</strong> แต่พายทวนน้ำระยะทางเท่าเดิมใช้เวลา <strong>3 ชั่วโมง</strong> จงหาอัตราเร็วพายเรือในน้ำนิ่ง (<strong>x</strong> กม./ชม.) และอัตราเร็วกระแสน้ำ (<strong>y</strong> กม./ชม.)`,
          x: 10, y: 2,
          steps: `1) อัตราเร็วตามน้ำ: x + y = 24 ÷ 2 = 12<br>2) อัตราเร็วทวนน้ำ: x − y = 24 ÷ 3 = 8<br>3) นำสมการบวกกัน: 2x = 20 &nbsp;⇒&nbsp; <strong>x = 10 กม./ชม.</strong> และ <strong>y = 2 กม./ชม.</strong>`
        }
      ];
      const pick = scenarios[Math.floor(Math.random() * scenarios.length)];
      currentSysProb = pick;
    }

    sysProbPrompt.innerHTML = currentSysProb.prompt;
  }

  document.getElementById('newSysProbBtn').addEventListener('click', generateSysPractice);
  practiceLevelSelect.addEventListener('change', generateSysPractice);

  document.getElementById('checkSysAnsBtn').addEventListener('click', () => {
    const ux = parseFloat(ansXInput.value);
    const uy = parseFloat(ansYInput.value);
    sysPracticeFeedback.classList.remove('hidden');

    if (isNaN(ux) || isNaN(uy)) {
      sysPracticeFeedback.innerHTML = '⚠ กรุณากรอกทั้งค่า x และค่า y ให้ครบถ้วนก่อนตรวจคำตอบ';
      return;
    }

    if (Math.abs(ux - currentSysProb.x) < 0.01 && Math.abs(uy - currentSysProb.y) < 0.01) {
      sysPracticeFeedback.innerHTML = `🎉 <strong>ถูกต้อง! คำตอบคือ (x, y) = (${currentSysProb.x}, ${currentSysProb.y})</strong><br>${currentSysProb.steps}`;
    } else {
      sysPracticeFeedback.innerHTML = `❌ <strong>ยังไม่ถูกต้อง</strong> (คำตอบของคุณคือ (${ux}, ${uy})) ลองตรวจสอบการคูณสัมประสิทธิ์อีกครั้ง หรือกดปุ่ม "ดูเฉลยวิธีทำละเอียด"`;
    }
  });

  document.getElementById('showSysHintBtn').addEventListener('click', () => {
    sysPracticeFeedback.classList.remove('hidden');
    sysPracticeFeedback.innerHTML = `<strong>เฉลยวิธีทำละเอียด:</strong><br>${currentSysProb.steps}`;
  });

  // เริ่มต้นทำงาน
  updateSystemAll();
  generateSysPractice();
});
