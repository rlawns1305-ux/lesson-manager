/* ════════════════════════════════════════════
   data.js — DB 관리 + 공통 유틸리티
   ════════════════════════════════════════════ */
'use strict';

const DB_KEY = 'badminton_mgr_v1';

// ── 이벤트 타입 정의 ──────────────────────────
const EVT_TYPES = {
  coach: { label: '코치 개인일정',   color: '#f97316', dotClass: 'coach', icon: 'bi-person-x-fill' },
  gym:   { label: '체육관 예약불가', color: '#ef4444', dotClass: 'gym',   icon: 'bi-building-x' },
  other: { label: '기타 (행사/제한)', color: '#eab308', dotClass: 'other', icon: 'bi-calendar-event' }
};

// ── 기본 데이터 구조 ──────────────────────────
function defData() {
  return {
    settings: {
      coachName: '',
      lessonFee: 50000,
      bankName: '',
      bankAccount: '',
      accountHolder: '',
      lessonTime: '',
      lessonPlace: '',
      rules: [
        '레슨 시작 10분 전까지 도착해 주세요.',
        '결석 시 전날까지 꼭 연락 부탁드립니다.',
        '레슨비는 매월 첫 레슨 전까지 납부해 주세요.',
        '개인 라켓 및 운동복 착용을 권장합니다.'
      ]
    },
    members: [],
    // lessons['YYYY-MM'] = { dates: ['YYYY-MM-DD',...], attendance: { memberId: ['YYYY-MM-DD',...] } }
    lessons: {},
    // fees['YYYY-MM'] = { memberId: { paid, amount, paidDate, memo } }
    fees: {},
    // events['YYYY-MM-DD'] = [{ id, type:'coach'|'gym'|'other', title, note }]
    events: {}
  };
}

// ── 로드 / 저장 ───────────────────────────────
function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      // 하위호환: 신규 필드 보장
      if (!d.events) d.events = {};
      return d;
    }
  } catch (e) {
    console.warn('DB 로드 실패, 기본값 사용:', e);
  }
  return defData();
}

function saveDB() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(DB));
  } catch (e) {
    console.error('DB 저장 실패:', e);
    toast('데이터 저장에 실패했습니다', 'danger');
  }
}

let DB = loadDB();

// ═════════════════════════════════════════
// 유틸리티 함수
// ═════════════════════════════════════════

function uid() {
  return 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function today() {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}

function nowYM() {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}`;
}

function shiftYM(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

function fmtYM(ym) {
  if (!ym) return '';
  const [y, m] = ym.split('-');
  return `${y}년 ${parseInt(m)}월`;
}

function fmtDate(ds) {
  if (!ds) return '';
  const d = new Date(ds + 'T00:00:00');
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${days[d.getDay()]})`;
}

function dayChar(ds) {
  return ['일', '월', '화', '수', '목', '금', '토'][new Date(ds + 'T00:00:00').getDay()];
}

function dayIdx(ds) {
  return new Date(ds + 'T00:00:00').getDay(); // 0=일, 6=토
}

function fmtPhone(p) {
  const d = p.replace(/\D/g, '');
  if (d.length === 11) return d.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
  if (d.length === 10) return d.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
  return p;
}

/** HTML 이스케이프 */
function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** 활성 회원 목록 */
function activeMembers() {
  return DB.members.filter(m => m.active !== false);
}

/** 특정 날짜의 이벤트 반환 */
function getDateEvents(ds) {
  return DB.events[ds] || [];
}

// ═════════════════════════════════════════
// UI 공통
// ═════════════════════════════════════════

function toast(msg, type = 'success') {
  const el = document.getElementById('mainToast');
  const colors = { success: 'bg-success', danger: 'bg-danger', warning: 'bg-warning text-dark', info: 'bg-primary' };
  el.className = `toast text-white ${colors[type] || 'bg-success'}`;
  if (type === 'warning') el.classList.remove('text-white');
  document.getElementById('toastMsg').textContent = msg;
  bootstrap.Toast.getOrCreateInstance(el, { delay: 2200 }).show();
}

function copyText(t) {
  navigator.clipboard.writeText(t).catch(() => {
    const x = document.createElement('textarea');
    x.value = t;
    document.body.appendChild(x);
    x.select();
    document.execCommand('copy');
    document.body.removeChild(x);
  });
  toast('클립보드에 복사되었습니다!');
}
