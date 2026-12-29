import { isSchoolEmail, supabase } from './supabase-client.js';

const subjectValues = {
  수학: 'math', 영어: 'eng', 국어: 'kor', 사회: 'soc', 과학: 'sci', 기타: 'etc',
};
const gradeValues = { '1학년': 'g1', '2학년': 'g2', '3학년': 'g3' };
const kindValues = {
  '직접 만든 문제': 'problem', '요약 노트': 'notes', 공부법: 'method', '공개 기출 링크': 'pastexam',
};
const infoCategoryValues = {
  행사: 'event', '진로·진학': 'career', 학교생활: 'school', '추천 자료': 'recommend',
};

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function appendCardFrame(grid, row, category, rightText, href) {
  const link = makeElement('a', 'card-link');
  link.href = href;
  const card = makeElement('article', 'card');
  const top = makeElement('div', 'card__top');
  top.append(makeElement('span', 'badge', category));
  if (rightText) top.append(makeElement('span', 'card__tag', rightText));
  const title = makeElement('h2', 'card__title', row.payload.title || '제목 없는 글');
  const divider = makeElement('div', 'card__divider');
  const meta = makeElement('div', 'card__meta');
  card.append(top, title);
  link.appendChild(card);
  grid.appendChild(link);
  return { card, meta, divider, title };
}

