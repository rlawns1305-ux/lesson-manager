/* ============================================
   dashboard.js -- Dashboard
   ============================================ */
'use strict';

let dashYM = nowYM();

function renderDash() {
  const ym      = dashYM;
  const am      = activeMembers();
  const ld      = DB.lessons[ym] || { dates: [], attendance: {} };
  const dates   = [...(ld.dates || [])].sort();
  const fd      = DB.fees[ym] || {};
  const paid    = am.filter(m => fd[m.id]?.paid);
  const unpaid  = am.filter(m => !fd[m.id]?.paid);
  const td      = today();
  const nxt     = dates.filter(d => d >= td)[0] || null;
  const totalAmt = paid.reduce((s, m) => s + (fd[m.id]?.amount || DB.settings.lessonFee || 0), 0);
  const pct      = am.length ? Math.round(paid.length / am.length * 100) : 0;

  const todayEl = document.getElementById('today-str');
  if (todayEl) {
    todayEl.textContent = new Date().toLocaleDateString('ko-KR', {
      year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
    });
  }

  document.getElementById('dash-body').innerHTML = `
    <!-- 월 선택기 -->
    <div class="d-flex align-items-center gap-3 mb-4">
      <div class="ms">
        <button class="btn btn-sm btn-light" onclick="dashYM=shiftYM(dashYM,-1);renderDash()"><i class="bi bi-chevron-left"></i></button>
        <span class="md">${fmtYM(ym)}</span>
        <button class="btn btn-sm btn-light" onclick="dashYM=shiftYM(dashYM,1);renderDash()"><i class="bi bi-chevron-right"></i></button>
      </div>
      <button class="btn btn-sm btn-outline-primary" onclick="dashYM=nowYM();renderDash()">이번 달</button>
    </div>

    <!-- 통계 카드 (클릭 시 해당 탭으로 이동) -->
    <div class="row g-3 mb-4">
      <div class="col-6 col-md-3">
        <div class="sc clickable" onclick="nav('members')" style="border-left:4px solid #3b82f6" title="회원 관리로 이동">
          <div class="lbl">활성 회원</div>
          <div class="val text-primary">${am.length}<small style="font-size:1rem">명</small></div>
          <div class="sub">전체 ${DB.members.length}명</div>
          <div class="goto">→ 회원 관리</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="sc clickable" onclick="nav('lessons',{ym:'${ym}'})" style="border-left:4px solid #22c55e" title="레슨 일정으로 이동">
          <div class="lbl">이번 달 레슨</div>
          <div class="val text-success">${dates.length}<small style="font-size:1rem">회</small></div>
          <div class="sub">${dates.length ? fmtDate(dates[0]).replace('(','').replace(')','') + ' ~' : '일정 없음'}</div>
          <div class="goto">→ 레슨 일정</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="sc clickable" onclick="nav('fees',{ym:'${ym}'})" style="border-left:4px solid #f59e0b" title="회비 관리로 이동">
          <div class="lbl">납부 현황</div>
          <div class="val" style="color:#d97706">${paid.length}<small style="font-size:1rem">명</small></div>
          <div class="sub">미납 ${unpaid.length}명 · 수납 ${totalAmt.toLocaleString()}원</div>
          <div class="mini-prog"><div class="mini-prog-fill" style="width:${pct}%;background:#f59e0b"></div></div>
          <div class="goto">→ 회비 관리</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="sc clickable" onclick="nav('lessons',{ym:'${ym}'})" style="border-left:4px solid ${nxt ? '#8b5cf6' : '#94a3b8'}" title="레슨 일정으로 이동">
          <div class="lbl">다음 레슨</div>
          <div class="val" style="font-size:1.35rem;color:${nxt ? '#7c3aed' : '#94a3b8'}">
            ${nxt ? `${parseInt(nxt.split('-')[2])}일 (${dayChar(nxt)})` : '없음'}
          </div>
          <div class="sub">${nxt ? fmtDate(nxt) : '레슨 일정을 추가해 주세요'}</div>
          <div class="goto">→ 레슨 일정</div>
        </div>
      </div>
    </div>

    <!-- 미납 회원 + 레슨 일정 -->
    <div class="row g-3">
      <div class="col-md-6">
        <div class="card h-100">
          <div class="card-header d-flex justify-content-between align-items-center">
            <span><i class="bi bi-exclamation-triangle text-warning me-2"></i>미납 회원</span>
            <div class="d-flex align-items-center gap-2">
              <span class="badge bg-danger">${unpaid.length}명</span>
              <button class="btn btn-sm btn-outline-warning py-0 px-2" style="font-size:.75rem"
                onclick="nav('fees',{ym:'${ym}'})">바로가기 →</button>
            </div>
          </div>
          <div class="card-body p-0">
            ${unpaid.length === 0
              ? '<div class="p-4 text-center text-muted"><i class="bi bi-check-circle text-success d-block mb-2" style="font-size:2rem"></i>모든 회원 납부 완료!</div>'
              : `<table class="table table-sm mb-0">
                   <thead><tr><th>이름</th><th>전화번호</th><th></th></tr></thead>
                   <tbody>
                     ${unpaid.map(m => `
                       <tr style="cursor:pointer" onclick="nav('fees',{ym:'${ym}'})">
                         <td><strong>${esc(m.name)}</strong></td>
                         <td><a href="tel:${m.phone}" class="text-decoration-none" onclick="event.stopPropagation()">${esc(m.phone)}</a></td>
                         <td>
                           <button class="btn btn-sm btn-outline-success py-0 px-2" style="font-size:.75rem"
                             onclick="event.stopPropagation();quickPaid('${m.id}','${ym}')">납부처리</button>
                         </td>
                       </tr>`).join('')}
                   </tbody>
                 </table>`}
          </div>
        </div>
      </div>

      <div class="col-md-6">
        <div class="card h-100">
          <div class="card-header d-flex justify-content-between align-items-center">
            <span><i class="bi bi-calendar-check text-primary me-2"></i>${fmtYM(ym)} 레슨 일정</span>
            <button class="btn btn-sm btn-outline-primary py-0 px-2" style="font-size:.75rem"
              onclick="nav('lessons',{ym:'${ym}'})">일정 관리 →</button>
          </div>
          <div class="card-body">
            ${dates.length === 0
              ? `<div class="text-center text-muted py-3">
                   <i class="bi bi-calendar-x d-block mb-2" style="font-size:1.8rem"></i>
                   레슨 일정 없음<br>
                   <small><span class="text-primary" style="cursor:pointer"
                     onclick="nav('lessons',{ym:'${ym}'})">레슨 일정에서 추가하세요 →</span></small>
                 </div>`
              : `<div class="d-flex flex-wrap gap-2">
                   ${dates.map(d => `
                     <span class="badge fs-6 p-2 ${d < td ? 'bg-secondary' : d === td ? 'bg-warning text-dark' : 'bg-primary'}"
                           style="cursor:pointer" onclick="nav('lessons',{ym:'${ym}'})">
                       ${parseInt(d.split('-')[2])}일 (${dayChar(d)})
                     </span>`).join('')}
                 </div>`}
          </div>
        </div>
      </div>
    </div>`;
}

function quickPaid(mid, ym) {
  if (!DB.fees[ym]) DB.fees[ym] = {};
  DB.fees[ym][mid] = {
    paid: true,
    amount: DB.settings.lessonFee || 50000,
    paidDate: today(),
    memo: ''
  };
  saveDB();
  toast('납부 처리되었습니다!');
  renderDash();
}
