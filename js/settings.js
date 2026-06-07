/* ════════════════════════════════════════════
   settings.js — 설정 관리
   ════════════════════════════════════════════ */
'use strict';

function renderSettings() {
  const s = DB.settings;
  document.getElementById('settings-body').innerHTML = `
    <div class="row g-3">

      <!-- 기본 정보 -->
      <div class="col-md-6">
        <div class="card">
          <div class="card-header"><i class="bi bi-person-badge me-2"></i>기본 정보</div>
          <div class="card-body">
            <div class="mb-3">
              <label class="form-label fw-semibold">코치명</label>
              <input type="text" class="form-control" id="s-coach" value="${esc(s.coachName || '')}" placeholder="코치명 또는 총무 이름">
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold">레슨 장소</label>
              <input type="text" class="form-control" id="s-place" value="${esc(s.lessonPlace || '')}" placeholder="예: ○○체육관 배드민턴 코트">
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold">레슨 시간</label>
              <input type="text" class="form-control" id="s-time" value="${esc(s.lessonTime || '')}" placeholder="예: 매주 토요일 08:00 ~ 10:00">
            </div>
          </div>
        </div>
      </div>

      <!-- 납부 정보 -->
      <div class="col-md-6">
        <div class="card">
          <div class="card-header"><i class="bi bi-bank me-2"></i>납부 정보</div>
          <div class="card-body">
            <div class="mb-3">
              <label class="form-label fw-semibold">월 레슨비 (원)</label>
              <input type="number" class="form-control" id="s-fee" value="${s.lessonFee || 50000}" min="0" step="1000">
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold">은행명</label>
              <input type="text" class="form-control" id="s-bank" value="${esc(s.bankName || '')}" placeholder="예: 국민은행">
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold">계좌번호</label>
              <input type="text" class="form-control" id="s-acct" value="${esc(s.bankAccount || '')}" placeholder="예: 123-456-789012">
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold">예금주</label>
              <input type="text" class="form-control" id="s-hold" value="${esc(s.accountHolder || '')}" placeholder="예금주명">
            </div>
          </div>
        </div>
      </div>

      <!-- 레슨 규칙 -->
      <div class="col-12">
        <div class="card">
          <div class="card-header d-flex justify-content-between align-items-center">
            <span><i class="bi bi-list-check me-2"></i>레슨 규칙</span>
            <button class="btn btn-sm btn-outline-primary" onclick="addRule()">
              <i class="bi bi-plus-lg me-1"></i>규칙 추가
            </button>
          </div>
          <div class="card-body">
            <div id="rules-list">
              ${(s.rules || []).map((r, i) => _ruleRow(r, i)).join('')}
            </div>
            ${!(s.rules || []).length ? '<div class="text-muted text-center small">규칙이 없습니다. 추가해 주세요.</div>' : ''}
          </div>
        </div>
      </div>

      <!-- 저장 버튼 -->
      <div class="col-12">
        <button class="btn btn-primary btn-lg w-100" onclick="saveSettings()">
          <i class="bi bi-save me-2"></i>설정 저장
        </button>
      </div>

      <!-- 데이터 관리 -->
      <div class="col-12">
        <div class="card border-warning">
          <div class="card-header fw-semibold" style="color:#b45309">
            <i class="bi bi-database me-2"></i>데이터 관리
          </div>
          <div class="card-body">
            <p class="text-muted small mb-3">데이터는 이 브라우저에만 저장됩니다. 다른 기기로 이동하거나 브라우저를 초기화하기 전에 반드시 백업하세요.</p>
            <div class="d-flex gap-2 flex-wrap">
              <button class="btn btn-outline-primary btn-sm" onclick="exportData()">
                <i class="bi bi-download me-1"></i>JSON 백업
              </button>
              <button class="btn btn-outline-warning btn-sm" onclick="document.getElementById('importFile').click()">
                <i class="bi bi-upload me-1"></i>백업 복원
              </button>
              <button class="btn btn-outline-danger btn-sm" onclick="resetData()">
                <i class="bi bi-trash me-1"></i>전체 초기화
              </button>
            </div>
            <input type="file" id="importFile" accept=".json" style="display:none" onchange="doImport(event)">
          </div>
        </div>
      </div>

    </div>`;
}

function _ruleRow(txt, i) {
  return `
    <div class="rule-item">
      <span class="text-muted" style="cursor:grab">⁞⁞</span>
      <input type="text" class="form-control form-control-sm rule-txt" id="r-${i}" value="${esc(txt)}">
      <button class="btn btn-sm btn-outline-danger" onclick="rmRule(${i})"><i class="bi bi-x"></i></button>
    </div>`;
}

function addRule() {
  DB.settings.rules = DB.settings.rules || [];
  DB.settings.rules.push('새 규칙을 입력하세요');
  saveDB();
  renderSettings();
  setTimeout(() => {
    const els = document.querySelectorAll('.rule-txt');
    els[els.length - 1]?.focus();
    els[els.length - 1]?.select();
  }, 80);
}

function rmRule(i) {
  DB.settings.rules.splice(i, 1);
  saveDB();
  renderSettings();
}

function saveSettings() {
  const rules = [...document.querySelectorAll('.rule-txt')].map(el => el.value.trim()).filter(Boolean);
  DB.settings = {
    coachName:     document.getElementById('s-coach').value.trim(),
    lessonPlace:   document.getElementById('s-place').value.trim(),
    lessonTime:    document.getElementById('s-time').value.trim(),
    lessonFee:     parseInt(document.getElementById('s-fee').value) || 50000,
    bankName:      document.getElementById('s-bank').value.trim(),
    bankAccount:   document.getElementById('s-acct').value.trim(),
    accountHolder: document.getElementById('s-hold').value.trim(),
    rules
  };
  saveDB();
  toast('설정이 저장되었습니다!');
}

function exportData() {
  const blob = new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `레슨관리_백업_${today()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('백업 파일이 다운로드되었습니다');
}

function doImport(e) {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try {
      const d = JSON.parse(ev.target.result);
      if (d.settings && d.members !== undefined) {
        if (confirm('현재 데이터를 불러온 파일로 덮어씁니다. 계속하시겠습니까?')) {
          d.events = d.events || {};
          DB = d;
          saveDB();
          toast('데이터를 불러왔습니다!');
          render(curSec);
        }
      } else {
        toast('유효하지 않은 파일입니다', 'danger');
      }
    } catch {
      toast('파일을 읽을 수 없습니다', 'danger');
    }
  };
  r.readAsText(f);
  e.target.value = '';
}

function resetData() {
  if (!confirm('모든 데이터를 초기화합니다.\n이 작업은 되돌릴 수 없습니다!')) return;
  if (!confirm('정말로 초기화하시겠습니까?\n회원, 레슨, 회비 데이터가 모두 삭제됩니다.')) return;
  DB = defData();
  saveDB();
  toast('초기화되었습니다');
  render(curSec);
}