function addContestCard(row) {
  const grid = document.getElementById('contest-grid');
  if (!grid) return;
  const payload = row.payload || {};
  const category = payload.category && payload.category !== '대회 모집' ? payload.category : '기타';
  const categoryCode = ({ '정보·IT': 'it', 과학: 'science', '인문·사회': 'humanities', 예술: 'art', 수학: 'math', '경영·경제': 'business' })[category] || 'other';
  const deadline = payload.deadline || '';
  let days = null;
  if (deadline) {
    const end = new Date(`${deadline}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    days = Math.ceil((end.getTime() - today.getTime()) / 86400000);
  }
  const isClosed = days !== null && days < 0;
  const dday = days === null ? '모집 중' : isClosed ? '모집 마감' : `D-${days}`;
  const href = `post-detail.html?board=contest&id=${encodeURIComponent(row.id)}`;
  const { card } = appendCardFrame(grid, row, category, dday, href);
  const cardLink = card.parentElement;
  const top = card.querySelector('.card__top');
  const ddayEl = top.querySelector('.card__tag');
  ddayEl.className = `dday${days !== null && days >= 0 && days <= 5 ? ' dday--soon' : ''}${days !== null && days >= 0 && days <= 2 ? ' dday--urgent' : ''}${isClosed ? ' dday--closed' : ''}`;
  if (isClosed) card.classList.add('card--closed');
  card.dataset.category = categoryCode;
  const host = makeElement('p', 'card__host', payload.host || '주최 미기재');
  const author = makeElement('p', 'card__author', `작성자 ${row.author_nickname || '학생'}`);
  const ddayNode = ddayEl;
  const separator = makeElement('div', 'card__divider');
  const metaRow = makeElement('div', 'card__meta');
  const capacity = makeElement('span', 'card__cap', payload.capacity || '모집 인원 미기재');
  const date = makeElement('span', 'card__date', deadline ? `${deadline} 마감` : '마감일 미기재');
  metaRow.append(capacity, date);
  card.append(host, author, separator, metaRow);
  ddayNode.textContent = dday;
  const activeFilter = document.querySelector('#panel-contests .filter--active')?.dataset.filter || 'all';
  if (activeFilter !== 'all' && activeFilter !== categoryCode) cardLink.style.display = 'none';
}

function addExamCard(row) {
  const grid = document.getElementById('exam-grid');
  if (!grid) return;
  const payload = row.payload || {};
  const subject = payload.category || '기타';
  const kind = payload.kind || '자료';
  const contentType = kindValues[kind] || 'etc';
  const scope = payload.scope || '';
  const scopeCode = /중간/.test(scope) ? 'mid' : /기말/.test(scope) ? 'final' : /모의/.test(scope) ? 'mock' : 'etc';
  const href = `post-detail.html?board=exam&id=${encodeURIComponent(row.id)}`;
  const { card } = appendCardFrame(grid, row, subject, kind, href);
  card.dataset.subject = subjectValues[subject] || 'etc';
  card.dataset.grade = gradeValues[payload.grade] || 'all';
  card.dataset.scope = scopeCode;
  card.dataset.type = contentType;
  const host = makeElement('p', 'card__host', `${payload.grade || '학년 미기재'} · ${scope || '시험 범위 미기재'}`);
  const author = makeElement('p', 'card__author', `작성자 ${row.author_nickname || '학생'}`);
  const divider = makeElement('div', 'card__divider');
  const metaRow = makeElement('div', 'card__meta');
  const contentCount = Array.isArray(payload.content) ? payload.content.length : 0;
  const capText = kind === '직접 만든 문제' ? `${contentCount}문제` : kind === '공개 기출 링크' ? '외부 링크' : '자료';
  const cap = makeElement('span', 'card__cap', capText);
  const date = makeElement('span', 'card__date', payload.date || new Date(row.created_at).toLocaleDateString('ko-KR'));
  metaRow.append(cap, date);
  card.append(host, author, divider, metaRow);
  const filters = {};
  document.querySelectorAll('#exam-filters .select').forEach((select) => (filters[select.dataset.dim] = select.value));
  const matches = Object.keys(filters).every((dimension) => filters[dimension] === 'all' || card.dataset[dimension] === filters[dimension]);
  if (!matches) card.parentElement.style.display = 'none';
}

function addInfoCard(row) {
  const grid = document.getElementById('info-grid');
  if (!grid) return;
  const payload = row.payload || {};
  const category = payload.category || '추천 자료';
  const categoryCode = infoCategoryValues[category] || 'recommend';
  const href = `post-detail.html?board=info&id=${encodeURIComponent(row.id)}`;
  const { card } = appendCardFrame(grid, row, category, '', href);
  card.dataset.category = categoryCode;
  const author = makeElement('p', 'card__author', `작성자 ${row.author_nickname || '학생'}`);
  const divider = makeElement('div', 'card__divider');
  const meta = makeElement('div', 'card__meta');
  const source = makeElement('span', 'card__date', payload.source ? `출처 ${payload.source}` : '출처 없음');
  const date = makeElement('span', 'card__date', payload.date || new Date(row.created_at).toLocaleDateString('ko-KR'));
  meta.append(source, date);
  card.append(author, divider, meta);
  const activeFilter = document.querySelector('#info-filters .filter--active')?.dataset.filter || 'all';
  if (activeFilter !== 'all' && activeFilter !== categoryCode) card.parentElement.style.display = 'none';
}

try {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isSchoolEmail(user.email)) throw new Error('School email session required for private board listings.');

  const { data: posts, error } = await supabase
    .from('board_posts')
    .select('id, board, status, author_id, payload, created_at')
    .eq('status', 'approved')
    .order('created_at', { ascending: false });
  if (error) throw error;

  const authorIds = [...new Set((posts || []).map((post) => post.author_id))];
  const { data: profiles, error: profilesError } = authorIds.length
    ? await supabase.from('board_profiles').select('user_id, nickname').in('user_id', authorIds)
    : { data: [], error: null };
  if (profilesError) throw profilesError;
  const nicknames = new Map((profiles || []).map((profile) => [profile.user_id, profile.nickname]));

  (posts || []).forEach((post) => {
    post.author_nickname = nicknames.get(post.author_id) || '학생';
    if (post.board === 'contest') addContestCard(post);
    else if (post.board === 'exam') addExamCard(post);
    else if (post.board === 'info') addInfoCard(post);
  });

  if (typeof window.refreshBoardFilters === 'function') window.refreshBoardFilters();
} catch (error) {
  console.info('Signed-in school users will see approved database posts here.', error.message);
}
