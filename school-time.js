// 사이트의 모든 날짜 계산은 접속한 기기의 시간대와 관계없이 한국 시간(UTC+9)을 따릅니다.
export const SCHOOL_TIME_ZONE = 'Asia/Seoul';

function toDayNumber(value) {
  const match = /^(\d{4})[-.](\d{1,2})[-.](\d{1,2})$/.exec(String(value || '').trim());
  return match ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86400000 : null;
}

export function getSchoolToday(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: SCHOOL_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(now).map((part) => [part.type, part.value])
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

// 마감일 당일은 한국 시간 밤 12시까지 모집 중으로 봅니다.
export function getDeadlineInfo(deadline) {
  const end = toDayNumber(deadline);
  if (end === null) return { days: null, isClosed: false, label: '모집 중' };
  const days = end - toDayNumber(getSchoolToday());
  return {
    days,
    isClosed: days < 0,
    label: days < 0 ? '모집 마감' : days === 0 ? 'D-DAY' : `D-${days}`,
  };
}

export function applyDeadline(card, label, deadline) {
  const info = getDeadlineInfo(deadline);
  const isOpen = info.days !== null && !info.isClosed;
  label.className = 'dday';
  label.classList.toggle('dday--soon', isOpen && info.days <= 5);
  label.classList.toggle('dday--urgent', isOpen && info.days <= 2);
  label.classList.toggle('dday--closed', info.isClosed);
  label.textContent = info.label;
  card.classList.toggle('card--closed', info.isClosed);
}

export function formatSchoolDate(value) {
  return new Date(value).toLocaleDateString('ko-KR', { timeZone: SCHOOL_TIME_ZONE });
}

export function formatSchoolDateTime(value) {
  return new Date(value).toLocaleString('ko-KR', {
    timeZone: SCHOOL_TIME_ZONE, dateStyle: 'medium', timeStyle: 'short',
  });
}
