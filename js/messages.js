/* ════════════════════════════════════════════
   messages.js — 문자 생성
   ════════════════════════════════════════════ */
'use strict';

let msgTab = 'schedule';
let msgYM  = nowYM();

function renderMessages() {
  document.getElementById('messages-body').innerHTML = `
    <div class="card">
      <div class="card-header">
        <ul class="nav nav-tabs card-header-tabs" id="msgTabs">
          <li class="nav-item"><button class="nav-link ${msgTab==='schedule'?'active':''}" onclick="switchMsgTab('schedule')">📅 레슨 일정 안내</button></li>
          <li class="nav-item"><button class="nav-link ${msgTab==='rules'?'active':''}"    onclick="switchMsgTab('rules')">📋 레슨 규칙 안내</button></li>
          <li class="nav-item"><button class="nav-link ${msgTab==='payment'?'active':''}"  onclick="switchMsgTab('payment')">💳 납부 계좌 안내</button></li>
          <li class="nav-item"><button class="nav-link ${msgTab==='reminder'?'active':''}" onclick="switchMsgTab('reminder')">⚠️ 미납 독촉</button></li>
        </ul>
      </div>
      <div class="card-body" id="msgBody">${_buildMsgContent(msgYM)}</div>
    </div>`;
}

function switchMsgTab(tab) {
  msgTab = tab;
  document.querySelectorAll('#msgTabs .nav-link').forEach(b => b.classList.remove('active'));
  const idx = ['schedule','rules','payment','reminder'].indexOf(tab);
  document.querySelectorAll('#msgTabs .nav-link')[idx]?.classList.add('active');
  const picker = document.getElementById('msgYMpick');
  if (picker) msgYM = picker.value;
  document.getElementById('msgBody').innerHTML = _buildMsgContent(msgYM);
}

function _buildMsgContent(ym) {
  const s      = DB.settings;
  const ld     = DB.lessons[ym] || { dates: [], attendance: {} };
  const dates  = [...(ld.dates || [])].sort();
  const am     = activeMembers();
  const fd     = DB.fees[ym] || {};
  const unpaid = am.filter(m => !fd[m.id]?.paid);

  let txt = '';
  switch (msgTab) {
    case 'schedule':
      txt = `안녕하세요, ${s.coachName || '코치'}입니다 🏸\n\n${fmtYM(ym)} 레슨 일정 안내드립니다.\n\n▶ 레슨 일정\n${
        dates.length
          ? dates.map(d => `  📌 ${fmtDate(d)}`).join('\n')
          : '  (레슨 일정을 먼저 등록해 주세요)'
      }\n\n▶ 레슨 장소: ${s.lessonPlace || '(장소 미설정)'}\n▶ 레슨 시간: ${s.lessonTime || '(시간 미설정)'}\n\n문의사항은 언제든지 연락 주세요.\n감사합니다! 🙏`;
      break;

    case 'rules':
      txt = `안녕하세요, ${s.coachName || '코치'}입니다 🏸\n\n레슨 진행 관련 규칙 안내드립니다.\n\n${'━'.repeat(20)}\n📋 레슨 규칙\n${'━'.repeat(20)}\n${
        (s.rules || []).map((r, i) => `${i + 1}. ${r}`).join('\n') || '(설정 메뉴에서 규칙을 추가해 주세요)'
      }\n\n협조해 주셔서 감사합니다! 🙏`;
      break;

    case 'payment':
      txt = `안녕하세요, ${s.coachName || '코치'}입니다 🏸\n\n${fmtYM(ym)} 레슨비 납부 안내드립니다.\n\n${'━'.repeat(20)}\n💰 납부 정보\n${'━'.repeat(20)}\n▶ 납부 금액: ${(s.lessonFee || 50000).toLocaleString()}원\n▶ 은행: ${s.bankName || '(은행명 미설정)'}\n▶ 계좌번호: ${s.bankAccount || '(계좌번호 미설정)'}\n▶ 예금주: ${s.accountHolder || '(예금주 미설정)'}\n\n납부 후 입금 확인 문자 부탁드립니다.\n감사합니다! 🙏`;
      break;

    case 'reminder':
      txt = `안녕하세요, ${s.coachName || '코치'}입니다 🏸\n\n${fmtYM(ym)} 레슨비 납부 독촉 안내드립니다.\n\n아직 레슨비를 납부하지 않으신 분이 있어 안내드립니다.\n\n${'━'.repeat(20)}\n⚠️ 미납 회원 (${unpaid.length}명)\n${'━'.repeat(20)}\n${
        unpaid.length
          ? unpaid.map(m => `  · ${m.name}`).join('\n')
          : '  (미납 회원 없음 🎉)'
      }\n\n▶ 납부 금액: ${(s.lessonFee || 50000).toLocaleString()}원\n▶ 은행: ${s.bankName || ''}\n▶ 계좌번호: ${s.bankAccount || ''}\n▶ 예금주: ${s.accountHolder || ''}\n\n빠른 납부 부탁드립니다. 감사합니다! 🙏`;
      break;
  }

  const needMonth = msgTab === 'schedule' || msgTab === 'reminder';
  return `
    ${needMonth ? `
      <div class="d-flex align-items-center gap-2 mb-3">
        <label class="fw-semibold text-muted small mb-0">기준 월:</label>
        <input type="month" class="form-control form-control-sm" id="msgYMpick" value="${ym}"
               onchange="msgYM=this.value;switchMsgTab(msgTab)" style="width:150px">
      </div>` : ''}
    <div class="d-flex justify-content-between align-items-center mb-2">
      <span class="text-muted small">내용을 수정한 뒤 복사해서 사용하세요</span>
      <div class="d-flex gap-2">
        <button class="btn btn-sm btn-outline-secondary" onclick="switchMsgTab(msgTab)">
          <i class="bi bi-arrow-clockwise me-1"></i>새로고침
        </button>
        <button class="btn btn-sm btn-primary" onclick="copyText(document.getElementById('msgTA').value)">
          <i class="bi bi-clipboard me-1"></i>복사
        </button>
      </div>
    </div>
    <textarea class="form-control msg-ta" id="msgTA" rows="16">${esc(txt)}</textarea>
    <div class="text-end text-muted mt-1" style="font-size:.75rem" id="msgCharCnt">${txt.length}자</div>`;
}
