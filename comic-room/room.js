import { series } from './catalog.js';

const main = document.querySelector('#main');
const route = (book, chapter) => '#' + [book.id, chapter].filter(Boolean).map(encodeURIComponent).join('/');
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};
function link(text, href, className) {
  const node = element('a', text, className);
  node.href = href;
  return node;
}
function picture(src, alt, eager = false) {
  const img = element('img');
  Object.assign(img, {src, alt, width: src.startsWith('studio/') ? 1055 : 1396, height: src.startsWith('studio/') ? 1491 : 987, loading: eager ? 'eager' : 'lazy', decoding: 'async'});
  return img;
}
function bookHeader(book, home = false) {
  const header = element('section', '', home ? 'hero' : 'series');
  const details = element('div');
  details.append(element('p', home ? '명도재 만화방' : `${book.episodes.length}회 · ${book.status}`, 'eyebrow'),
    element('h1', book.title), element('p', book.subtitle, 'dim'), element('p', book.summary));
  const actions = element('div', '', 'actions');
  if (book.episodes.length) {
    actions.append(link('첫 회 읽기', route(book, book.episodes[0].id), 'button primary'));
    try {
      const saved = localStorage.getItem('comic-room:' + book.id);
      if (saved !== book.episodes[0].id && book.episodes.some(ep => ep.id === saved)) {
        actions.append(link('이어 읽기', route(book, saved), 'button'));
      }
    } catch {}
  }
  if (home) actions.append(link('작품 정보 · 전체 회차', route(book), 'button'));
  details.append(actions);
  header.append(details, picture(book.cover, book.title + ' 표지', true));
  return header;
}
function home() {
  main.replaceChildren();
  
  main.append(element('h2', '작품 목록'));
  const list = element('ul', '', 'catalog');
  for (const book of series) {
    const item = element('li');
    const card = link('', book.id === 'studio' ? route(book, book.episodes[0].id) : route(book));
    card.append(element('h3', book.title), element('small', `${book.status} · ${book.episodes.length}회`, 'dim'));
    item.append(card);
    list.append(item);
  }
  const extra = element('li');
  const extraLink = link('', 'daemyeong/');
  extraLink.append(element('h3', '대명동 방 한 칸'), element('small', '완결 · 수채화 만화 14쪽 · 56컷', 'dim'));
  extra.append(extraLink); list.append(extra);
  const login = element('li');
  const loginLink = link('', 'login/');
  loginLink.append(element('h3', '오늘도 세상은 로그인 중'), element('small', '완결 · 수채화 만화 31쪽 · 124컷', 'dim'));
  login.append(loginLink); list.append(login);
  const moon = element('li');
  const moonLink = link('', 'juri-moon/');
  moonLink.append(element('h3', '주리못에 뜨는 달'), element('small', '완결 · 9쪽 · 36컷', 'dim'));
  moon.append(moonLink); list.append(moon);
  const staff = element('li');
  const staffLink = link('', 'ai-staff/');
  staffLink.append(element('h3', '퇴직했더니 AI 직원 열 명이 출근했다'), element('small', '완결 · 10쪽 · 40컷', 'dim'));
  staff.append(staffLink); list.append(staff);
  const move = element('li');
  const moveLink = link('', 'next-move/');
  moveLink.append(element('h3', '내 삶의 다음 한 수'), element('small', '완결 · 펜화·수채화 만화 10쪽 · 40컷', 'dim'));
  move.append(moveLink); list.append(move);
  const winter = element('li');
  const winterLink = link('', 'gosangol-winter/');
  winterLink.append(element('h3', '고산골 겨울 나들이'), element('small', '완결 · 오디오 생활만화 5장 · 40컷', 'dim'));
  winter.append(winterLink); list.append(winter);
  main.append(list);
}
function trail(book) {
  const nav = element('nav', '', 'trail');
  nav.setAttribute('aria-label', '현재 위치');
  nav.append(link('만화방', './'));
  if (book) nav.append(element('span', '›'), link(book.title, route(book)));
  return nav;
}
function bookPage(book) {
  main.replaceChildren(trail(), bookHeader(book), element('h2', '전체 회차'));
  const list = element('ol', '', 'episodes');
  book.episodes.forEach((ep, index) => {
    const item = element('li');
    const a = link('', route(book, ep.id));
    a.append(element('b', `${index + 1}회`), document.createTextNode(ep.title), element('small', ep.summary));
    item.append(a);
    list.append(item);
  });
  main.append(list);
  if (book.extras?.length) {
    const extras = element('details', '', 'transcript');
    extras.append(element('summary', '줄거리·등장인물, 책자 차례와 뒤표지'));
    for (const extra of book.extras) extras.append(picture(extra.src, extra.title));
    main.append(extras);
  }
}
function controls(book, index) {
  const nav = element('nav', '', 'controls');
  nav.setAttribute('aria-label', '회차 이동');
  const prev = book.episodes[index - 1];
  const next = book.episodes[index + 1];
  const select = element('select');
  select.setAttribute('aria-label', '회차 선택');
  book.episodes.forEach((ep, i) => select.add(new Option(`${i + 1}회 · ${ep.title}`, ep.id, i === index, i === index)));
  select.addEventListener('change', () => { location.hash = route(book, select.value); });
  nav.append(prev ? link('← 이전 회', route(book, prev.id), 'button') : link('← 회차 목록', route(book), 'button'),
    select, next ? link('다음 회 →', route(book, next.id), 'button primary') : link('회차 목록 →', route(book), 'button'));
  return nav;
}
function reader(book, index) {
  const ep = book.episodes[index];
  main.replaceChildren(trail(book), element('h1', `${index + 1}회. ${ep.title}`, 'reader-title'),
    element('p', ep.summary, 'dim'), controls(book, index));
  const pages = element('div', '', 'spreads');
  ep.pages.forEach((page, i) => {
    const fig = element('figure');
    const caption = `${index + 1}회 · ${i + 1}/${ep.pages.length}쪽`;
    const img = picture(page.src, caption + ' 만화', i === 0);
    const fc = element('figcaption', caption + ' · ');
    fc.append(link('큰 이미지 열기', page.src));
    fig.append(img, fc);
    if (page.cuts?.length) {
      const details = element('details', '', 'transcript');
      const list = element('ol');
      page.cuts.forEach(([narration, speech]) => list.append(element('li', `${narration} “${speech}”`)));
      details.append(element('summary', '대사와 설명글 읽기'), list);
      fig.append(details);
    }
    pages.append(fig);
  });
  main.append(pages, controls(book, index));
  try { localStorage.setItem('comic-room:' + book.id, ep.id); } catch {}
}
function render(focus = false) {
  let parts = [];
  try { parts = location.hash.slice(1).split('/').map(decodeURIComponent); } catch {}
  const book = series.find(item => item.id === parts[0]);
  const index = book?.episodes.findIndex(ep => ep.id === parts[1]) ?? -1;
  if (!book) home();
  else if (index < 0) bookPage(book);
  else reader(book, index);
  document.title = index >= 0 ? `${index + 1}회 · ${book.title} | 명도재 만화방` :
    book ? `${book.title} | 명도재 만화방` : '명도재 만화방';
  if (focus) {
    window.scrollTo(0, 0);
    main.focus({preventScroll: true});
  }
}
window.addEventListener('hashchange', () => render(true));
render();
