/* ════════════════════════════════════════════
   lessons.js — 레슨 일정 + 이벤트 관리
   ════════════════════════════════════════════ */
'use strict';

let lesYM    = nowYM();
let _attDate = '';
let _attYM   = '';
let _selDate = '';  // 날짜 상세 모달용
let _selYM   = '';

let _attModal  = null;
let _dateModal = null;

// ─── 메인 렌더 ──────────────────────────────
function renderLessons() {
  const ym  = lesYM;
  const ld  = DB.lessons[ym] || { dates: [], attendance: {} };
  const dates = [...(ld.dates || [])].sort();
  const am  = activeMembers();

  document.getElementById('lessons-body').innerHTML = `
    <!-- 월 선택기 -->
    <div class="d-flex align-items-center gap-3 mb-4">
      <div class="ms">
        <button class="btn btn-sm btn-light" onclick="lesYM=shiftYM(lesYM,-1);renderLessons()"><i class="bi bi-chevron-left"></i></button>
        <span class="md">${fmtYM(ym)}</span>
        <button class="btn btn-sm btn-light" onclick="lesYM=shiftYM(lesYM,1);renderLessons()"><i class="bi bi-chevron-right"></i></button>
      </div>
      <button class="btn btn-sm btn-outline-primary" onclick="lesYM=nowYM();renderLessons()">이번 달</button>
    </div>

    <!-- 범례 -->
    <div class="d-flex flex-wrap gap-3 mb-3 align-items-center small text-muted">
      <span><span class="badge bg-primary me-1">●</span>레슨일</span>
      <span><span class="cal-dot coach d-inline-block me-1" style="width:10px;height:10px;border-radius:50%;vertical-align:middle"></span>코치 개인일정</span>
      <span><span class="cal-dot gym d-inline-block me-1" style="width:10px;height:10px;border-radius:50%;vertical-align:middle"></span>체육관 예약불가</span>
      <span><span class="cal-dot other d-inline-block me-1" style="width:10px;height:10px;border-radius:50%;vertical-align:middle"></span>기타 (행사/제한)</span>
      <span class="ms-auto text-primary fw-semibold"><i class="bi bi-hand-index me-1"></i>날짜 클릭 → 상세 관리</span>
    </div>

    <div class="row g-3">
      <!-- 달력 -->
      <div class="col-md-5">
        <div class="card">
          <div class="card-header"><i class="bi bi-calendar3 me-2"></i>${fmtYM(ym)} 달력</div>
          <div class="card-body p-2">${_buildCal(ym, dates)}</div>
        </div>
      </div>

      <!-- 레슨 날짜 목록 -->
      <div class="col-md-7">
        <div class="card mb-3">
          <div class="card-header d-flex justify-content-between align-items-center">
            <span><i class="bi bi-list-check me-2"></i>레슨 날짜 <span class="badge bg-primary ms-1">${dates.length}회</span></span>
            <button class="btn btn-sm btn-outline-danger" onclick="clearDates('${ym}')" ${!dates.length ? 'disabled' : ''}>
              <i class="bi bi-trash me-1"></i>전체 삭제
            </button>
          </div>
          <div class="card-body">
            ${!dates.length
              ? '<div class="text-center text-muted">달력에서 날짜를 클릭해 레슨일을 추가하세요</div>'
              : `<div class="row g-2">${dates.map(d => _dateCard(d, ym)).join('')}</div>`}
          </div>
        </div>

        <!-- 출석 현황 -->
        ${dates.length && am.length ? _attTable(ym, dates, am) : ''}
      </div>
    </div>`;
}

