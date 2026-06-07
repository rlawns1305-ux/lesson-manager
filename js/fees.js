/* ════════════════════════════════════════════
   fees.js — 회비 관리
   ════════════════════════════════════════════ */
'use strict';

let feeYM = nowYM();
let _fModal = null;

function renderFees() {
  const ym     = feeYM;
  const am     = activeMembers();
  const fd     = DB.fees[ym] || {};
  const paid   = am.filter(m => fd[m.id]?.paid);
  const unpaid = am.filter(m => !fd[m.id]?.paid);
  const total  = paid.reduce((s, m) => s + (fd[m.id]?.amount || DB.settings.lessonFee || 0), 0);
  const pct    = am.length ? Math.round(paid.length / am.length * 100) : 0;

  document.getElementById('fees-body').innerHTML = `
    <!-- 월 선택기 -->
    <div class="d-flex align-items-center gap-3 mb-4">
      <div class="ms">
        <button class="btn btn-sm btn-light" onclick="feeYM=shiftYM(feeYM,-1);renderFees()"><i class="bi bi-chevron-left"></i></button>
        <span class="md">${fmtYM(ym)}</span>
        <button class="btn btn-sm btn-light" onclick="feeYM=shiftYM(feeYM,1);renderFees()"><i class="bi bi-chevron-right"></i></button>
      </div>
      <button class="btn btn-sm btn-outline-primary" onclick="feeYM=nowYM();renderFees()">이번 달</button>
    </div>

    <!-- 요약 카드 -->
    <div class="row g-3 mb-4">
      <div class="col-md-4">
        <div class="sc" style="border-left:4px solid #22c55e">
          <div class="lbl">납부 완료</div>
          <div class="val text-success">${paid.length}<small style="font-size:1rem">명</small></div>
          <div class="sub">수납액 ${total.toLocaleString()}원</div>
          <div class="mini-prog"><div class="mini-prog-fill" style="width:${pct}%;background:#22c55e"></div></div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="sc" style="border-left:4px solid #ef4444">
          <div class="lbl">미납</div>
          <div class="val text-danger">${unpaid.length}<small style="font-size:1rem">명</small></div>
          <div class="sub">미수액 ${(unpaid.length * (DB.settings.lessonFee || 50000)).toLocaleString()}원</div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="sc" style="border-left:4px solid #3b82f6">
          <div class="lbl">납부율</div>
          <div class="val text-primary">${pct}<small style="font-size:1rem">%</small></div>
          <div class="sub">레슨비 ${(DB.settings.lessonFee || 50000).toLocaleString()}원/월</div>
        </div>
      </div>
    </div>

    <!-- 납부 현황 테이블 -->
    <div class="card">
      <div class="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
        <span><i class="bi bi-cash-stack me-2"></i>${fmtYM(ym)} 회비 납부 현황</span>
        <div class="d-flex gap-2">
          <button class="excel-btn" onclick="exportFeesExcel()">
            <i class="bi bi-file-earmark-excel"></i> Excel 저장
          </button>
          <button class="btn btn-sm btn-outline-success" onclick="markAllPaid('${ym}')">
            <i class="bi bi-check-all me-1"></i>전체 납부처리
          </button>
        </div>
      </div>
      <div class="table-responsive">
        <table class="table table-hover mb-0">
          <thead>
            <tr>
              <th>이름</th><th>전화번호</th>
              <th class="text-center">납부상태</th>
              <th class="text-center">금액</th>
              <th class="text-center">납부일</th>
              <th>메모</th>
              <th class="text-center">상세</th>
            </tr>
          </thead>
          <tbody>
            ${!am.length
              ? '<tr><td colspan="7" class="text-center text-muted py-4">활성 회원이 없습니다</td></tr>'
              : am.map(m => {
                  const f = fd[m.id];
                  return `
                    <tr class="${f?.paid ? '' : 'table-danger bg-opacity-25'}">
                      <td><strong>${esc(m.name)}</strong></td>
                      <td><a href="tel:${m.phone}" class="text-decoration-none text-dark">${esc(m.phone)}</a></td>
                      <td class="text-center">
                        <span class="fee-bdg ${f?.paid ? 'paid' : 'unpaid'}" onclick="togglePaid('${m.id}','${ym}')">
                          ${f?.paid ? '✓ 납부완료' : '✗ 미납'}
                        </span>
                      </td>
                      <td class="text-center">${f?.amount ? f.amount.toLocaleString() + '원' : '-'}</td>
                      <td class="text-center">${f?.paidDate ? fmtDate(f.paidDate) : '-'}</td>
                      <td><span class="text-muted small">${esc(f?.memo || '')}</span></td>
                      <td class="text-center">
                        <button class="btn btn-sm btn-outline-primary" onclick="openFeeModal('${m.id}','${ym}')">
                          <i class="bi bi-pencil"></i>
                        </button>
                      </td>
                    </tr>`;
                }).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

function togglePaid(mid, ym) {
  if (!DB.fees[ym]) DB.fees[ym] = {};
  const cur = DB.fees[ym][mid];
  DB.fees[ym][mid] = cur?.paid
    ? { ...cur, paid: false, paidDate: '' }
    : { paid: true, amount: DB.settings.lessonFee || 50000, paidDate: today(), memo: cur?.memo || '' };
  saveDB();
  renderFees();
}

function markAllPaid(ym) {
  if (!confirm('모든 활성 회원을 납부 완료 처리하시겠습니까?')) return;
  if (!DB.fees[ym]) DB.fees[ym] = {};
  activeMembers().forEach(m => {
    if (!DB.fees[ym][m.id]?.paid)
      DB.fees[ym][m.id] = { paid: true, amount: DB.settings.lessonFee || 50000, paidDate: today(), memo: '' };
  });
  saveDB();
  toast('전체 납부 처리되었습니다');
  renderFees();
}

function openFeeModal(mid, ym) {
  const m = DB.members.find(x => x.id === mid);
  if (!m) return;
  const f = (DB.fees[ym] || {})[mid];
  document.getElementById('f-mid').value    = mid;
  document.getElementById('f-ym').value     = ym;
  document.getElementById('f-mname').value  = m.name;
  document.getElementById('f-paid').value   = String(f?.paid || false);
  document.getElementById('f-amount').value = f?.amount ?? (DB.settings.lessonFee || 50000);
  document.getElementById('f-date').value   = f?.paidDate || today();
  document.getElementById('f-memo').value   = f?.memo || '';
  if (!_fModal) _fModal = new bootstrap.Modal(document.getElementById('modalFee'));
  _fModal.show();
}

function saveFee() {
  const mid    = document.getElementById('f-mid').value;
  const ym     = document.getElementById('f-ym').value;
  const paid   = document.getElementById('f-paid').value === 'true';
  const amount = parseInt(document.getElementById('f-amount').value) || 0;
  const dt     = document.getElementById('f-date').value;
  const memo   = document.getElementById('f-memo').value.trim();
  if (!DB.fees[ym]) DB.fees[ym] = {};
  DB.fees[ym][mid] = { paid, amount, paidDate: dt, memo };
  saveDB();
  _fModal.hide();
  toast('회비 정보가 저장되었습니다');
  renderFees();
}
