/* ════════════════════════════════════════════
   excel.js — ExcelJS 기반 엑셀 내보내기
   ● 회원명부 (회원명부.xlsx)
   ● 회비내역 (회비내역.xlsx)
   ════════════════════════════════════════════ */
'use strict';

// ─── 공통 스타일 상수 ─────────────────────────
const XL = {
  // 헤더: 진한 파란 배경 + 흰 글씨
  hdr: {
    font:      { bold: true, color: { argb: 'FFFFFFFF' }, size: 11, name: 'Malgun Gothic' },
    fill:      { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } },
    alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
    border:    _border('FF1D4ED8')
  },
  // 서브헤더: 연한 파란 배경
  subHdr: {
    font:      { bold: true, color: { argb: 'FF1E40AF' }, size: 10, name: 'Malgun Gothic' },
    fill:      { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } },
    alignment: { horizontal: 'center', vertical: 'middle' },
    border:    _border('FFB9D1FF')
  },
  // 일반 데이터 (흰 행)
  data: {
    font:      { size: 10, name: 'Malgun Gothic' },
    alignment: { vertical: 'middle' },
    border:    _border('FFE2E8F0')
  },
  // 교대 행 (매우 연한 회색)
  dataAlt: {
    font:      { size: 10, name: 'Malgun Gothic' },
    fill:      { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } },
    alignment: { vertical: 'middle' },
    border:    _border('FFE2E8F0')
  },
  // 납부완료 셀
  paid: {
    font:      { bold: true, color: { argb: 'FF15803D' }, size: 10, name: 'Malgun Gothic' },
    fill:      { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } },
    alignment: { horizontal: 'center', vertical: 'middle' },
    border:    _border('FF86EFAC')
  },
  // 미납 셀
  unpaid: {
    font:      { bold: true, color: { argb: 'FFDC2626' }, size: 10, name: 'Malgun Gothic' },
    fill:      { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } },
    alignment: { horizontal: 'center', vertical: 'middle' },
    border:    _border('FFFCA5A5')
  },
  // 합계 행
  total: {
    font:      { bold: true, color: { argb: 'FF1E293B' }, size: 10, name: 'Malgun Gothic' },
    fill:      { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } },
    alignment: { horizontal: 'center', vertical: 'middle' },
    border:    _border('FF94A3B8')
  }
};

function _border(argb) {
  const s = { style: 'thin', color: { argb } };
  return { top: s, bottom: s, left: s, right: s };
}

function _applyStyle(cell, style) {
  if (style.font)      cell.font      = style.font;
  if (style.fill)      cell.fill      = style.fill;
  if (style.alignment) cell.alignment = style.alignment;
  if (style.border)    cell.border    = style.border;
}

function _checkExcelJS() {
  if (typeof ExcelJS === 'undefined') {
    toast('ExcelJS 라이브러리가 로드되지 않았습니다. 인터넷 연결을 확인해 주세요.', 'danger');
    return false;
  }
  return true;
}