// ─── 달력 빌드 ──────────────────────────────
function _buildCal(ym, selDates) {
  const [y, m] = ym.split('-').map(Number);
  const firstDay  = new Date(y, m - 1, 1).getDay();
  const daysInMon = new Date(y, m, 0).getDate();
  const td = today();
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];

  let h = '<div class="cal-grid">';
  dayNames.forEach(d => h += `<div class="cal-hdr">${d}</div>`);
  for (let i = 0; i < firstDay; i++) h += '<div class="cal-day empty"></div>';

  for (let day = 1; day <= daysInMon; day++) {
    const ds  = `${ym}-${pad(day)}`;
    const dow = new Date(ds + 'T00:00:00').getDay();
    const isLesson  = selDates.includes(ds);
    const isToday   = ds === td;
    const evts      = getDateEvents(ds);
    const hasCoach  = evts.some(e => e.type === 'coach');
    const hasGym    = evts.some(e => e.type === 'gym');
    const hasOther  = evts.some(e => e.type === 'other');

    let cls = 'cal-day';
    if (isLesson) cls += ' lesson';
    if (isToday)  cls += ' today';
    if (!isLesson) {
      if (dow === 0) cls += ' sun';
      if (dow === 6) cls += ' sat';
    }

    const dots = [
      hasCoach ? '<span class="cal-dot coach"></span>' : '',
      hasGym   ? '<span class="cal-dot gym"></span>'   : '',
      hasOther ? '<span class="cal-dot other"></span>' : ''
    ].join('');

    h += `<div class="${cls}" onclick="openDateModal('${ds}','${ym}')">
      <span class="cal-day-num">${day}</span>
      <div class="cal-dots">${dots}</div>
    </div>`;
  }
  return h + '</div>';
}

// ─── 날짜 카드 (레슨 목록) ───────────────────
function _dateCard(d, ym) {
  const evts = getDateEvents(d);
  const evtIcons = evts.map(e =>
    `<span class="evt-chip ${e.type}" title="${esc(e.title)}">`+
    `<i class="bi ${EVT_TYPES[e.type]?.icon || 'bi-circle'}"></i> ${esc(e.title)}</span>`
  ).join(' ');
  return `
    <div class="col-12">
      <div class="d-flex align-items-start gap-2 p-2 border rounded bg-white">
        <div style="flex:1">
          <div class="fw-semibold">${parseInt(d.split('-')[2])}일 (${dayChar(d)}) <span class="text-muted small">${fmtDate(d)}</span></div>
          ${evts.length ? `<div class="mt-1 d-flex flex-wrap gap-1">${evtIcons}</div>` : ''}
        </div>
        <div class="d-flex gap-1">
          <button class="btn btn-sm btn-outline-primary py-0 px-1" style="font-size:.72rem" onclick="openAtt('${d}','${ym}')" title="출석 체크">
            <i class="bi bi-person-check"></i>
          </button>
          <button class="btn btn-sm btn-outline-secondary py-0 px-1" style="font-size:.72rem" onclick="openDateModal('${d}','${ym}')" title="날짜 상세">
            <i class="bi bi-pencil-square"></i>
          </button>
        </div>
      </div>
    </div>`;
}

