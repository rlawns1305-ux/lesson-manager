/* ============================================
   app.js -- Navigation + Initialization
   ============================================ */
'use strict';

let curSec = 'dashboard';

const _secTitles = {
  dashboard: '대시보드',
  members:   '회원 관리',
  lessons:   '레슨 일정',
  fees:      '회비 관리',
  messages:  '문자 생성',
  settings:  '설정'
};

function nav(sec, opts) {
  closeSidebar();

  if (opts && opts.ym) {
    if (sec === 'fees')      feeYM  = opts.ym;
    if (sec === 'lessons')   lesYM  = opts.ym;
    if (sec === 'dashboard') dashYM = opts.ym;
    if (sec === 'messages')  msgYM  = opts.ym;
  }

  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById('sec-' + sec).classList.add('active');

  document.querySelectorAll('.nav-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.sec === sec)
  );

  document.querySelectorAll('.bnav-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.sec === sec)
  );

  const titleEl = document.getElementById('topbar-title');
  if (titleEl) titleEl.textContent = _secTitles[sec] || sec;

  curSec = sec;
  render(sec);
}

function render(sec) {
  const map = {
    dashboard: renderDash,
    members:   renderMembers,
    lessons:   renderLessons,
    fees:      renderFees,
    messages:  renderMessages,
    settings:  renderSettings
  };
  map[sec]?.();
}

function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('sb-overlay');
  if (sb.classList.contains('open')) {
    closeSidebar();
  } else {
    sb.classList.add('open');
    ov.classList.add('active');
  }
}

function closeSidebar() {
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('sb-overlay')?.classList.remove('active');
}

document.addEventListener('DOMContentLoaded', () => {
  const dateStr = new Date().toLocaleDateString('ko-KR', {
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
  });

  const todayEl = document.getElementById('today-str');
  if (todayEl) todayEl.textContent = dateStr;

  const shortDate = new Date().toLocaleDateString('ko-KR', {
    month: 'short', day: 'numeric', weekday: 'short'
  });
  const topbarDate = document.getElementById('topbar-date');
  if (topbarDate) topbarDate.textContent = shortDate;

  renderDash();
});
