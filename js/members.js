/* ════════════════════════════════════════════
   members.js — 회원 관리
   ════════════════════════════════════════════ */
'use strict';

let _mModal = null;

function renderMembers() {
  document.getElementById('members-body').innerHTML = `
    <div class="card">
      <div class="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
        <span>
          회원 목록
          <span class="badge bg-primary ms-1">${DB.members.length}명</span>
          <span class="badge bg-success ms-1">${activeMembers().length}명 활성</span>
        </span>
        <div class="d-flex gap-2 align-items-center">
          <input type="text" class="form-control form-control-sm" id="msearch"
                 placeholder="이름 검색…" oninput="filterM()" style="width:140px">
          <select class="form-select form-select-sm" id="mfilter" onchange="filterM()" style="width:110px">
            <option value="all">전체</option>
            <option value="active">활성</option>
            <option value="inactive">비활성</option>
          </select>
          <button class="excel-btn" onclick="exportMembersExcel()" title="회원명부 엑셀 저장">
            <i class="bi bi-file-earmark-excel"></i> Excel
          </button>
        </div>
      </div>
      <div class="table-responsive">
        <table class="table table-hover mb-0">
          <thead>
            <tr>
              <th>이름</th><th>전화번호</th><th>등록월</th><th>메모</th><th>상태</th><th>관리</th>
            </tr>
          </thead>
          <tbody id="mtbody">${_mRows(DB.members)}</tbody>
        </table>
      </div>
      ${DB.members.length === 0
        ? '<div class="text-center text-muted py-5"><i class="bi bi-person-plus d-block mb-2" style="font-size:2rem"></i>회원을 추가해 주세요</div>'
        : ''}
    </div>`;
}

function _mRows(ms) {
  if (!ms.length) return '<tr><td colspan="6" class="text-center text-muted py-3">검색 결과 없음</td></tr>';
  return ms.map(m => `
    <tr>
      <td><strong>${esc(m.name)}</strong></td>
      <td>
        <a href="tel:${m.phone}" class="text-decoration-none text-dark">
          <i class="bi bi-telephone text-muted me-1"></i>${esc(m.phone)}
        </a>
      </td>
      <td>${m.joinDate ? fmtYM(m.joinDate) : '-'}</td>
      <td><span class="text-muted small">${esc(m.memo || '')}</span></td>
      <td><span class="badge ${m.active !== false ? 'bg-success' : 'bg-secondary'}">${m.active !== false ? '활성' : '비활성'}</span></td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="openMemberModal('${m.id}')"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-outline-danger" onclick="delMember('${m.id}')"><i class="bi bi-trash"></i></button>
      </td>
    </tr>`).join('');
}

function filterM() {
  const q = (document.getElementById('msearch')?.value || '').toLowerCase();
  const f = document.getElementById('mfilter')?.value || 'all';
  let ms = DB.members;
  if (f === 'active')   ms = ms.filter(m => m.active !== false);
  if (f === 'inactive') ms = ms.filter(m => m.active === false);
  if (q) ms = ms.filter(m => m.name.toLowerCase().includes(q) || (m.phone || '').includes(q));
  document.getElementById('mtbody').innerHTML = _mRows(ms);
}

function openMemberModal(id = '') {
  document.getElementById('memberModalTitle').textContent = id ? '회원 수정' : '회원 추가';
  const m = id ? DB.members.find(x => x.id === id) : null;
  document.getElementById('m-id').value     = id;
  document.getElementById('m-name').value   = m?.name || '';
  document.getElementById('m-phone').value  = m?.phone || '';
  document.getElementById('m-join').value   = m?.joinDate || nowYM();
  document.getElementById('m-active').value = String(m?.active !== false);
  document.getElementById('m-memo').value   = m?.memo || '';
  if (!_mModal) _mModal = new bootstrap.Modal(document.getElementById('modalMember'));
  _mModal.show();
}

function saveMember() {
  const name  = document.getElementById('m-name').value.trim();
  const phone = document.getElementById('m-phone').value.trim();
  if (!name)  { toast('이름을 입력해 주세요', 'danger'); return; }
  if (!phone) { toast('전화번호를 입력해 주세요', 'danger'); return; }
  const id     = document.getElementById('m-id').value;
  const join   = document.getElementById('m-join').value;
  const active = document.getElementById('m-active').value === 'true';
  const memo   = document.getElementById('m-memo').value.trim();
  const ph     = fmtPhone(phone);

  if (id) {
    const i = DB.members.findIndex(x => x.id === id);
    if (i !== -1) DB.members[i] = { ...DB.members[i], name, phone: ph, joinDate: join, active, memo };
  } else {
    DB.members.push({ id: uid(), name, phone: ph, joinDate: join, active, memo });
  }
  saveDB();
  _mModal.hide();
  toast(id ? '회원 정보가 수정되었습니다' : '회원이 추가되었습니다');
  renderMembers();
}

function delMember(id) {
  const m = DB.members.find(x => x.id === id);
  if (!m || !confirm(`"${m.name}" 회원을 삭제하시겠습니까?\n(관련 출석/회비 데이터는 유지됩니다)`)) return;
  DB.members = DB.members.filter(x => x.id !== id);
  saveDB();
  toast('삭제되었습니다');
  renderMembers();
}