// ─── 출석 현황 테이블 ────────────────────────
function _attTable(ym, dates, am) {
  const att = (DB.lessons[ym] || {}).attendance || {};
  return `
    <div class="card">
      <div class="card-header"><i class="bi bi-person-check me-2"></i>출석 현황</div>
      <div class="table-responsive">
        <table class="table table-sm mb-0">
          <thead>
            <tr>
              <th>회원</th>
              ${dates.map(d => `<th class="text-center" title="${fmtDate(d)}" style="min-width:36px">${parseInt(d.split('-')[2])}일</th>`).join('')}
              <th class="text-center">출석률</th>
            </tr>
          </thead>
          <tbody>
            ${am.map(m => {
              const ma  = att[m.id] || [];
              const cnt = dates.filter(d => ma.includes(d)).length;
              const rt  = dates.length ? Math.round(cnt / dates.length * 100) : 0;
              return `
                <tr>
                  <td><strong>${esc(m.name)}</strong></td>
                  ${dates.map(d => `
                    <td class="text-center">
                      <span class="att-cell ${ma.includes(d) ? 'present' : 'absent'}"
                            onclick="toggleAtt('${ym}','${d}','${m.id}')"
                            title="${ma.includes(d) ? '출석' : '결석'}">
                        ${ma.includes(d) ? '✓' : ''}
                      </span>
                    </td>`).join('')}
                  <td class="text-center">
                    <span class="badge ${rt >= 80 ? 'bg-success' : rt >= 50 ? 'bg-warning text-dark' : 'bg-danger'}">${rt}%</span>
                  </td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

// ═════════════════════════════════════════════
// 날짜 상세 모달 (레슨일 + 이벤트 관리)
// ═════════════════════════════════════════════
function openDateModal(ds, ym) {
  _selDate = ds;
  _selYM   = ym;
  _refreshDateModal();
  if (!_dateModal) _dateModal = new bootstrap.Modal(document.getElementById('modalDate'));
  _dateModal.show();
}

function _refreshDateModal() {
  const ds  = _selDate;
  const ym  = _selYM;
  const ld  = DB.lessons[ym] || { dates: [], attendance: {} };
  const isLesson = (ld.dates || []).includes(ds);
  const evts = getDateEvents(ds);

  document.getElementById('dateModalTitle').textContent = `날짜 관리`;
  document.getElementById('dateModalBody').innerHTML = `
    <!-- 날짜 정보 -->
    <div class="date-info-box">
      <i class="bi bi-calendar3 text-primary" style="font-size:1.3rem"></i>
      <div>
        <div class="date-label">${fmtDate(ds)}</div>
        <div class="date-day">${ds}</div>
      </div>
    </div>

    <!-- 레슨일 토글 -->
    <div class="lesson-toggle-row">
      <div>
        <div class="fw-semibold"><i class="bi bi-trophy text-primary me-1"></i>레슨일 지정</div>
        <div class="text-muted small">이 날을 레슨 날짜로 등록합니다</div>
      </div>
      <div class="form-check form-switch">
        <input class="form-check-input" type="checkbox" role="switch" id="lessonToggle"
               style="width:3rem;height:1.5rem;cursor:pointer"
               ${isLesson ? 'checked' : ''} onchange="toggleLessonDate('${ym}','${ds}')">
      </div>
    </div>

    <!-- 이벤트 목록 -->
    <div class="fw-semibold mb-2"><i class="bi bi-flag me-1"></i>이벤트 목록</div>
    <div id="evtList">
      ${evts.length
        ? evts.map(e => `
            <div class="evt-list-item">
              <span class="evt-chip ${e.type}"><i class="bi ${EVT_TYPES[e.type]?.icon}"></i> ${EVT_TYPES[e.type]?.label}</span>
              <span class="evt-title">${esc(e.title)}</span>
              ${e.note ? `<span class="evt-list-note">(${esc(e.note)})</span>` : ''}
              <button class="btn btn-sm btn-outline-danger py-0 px-2" onclick="deleteEvent('${ds}','${e.id}')">
                <i class="bi bi-x"></i>
              </button>
            </div>`).join('')
        : '<div class="text-muted small text-center py-2">등록된 이벤트 없음</div>'}
    </div>

    <!-- 이벤트 추가 -->
    <hr>
    <div class="fw-semibold mb-2"><i class="bi bi-plus-circle me-1"></i>이벤트 추가</div>
    <div class="d-flex gap-2 flex-wrap">
      <select class="form-select form-select-sm" id="evtType" style="width:170px">
        <option value="coach">🧑 코치 개인일정</option>
        <option value="gym">🏢 체육관 예약불가</option>
        <option value="other">📌 기타 (행사/제한)</option>
      </select>
      <input type="text" class="form-control form-control-sm" id="evtTitle" placeholder="내용 입력 (예: 개인 약속, 학교 사용불가 등)" style="min-width:200px;flex:1">
      <button class="btn btn-sm btn-primary" onclick="addEvent('${ds}')">
        <i class="bi bi-plus-lg me-1"></i>추가
      </button>
    </div>`;
}

// ─── 이벤트 CRUD ─────────────────────────────
function addEvent(ds) {
  const type  = document.getElementById('evtType')?.value || 'other';
  const title = document.getElementById('evtTitle')?.value.trim();
  if (!title) { toast('이벤트 내용을 입력해 주세요', 'warning'); return; }
  if (!DB.events[ds]) DB.events[ds] = [];
  DB.events[ds].push({ id: uid(), type, title, note: '' });
  saveDB();
  toast('이벤트가 추가되었습니다');
  _refreshDateModal();
  // 달력 dot 업데이트
  const calCell = [...document.querySelectorAll('.cal-day')].find(el => el.onclick?.toString().includes(`'${ds}'`));
  if (calCell) renderLessons(); // 전체 재렌더로 dot 갱신
}

function deleteEvent(ds, evtId) {
  if (!DB.events[ds]) return;
  DB.events[ds] = DB.events[ds].filter(e => e.id !== evtId);
  if (!DB.events[ds].length) delete DB.events[ds];
  saveDB();
  toast('이벤트가 삭제되었습니다');
  _refreshDateModal();
  renderLessons();
}

// ─── 레슨일 토글 ─────────────────────────────
function toggleLessonDate(ym, ds) {
  if (!DB.lessons[ym]) DB.lessons[ym] = { dates: [], attendance: {} };
  const arr = DB.lessons[ym].dates;
  const i   = arr.indexOf(ds);
  if (i === -1) arr.push(ds);
  else          arr.splice(i, 1);
  saveDB();
  renderLessons();
}

function rmDate(ym, ds) {
  if (!DB.lessons[ym]) return;
  DB.lessons[ym].dates = DB.lessons[ym].dates.filter(d => d !== ds);
  saveDB();
  renderLessons();
}

function clearDates(ym) {
  if (!confirm('이 달의 모든 레슨 날짜를 삭제하시겠습니까?')) return;
  if (DB.lessons[ym]) DB.lessons[ym].dates = [];
  saveDB();
  renderLessons();
}

// ─── 출석 체크 ───────────────────────────────
function toggleAtt(ym, ds, mid) {
  if (!DB.lessons[ym]) DB.lessons[ym] = { dates: [], attendance: {} };
  if (!DB.lessons[ym].attendance) DB.lessons[ym].attendance = {};
  const arr = DB.lessons[ym].attendance[mid] = DB.lessons[ym].attendance[mid] || [];
  const i   = arr.indexOf(ds);
  if (i === -1) arr.push(ds); else arr.splice(i, 1);
  saveDB();
  renderLessons();
}

function openAtt(ds, ym) {
  _attDate = ds;
  _attYM   = ym;
  const att = ((DB.lessons[ym] || {}).attendance) || {};
  const am  = activeMembers();

  document.getElementById('attModalTitle').textContent = `출석 체크 — ${fmtDate(ds)}`;
  document.getElementById('attModalBody').innerHTML = `
    <div class="d-flex gap-2 mb-3">
      <button class="btn btn-sm btn-outline-success" onclick="_markAll(true)"><i class="bi bi-check-all me-1"></i>전원 출석</button>
      <button class="btn btn-sm btn-outline-secondary" onclick="_markAll(false)"><i class="bi bi-x-circle me-1"></i>전원 결석</button>
    </div>
    <div class="row g-2">
      ${am.map(m => `
        <div class="col-6 col-md-4">
          <label class="d-flex align-items-center gap-2 p-2 rounded border" style="cursor:pointer"
                 onchange="_updAttCnt()">
            <input type="checkbox" class="form-check-input att-chk" data-mid="${m.id}"
                   ${(att[m.id] || []).includes(ds) ? 'checked' : ''} style="width:20px;height:20px">
            <span class="fw-semibold">${esc(m.name)}</span>
          </label>
        </div>`).join('')}
    </div>
    <div class="mt-3 text-muted small" id="attCnt"></div>`;
  _updAttCnt();
  if (!_attModal) _attModal = new bootstrap.Modal(document.getElementById('modalAtt'));
  _attModal.show();
}

function _markAll(v) {
  document.querySelectorAll('.att-chk').forEach(c => c.checked = v);
  _updAttCnt();
}

function _updAttCnt() {
  const c = document.querySelectorAll('.att-chk:checked').length;
  const t = document.querySelectorAll('.att-chk').length;
  const el = document.getElementById('attCnt');
  if (el) el.textContent = `출석 ${c}명 / 결석 ${t - c}명`;
}

function saveAttendance() {
  if (!_attDate || !_attYM) return;
  if (!DB.lessons[_attYM]) DB.lessons[_attYM] = { dates: [], attendance: {} };
  DB.lessons[_attYM].attendance = DB.lessons[_attYM].attendance || {};
  document.querySelectorAll('.att-chk').forEach(cb => {
    const mid = cb.dataset.mid;
    const arr = DB.lessons[_attYM].attendance[mid] = DB.lessons[_attYM].attendance[mid] || [];
    const i   = arr.indexOf(_attDate);
    if (cb.checked && i === -1) arr.push(_attDate);
    if (!cb.checked && i !== -1) arr.splice(i, 1);
  });
  saveDB();
  _attModal.hide();
  toast('출석이 저장되었습니다');
  renderLessons();
}