// ═════════════════════════════════════════════
// 1. 회원명부 엑셀
// ═════════════════════════════════════════════
async function exportMembersExcel() {
  if (!_checkExcelJS()) return;

  const wb = new ExcelJS.Workbook();
  wb.creator  = DB.settings.coachName || '레슨관리';
  wb.created  = new Date();

  // ── 시트 1: 전체 회원명부 ──────────────────
  const ws = wb.addWorksheet('회원명부', {
    views: [{ state: 'frozen', ySplit: 3 }]
  });

  ws.columns = [
    { key: 'no',    width: 6  },
    { key: 'name',  width: 14 },
    { key: 'phone', width: 18 },
    { key: 'join',  width: 12 },
    { key: 'status',width: 10 },
    { key: 'memo',  width: 28 }
  ];

  // 타이틀 행 (1행)
  ws.mergeCells('A1:F1');
  const titleCell = ws.getCell('A1');
  titleCell.value = `🏸 배드민턴 레슨 회원명부 (${new Date().toLocaleDateString('ko-KR')})`;
  titleCell.font      = { bold: true, size: 14, name: 'Malgun Gothic', color: { argb: 'FF1E293B' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  titleCell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
  ws.getRow(1).height = 32;

  // 정보 행 (2행)
  ws.mergeCells('A2:F2');
  const infoCell = ws.getCell('A2');
  infoCell.value = `코치: ${DB.settings.coachName || '-'}  |  장소: ${DB.settings.lessonPlace || '-'}  |  시간: ${DB.settings.lessonTime || '-'}  |  레슨비: ${(DB.settings.lessonFee || 50000).toLocaleString()}원/월`;
  infoCell.font      = { size: 9, name: 'Malgun Gothic', color: { argb: 'FF475569' }, italic: true };
  infoCell.alignment = { horizontal: 'center', vertical: 'middle' };
  infoCell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  ws.getRow(2).height = 18;

  // 헤더 행 (3행)
  const headers = ['번호', '이름', '전화번호', '등록월', '상태', '메모'];
  headers.forEach((h, ci) => {
    const cell = ws.getRow(3).getCell(ci + 1);
    cell.value = h;
    _applyStyle(cell, XL.hdr);
  });
  ws.getRow(3).height = 24;

  // 데이터 행 (4행~)
  const members = DB.members;
  members.forEach((m, idx) => {
    const row     = ws.addRow([
      idx + 1,
      m.name,
      m.phone,
      m.joinDate ? fmtYM(m.joinDate) : '-',
      m.active !== false ? '활성' : '비활성',
      m.memo || ''
    ]);
    row.height = 20;
    const style = idx % 2 === 0 ? XL.data : XL.dataAlt;
    row.eachCell((cell, ci) => {
      _applyStyle(cell, style);
      if (ci === 1) cell.alignment = { horizontal: 'center', vertical: 'middle' };
      if (ci === 3) cell.alignment = { horizontal: 'center', vertical: 'middle' };
      if (ci === 5) {
        cell.font = {
          ...style.font,
          bold: true,
          color: { argb: m.active !== false ? 'FF15803D' : 'FF64748B' }
        };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        if (m.active !== false) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
        }
      }
    });
  });

  // 합계 행
  const totalRow = ws.addRow(['', `총 ${members.length}명`, '', '', `활성 ${activeMembers().length}명`, '']);
  totalRow.height = 22;
  totalRow.eachCell(cell => _applyStyle(cell, XL.total));
  ws.mergeCells(`A${totalRow.number}:A${totalRow.number}`);

  // ── 시트 2: 활성 회원만 ───────────────────
  const ws2 = wb.addWorksheet('활성 회원', {
    views: [{ state: 'frozen', ySplit: 2 }]
  });
  ws2.columns = ws.columns.map(c => ({ ...c }));
  ws2.mergeCells('A1:F1');
  const t2 = ws2.getCell('A1');
  t2.value = `활성 회원 목록 (${activeMembers().length}명)`;
  t2.font      = { bold: true, size: 12, name: 'Malgun Gothic', color: { argb: 'FFFFFFFF' } };
  t2.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
  t2.alignment = { horizontal: 'center', vertical: 'middle' };
  ws2.getRow(1).height = 26;
  headers.forEach((h, ci) => {
    const cell = ws2.getRow(2).getCell(ci + 1);
    cell.value = h;
    _applyStyle(cell, XL.subHdr);
  });
  ws2.getRow(2).height = 22;
  activeMembers().forEach((m, idx) => {
    const row = ws2.addRow([idx + 1, m.name, m.phone, m.joinDate ? fmtYM(m.joinDate) : '-', '활성', m.memo || '']);
    row.height = 20;
    row.eachCell((cell, ci) => {
      _applyStyle(cell, idx % 2 === 0 ? XL.data : XL.dataAlt);
      if ([1, 4, 5].includes(ci)) cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });
  });

  await _saveWorkbook(wb, `회원명부_${today()}.xlsx`);
  toast('회원명부 엑셀이 저장되었습니다 ✅');
}

// ═════════════════════════════════════════════
// 2. 회비내역 엑셀
// ═════════════════════════════════════════════
async function exportFeesExcel() {
  if (!_checkExcelJS()) return;

  const am = activeMembers();
  if (!am.length) { toast('활성 회원이 없습니다', 'warning'); return; }

  const wb = new ExcelJS.Workbook();
  wb.creator = DB.settings.coachName || '레슨관리';
  wb.created = new Date();

  // 최근 6개월 구하기
  const months = [];
  let cur = nowYM();
  for (let i = 0; i < 6; i++) {
    months.unshift(cur);
    cur = shiftYM(cur, -1);
  }

  // ── 시트 1: 월별 납부 현황 ────────────────
  const ws = wb.addWorksheet('월별 납부 현황', {
    views: [{ state: 'frozen', xSplit: 2, ySplit: 3 }]
  });

  // 열 설정: 번호, 이름, [월 * 6], 납부횟수, 납부율, 납부금액합계
  ws.columns = [
    { key: 'no',   width: 6  },
    { key: 'name', width: 14 },
    ...months.map(m => ({ key: m, width: 12 })),
    { key: 'cnt',  width: 10 },
    { key: 'rate', width: 10 },
    { key: 'total',width: 14 }
  ];

  // 타이틀 (1행)
  const colCount = 2 + months.length + 3;
  ws.mergeCells(1, 1, 1, colCount);
  const tc = ws.getCell('A1');
  tc.value = `🏸 배드민턴 레슨 월별 회비 납부 현황 (레슨비: ${(DB.settings.lessonFee || 50000).toLocaleString()}원/월)`;
  tc.font      = { bold: true, size: 13, name: 'Malgun Gothic', color: { argb: 'FF1E293B' } };
  tc.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
  tc.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 30;

  // 정보 (2행)
  ws.mergeCells(2, 1, 2, colCount);
  const ic = ws.getCell('A2');
  ic.value = `조회 기간: ${fmtYM(months[0])} ~ ${fmtYM(months[months.length - 1])}  |  총 ${am.length}명  |  생성일: ${new Date().toLocaleDateString('ko-KR')}`;
  ic.font      = { size: 9, name: 'Malgun Gothic', italic: true, color: { argb: 'FF64748B' } };
  ic.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(2).height = 16;

  // 헤더 (3행)
  const hdrRow = ws.getRow(3);
  const hdrVals = ['번호', '이름', ...months.map(m => fmtYM(m)), '납부횟수', '납부율', '납부금액'];
  hdrVals.forEach((v, ci) => {
    const cell = hdrRow.getCell(ci + 1);
    cell.value = v;
    _applyStyle(cell, XL.hdr);
  });
  hdrRow.height = 26;

  // 데이터 행 (4행~)
  am.forEach((m, idx) => {
    const row = ws.addRow({});
    row.height = 22;
    const baseStyle = idx % 2 === 0 ? XL.data : XL.dataAlt;

    // 번호
    const noCell = row.getCell(1);
    noCell.value = idx + 1;
    _applyStyle(noCell, baseStyle);
    noCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // 이름
    const nameCell = row.getCell(2);
    nameCell.value = m.name;
    _applyStyle(nameCell, { ...baseStyle, font: { ...baseStyle.font, bold: true } });

    // 월별 납부 상태
    let paidCnt = 0;
    let paidTotal = 0;
    months.forEach((ym, mi) => {
      const fd  = (DB.fees[ym] || {})[m.id];
      const isPaid = fd?.paid;
      const cell   = row.getCell(3 + mi);
      cell.value   = isPaid ? '✓ 납부' : '✗ 미납';
      _applyStyle(cell, isPaid ? XL.paid : XL.unpaid);
      if (isPaid) {
        paidCnt++;
        paidTotal += fd?.amount || DB.settings.lessonFee || 0;
      }
    });

    // 납부횟수
    const cntCell = row.getCell(3 + months.length);
    cntCell.value = `${paidCnt}/${months.length}회`;
    _applyStyle(cntCell, baseStyle);
    cntCell.alignment = { horizontal: 'center', vertical: 'middle' };
    cntCell.font = { ...baseStyle.font, bold: true, color: { argb: paidCnt === months.length ? 'FF15803D' : paidCnt === 0 ? 'FFDC2626' : 'FF1E293B' } };

    // 납부율
    const rateCell = row.getCell(4 + months.length);
    const rt = months.length ? Math.round(paidCnt / months.length * 100) : 0;
    rateCell.value = `${rt}%`;
    _applyStyle(rateCell, baseStyle);
    rateCell.alignment = { horizontal: 'center', vertical: 'middle' };
    rateCell.font = { ...baseStyle.font, bold: true, color: { argb: rt >= 80 ? 'FF15803D' : rt >= 50 ? 'FFB45309' : 'FFDC2626' } };

    // 납부금액 합계
    const totalCell = row.getCell(5 + months.length);
    totalCell.value = paidTotal;
    totalCell.numFmt = '#,##0"원"';
    _applyStyle(totalCell, baseStyle);
    totalCell.alignment = { horizontal: 'right', vertical: 'middle' };
    totalCell.font = { ...baseStyle.font, bold: true };
  });

  // 합계 행
  const sumRow = ws.addRow({});
  sumRow.height = 24;
  const s1 = sumRow.getCell(1);
  s1.value = '';
  _applyStyle(s1, XL.total);
  const s2 = sumRow.getCell(2);
  s2.value = '합계';
  _applyStyle(s2, { ...XL.total, alignment: { horizontal: 'center', vertical: 'middle' } });

  months.forEach((ym, mi) => {
    const fd = DB.fees[ym] || {};
    const paidThisMonth = am.filter(m => fd[m.id]?.paid).length;
    const cell = sumRow.getCell(3 + mi);
    cell.value = `${paidThisMonth}/${am.length}명`;
    _applyStyle(cell, XL.total);
    cell.font = { ...XL.total.font, color: { argb: paidThisMonth === am.length ? 'FF15803D' : 'FFDC2626' } };
  });

  // 합계 행 나머지 셀
  [3 + months.length, 4 + months.length, 5 + months.length].forEach(ci => {
    _applyStyle(sumRow.getCell(ci), XL.total);
  });

  // ── 시트 2: 이번 달 상세 ──────────────────
  const thisYM = nowYM();
  const ws2 = wb.addWorksheet(`${fmtYM(thisYM)} 상세`);
  ws2.columns = [
    { key: 'no',     width: 6  },
    { key: 'name',   width: 14 },
    { key: 'phone',  width: 18 },
    { key: 'status', width: 12 },
    { key: 'amount', width: 14 },
    { key: 'date',   width: 16 },
    { key: 'memo',   width: 24 }
  ];

  ws2.mergeCells('A1:G1');
  const t2 = ws2.getCell('A1');
  t2.value = `${fmtYM(thisYM)} 회비 납부 현황`;
  t2.font      = { bold: true, size: 13, name: 'Malgun Gothic', color: { argb: 'FFFFFFFF' } };
  t2.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
  t2.alignment = { horizontal: 'center', vertical: 'middle' };
  ws2.getRow(1).height = 28;

  const h2Vals = ['번호', '이름', '전화번호', '납부상태', '납부금액', '납부일', '메모'];
  h2Vals.forEach((v, ci) => {
    const cell = ws2.getRow(2).getCell(ci + 1);
    cell.value = v;
    _applyStyle(cell, XL.hdr);
  });
  ws2.getRow(2).height = 24;

  const fd2 = DB.fees[thisYM] || {};
  am.forEach((m, idx) => {
    const f = fd2[m.id];
    const row = ws2.addRow([
      idx + 1,
      m.name,
      m.phone,
      f?.paid ? '✓ 납부완료' : '✗ 미납',
      f?.amount || '',
      f?.paidDate ? f.paidDate : '',
      f?.memo || ''
    ]);
    row.height = 22;
    const base = idx % 2 === 0 ? XL.data : XL.dataAlt;
    row.eachCell((cell, ci) => {
      _applyStyle(cell, base);
      if (ci === 1) cell.alignment = { horizontal: 'center', vertical: 'middle' };
      if (ci === 4) {
        _applyStyle(cell, f?.paid ? XL.paid : XL.unpaid);
      }
      if (ci === 5 && f?.amount) {
        cell.numFmt = '#,##0"원"';
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
      }
    });
  });

  await _saveWorkbook(wb, `회비내역_${today()}.xlsx`);
  toast('회비내역 엑셀이 저장되었습니다 ✅');
}

// ─── 파일 저장 ────────────────────────────────
async function _saveWorkbook(wb, filename) {
  const buf  = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
}
