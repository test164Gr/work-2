/* =========================================================
   КНИЖНАЯ ЛАВКА — логика приложения
   Хранилище: localStorage (эмулирует БД на клиенте)
   ========================================================= */

const LS_BOOKS = 'bookstore_books_v1';
const LS_RENTALS = 'bookstore_rentals_v1';
const LS_PURCHASES = 'bookstore_purchases_v1';

const DURATIONS = {
  '2weeks':  { label: '2 недели', days: 14, factor: 0.15 },
  '1month':  { label: '1 месяц',  days: 30, factor: 0.25 },
  '3months': { label: '3 месяца', days: 90, factor: 0.5  },
};

const CATEGORY_COLORS = {
  'Классика':          '#6f2436',
  'Антиутопия':         '#3a5240',
  'Фэнтези':            '#3d4a6f',
  'Фантастика':         '#4f4a1f',
  'Магический реализм': '#7a4a1f',
  'Притча':             '#5a3a6f',
};

const SEED_BOOKS = [
  { title:'Мастер и Маргарита', author:'Михаил Булгаков', year:1967, category:'Классика',
    price:890, status:'available', stock:3,
    description:'Роман о визите дьявола в атеистическую Москву, любви и цене творческой свободы.' },
  { title:'1984', author:'Джордж Оруэлл', year:1949, category:'Антиутопия',
    price:650, status:'available', stock:4,
    description:'Тоталитарное государство будущего, тотальная слежка и борьба за собственное сознание.' },
  { title:'Преступление и наказание', author:'Фёдор Достоевский', year:1866, category:'Классика',
    price:720, status:'available', stock:2,
    description:'Психологическая драма о студенте, решившемся на убийство ради идеи.' },
  { title:'Гарри Поттер и философский камень', author:'Дж. К. Роулинг', year:1997, category:'Фэнтези',
    price:990, status:'available', stock:5,
    description:'Первая книга о юном волшебнике, попавшем в школу Хогвартс.' },
  { title:'Три товарища', author:'Эрих Мария Ремарк', year:1936, category:'Классика',
    price:770, status:'available', stock:2,
    description:'История дружбы, любви и потерь в межвоенной Германии.' },
  { title:'Сто лет одиночества', author:'Габриэль Гарсиа Маркес', year:1967, category:'Магический реализм',
    price:850, status:'available', stock:3,
    description:'Многолетняя сага о роде Буэндиа и вымышленном городе Макондо.' },
  { title:'Дюна', author:'Фрэнк Герберт', year:1965, category:'Фантастика',
    price:920, status:'available', stock:3,
    description:'Политика, экология и пророчества на песчаной планете Арракис.' },
  { title:'Маленький принц', author:'Антуан де Сент-Экзюпери', year:1943, category:'Притча',
    price:480, status:'available', stock:6,
    description:'Философская сказка о дружбе, ответственности и взрослении.' },
  { title:'Убить пересмешника', author:'Харпер Ли', year:1960, category:'Классика',
    price:690, status:'available', stock:2,
    description:'История о справедливости и взрослении на американском Юге 1930-х.' },
  { title:'Игра престолов', author:'Джордж Мартин', year:1996, category:'Фэнтези',
    price:940, status:'available', stock:4,
    description:'Борьба за Железный трон в мире интриг, войн и драконов.' },
  { title:'Заводной апельсин', author:'Энтони Бёрджесс', year:1962, category:'Антиутопия',
    price:610, status:'available', stock:1,
    description:'Мрачная притча о насилии, свободе воли и её цене.' },
  { title:'Портрет Дориана Грея', author:'Оскар Уайльд', year:1890, category:'Классика',
    price:590, status:'unavailable', stock:0,
    description:'История вечной молодости и портрета, стареющего вместо своего хозяина.' },
];

/* ---------------- STATE ---------------- */
let books = [];
let rentals = [];
let purchases = [];
let selectedRentType = '2weeks';
let currentModalBookId = null;

/* ---------------- STORAGE ---------------- */
function loadState(){
  const b = localStorage.getItem(LS_BOOKS);
  if(!b){
    books = SEED_BOOKS.map((b, i) => ({ id: 'b' + (i+1), ...b }));
    saveBooks();
  } else {
    books = JSON.parse(b);
  }
  rentals = JSON.parse(localStorage.getItem(LS_RENTALS) || '[]');
  purchases = JSON.parse(localStorage.getItem(LS_PURCHASES) || '[]');
}
function saveBooks(){ localStorage.setItem(LS_BOOKS, JSON.stringify(books)); }
function saveRentals(){ localStorage.setItem(LS_RENTALS, JSON.stringify(rentals)); }
function savePurchases(){ localStorage.setItem(LS_PURCHASES, JSON.stringify(purchases)); }

function getUser(){ return document.getElementById('currentUser').value.trim() || 'Гость'; }

/* ---------------- HELPERS ---------------- */
function fmtMoney(n){ return n.toLocaleString('ru-RU') + ' ₽'; }
function daysBetween(dateIso){
  const ms = new Date(dateIso).getTime() - Date.now();
  return Math.ceil(ms / (1000*60*60*24));
}
function toast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => t.hidden = true, 2800);
}

/* ---------------- FILTERS / SORT (USER VIEW) ---------------- */
function populateFilterOptions(){
  const catSel = document.getElementById('filterCategory');
  const authSel = document.getElementById('filterAuthor');
  const cats = [...new Set(books.map(b => b.category))].sort();
  const auths = [...new Set(books.map(b => b.author))].sort();

  catSel.innerHTML = '<option value="all">Все категории</option>' +
    cats.map(c => `<option value="${c}">${c}</option>`).join('');
  authSel.innerHTML = '<option value="all">Все авторы</option>' +
    auths.map(a => `<option value="${a}">${a}</option>`).join('');
}

function getFilteredBooks(){
  const cat = document.getElementById('filterCategory').value;
  const auth = document.getElementById('filterAuthor').value;
  const yearSort = document.getElementById('sortYear').value;
  const q = document.getElementById('searchBox').value.trim().toLowerCase();

  let list = books.filter(b => {
    if(cat !== 'all' && b.category !== cat) return false;
    if(auth !== 'all' && b.author !== auth) return false;
    if(q && !(b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q))) return false;
    return true;
  });

  if(yearSort === 'asc') list.sort((a,b) => a.year - b.year);
  if(yearSort === 'desc') list.sort((a,b) => b.year - a.year);
  return list;
}

/* ---------------- RENDER: SHELF ---------------- */
function renderShelf(){
  const shelf = document.getElementById('shelf');
  const list = getFilteredBooks();
  if(list.length === 0){
    shelf.innerHTML = '<p class="empty-note">Книги не найдены — попробуйте изменить фильтры.</p>';
    return;
  }
  shelf.innerHTML = list.map(b => {
    const color = CATEGORY_COLORS[b.category] || '#6f2436';
    const avail = b.status === 'available' && b.stock > 0;
    return `
      <div class="spine ${avail ? '' : 'unavailable'}" style="--spine-color:${color}" data-id="${b.id}" tabindex="0" role="button" aria-label="${b.title}, ${b.author}">
        <span class="spine-year">${b.year}</span>
        <span class="spine-title">${b.title}</span>
        <span class="stock-flag">${avail ? 'в наличии: ' + b.stock : 'недоступна'}</span>
      </div>`;
  }).join('');

  shelf.querySelectorAll('.spine').forEach(el => {
    el.addEventListener('click', () => openBookModal(el.dataset.id));
    el.addEventListener('keypress', e => { if(e.key === 'Enter') openBookModal(el.dataset.id); });
  });
}

/* ---------------- MODAL: BOOK DETAIL / BUY / RENT ---------------- */
function openBookModal(id){
  const book = books.find(b => b.id === id);
  if(!book) return;
  currentModalBookId = id;
  selectedRentType = '2weeks';
  renderModal(book);
  document.getElementById('modalRoot').hidden = false;
}

function renderModal(book){
  const avail = book.status === 'available' && book.stock > 0;
  const modal = document.getElementById('modalBody');
  modal.innerHTML = `
    <button class="modal-close" id="modalCloseBtn" aria-label="Закрыть">✕</button>
    <h3>${book.title}</h3>
    <div class="meta-line">${book.author} · ${book.year} · ${book.category}</div>
    <p class="desc">${book.description}</p>
    <div class="price-row">
      <span class="price">${fmtMoney(book.price)}</span>
      <span class="pill ${avail ? 'ok' : 'overdue'}">${avail ? 'Доступна · ' + book.stock + ' шт.' : 'Недоступна'}</span>
    </div>
    <div class="rent-options" id="rentOptions">
      ${Object.entries(DURATIONS).map(([key, d]) => `
        <div class="rent-opt ${key === selectedRentType ? 'selected' : ''}" data-key="${key}">
          <div class="label">${d.label}</div>
          <div class="val">${fmtMoney(Math.round(book.price * d.factor))}</div>
        </div>`).join('')}
    </div>
    <div class="modal-actions">
      <button class="btn primary" id="buyBtn" ${avail ? '' : 'disabled'}>Купить за ${fmtMoney(book.price)}</button>
      <button class="btn" id="rentBtn" ${avail ? '' : 'disabled'}>Взять в аренду</button>
    </div>
  `;

  document.getElementById('modalCloseBtn').onclick = closeModal;
  modal.querySelectorAll('.rent-opt').forEach(el => {
    el.addEventListener('click', () => {
      selectedRentType = el.dataset.key;
      renderModal(book);
    });
  });
  document.getElementById('buyBtn').onclick = () => handleBuy(book.id);
  document.getElementById('rentBtn').onclick = () => handleRent(book.id, selectedRentType);
}

function closeModal(){
  document.getElementById('modalRoot').hidden = true;
  currentModalBookId = null;
}

function handleBuy(id){
  const book = books.find(b => b.id === id);
  if(!book || book.status !== 'available' || book.stock <= 0) return;
  book.stock -= 1;
  if(book.stock === 0) book.status = 'unavailable';
  saveBooks();
  purchases.push({ id: 'p' + Date.now(), bookId: id, user: getUser(), date: new Date().toISOString(), price: book.price });
  savePurchases();
  toast(`Книга «${book.title}» куплена за ${fmtMoney(book.price)}`);
  closeModal();
  renderAll();
}

function handleRent(id, type){
  const book = books.find(b => b.id === id);
  if(!book || book.status !== 'available' || book.stock <= 0) return;
  const dur = DURATIONS[type];
  const start = new Date();
  const end = new Date(start.getTime() + dur.days*24*60*60*1000);

  book.stock -= 1;
  if(book.stock === 0) book.status = 'unavailable';
  saveBooks();

  rentals.push({
    id: 'r' + Date.now(),
    bookId: id,
    user: getUser(),
    type,
    start: start.toISOString(),
    end: end.toISOString(),
    reminded: false,
    returned: false,
  });
  saveRentals();
  toast(`Аренда «${book.title}» на ${dur.label} оформлена. Вернуть до ${end.toLocaleDateString('ru-RU')}`);
  closeModal();
  renderAll();
}

/* ---------------- RENDER: MY RENTALS ---------------- */
function renderMyRentals(){
  const container = document.getElementById('myRentals');
  const user = getUser();
  const mine = rentals.filter(r => r.user === user && !r.returned);
  if(mine.length === 0){
    container.innerHTML = '<p class="empty-note">У вас пока нет активных аренд.</p>';
    return;
  }
  container.innerHTML = mine.map(r => {
    const book = books.find(b => b.id === r.bookId);
    const daysLeft = daysBetween(r.end);
    let pillClass = 'ok', pillText = `осталось ${daysLeft} дн.`;
    if(daysLeft < 0){ pillClass = 'overdue'; pillText = `просрочено на ${Math.abs(daysLeft)} дн.`; }
    else if(daysLeft <= 3){ pillClass = 'soon'; pillText = `осталось ${daysLeft} дн.`; }
    return `
      <div class="rental-row">
        <div>
          <div class="r-title">${book ? book.title : '—'}</div>
          <div class="r-meta">${DURATIONS[r.type].label} · до ${new Date(r.end).toLocaleDateString('ru-RU')}</div>
        </div>
        <span class="pill ${pillClass}">${pillText}</span>
      </div>`;
  }).join('');
}

/* ---------------- ADMIN: BOOKS TABLE ---------------- */
function renderAdminTable(){
  const tbody = document.getElementById('adminTableBody');
  tbody.innerHTML = books.map(b => {
    const color = CATEGORY_COLORS[b.category] || '#6f2436';
    return `
      <tr data-id="${b.id}">
        <td><span class="mini-spine" style="background:${color}"></span></td>
        <td><input class="f-title" value="${b.title}"></td>
        <td><input class="f-author" value="${b.author}"></td>
        <td><input class="f-year" type="number" value="${b.year}" style="width:70px"></td>
        <td><input class="f-category" value="${b.category}"></td>
        <td><input class="f-price" type="number" value="${b.price}" style="width:80px"></td>
        <td>
          <select class="f-status">
            <option value="available" ${b.status==='available'?'selected':''}>Доступна</option>
            <option value="unavailable" ${b.status==='unavailable'?'selected':''}>Недоступна</option>
          </select>
        </td>
        <td><input class="f-stock" type="number" min="0" value="${b.stock}" style="width:60px"></td>
        <td class="row-actions">
          <button class="btn small" data-action="save">Сохранить</button>
          <button class="btn small danger" data-action="delete">Удалить</button>
        </td>
      </tr>`;
  }).join('');

  tbody.querySelectorAll('tr').forEach(tr => {
    const id = tr.dataset.id;
    tr.querySelector('[data-action="save"]').onclick = () => {
      const book = books.find(b => b.id === id);
      book.title = tr.querySelector('.f-title').value.trim();
      book.author = tr.querySelector('.f-author').value.trim();
      book.year = parseInt(tr.querySelector('.f-year').value, 10) || book.year;
      book.category = tr.querySelector('.f-category').value.trim();
      book.price = parseInt(tr.querySelector('.f-price').value, 10) || 0;
      book.status = tr.querySelector('.f-status').value;
      book.stock = Math.max(0, parseInt(tr.querySelector('.f-stock').value, 10) || 0);
      if(book.stock === 0) book.status = 'unavailable';
      saveBooks();
      toast(`«${book.title}» обновлена`);
      renderAll();
    };
    tr.querySelector('[data-action="delete"]').onclick = () => {
      const book = books.find(b => b.id === id);
      if(!confirm(`Удалить книгу «${book.title}»?`)) return;
      books = books.filter(b => b.id !== id);
      saveBooks();
      toast('Книга удалена');
      renderAll();
    };
  });
}

function addNewBook(){
  const id = 'b' + Date.now();
  books.push({
    id, title:'Новая книга', author:'Автор', year:new Date().getFullYear(),
    category:'Классика', price:500, status:'available', stock:1,
    description:'Описание книги.'
  });
  saveBooks();
  renderAll();
  toast('Новая книга добавлена — заполните карточку и нажмите «Сохранить»');
}

/* ---------------- ADMIN: RENTAL REMINDERS (auto) ---------------- */
function computeDueReminders(){
  // Автоматическая проверка: аренды, срок которых истекает через ≤3 дня, либо уже просрочены.
  return rentals
    .filter(r => !r.returned)
    .map(r => ({ ...r, daysLeft: daysBetween(r.end) }))
    .filter(r => r.daysLeft <= 3)
    .sort((a,b) => a.daysLeft - b.daysLeft);
}

function renderReminders(){
  const due = computeDueReminders();
  const list = document.getElementById('remindersList');
  const badge = document.getElementById('reminderBadge');

  if(due.length === 0){
    list.innerHTML = '<p class="empty-note">Нет аренд, требующих напоминания.</p>';
    badge.hidden = true;
  } else {
    badge.hidden = false;
    badge.textContent = due.length;
    list.innerHTML = due.map(r => {
      const book = books.find(b => b.id === r.bookId);
      const overdue = r.daysLeft < 0;
      const statusText = overdue ? `просрочено на ${Math.abs(r.daysLeft)} дн.` : `истекает через ${r.daysLeft} дн.`;
      return `
        <div class="reminder-row ${r.reminded ? 'reminded' : ''}">
          <div>
            <strong>${book ? book.title : '—'}</strong> — пользователь: ${r.user}
            <div class="r-meta">${statusText}, срок до ${new Date(r.end).toLocaleDateString('ru-RU')}</div>
          </div>
          <div class="row-actions">
            ${r.reminded
              ? '<span class="pill ok">Напоминание отправлено</span>'
              : `<button class="btn small" data-action="remind" data-id="${r.id}">Отправить напоминание</button>`}
            <button class="btn small ghost" data-action="return" data-id="${r.id}">Отметить возврат</button>
          </div>
        </div>`;
    }).join('');

    list.querySelectorAll('[data-action="remind"]').forEach(btn => {
      btn.onclick = () => {
        const r = rentals.find(x => x.id === btn.dataset.id);
        r.reminded = true;
        saveRentals();
        toast('Напоминание отправлено пользователю ' + r.user);
        renderReminders();
      };
    });
    list.querySelectorAll('[data-action="return"]').forEach(btn => {
      btn.onclick = () => {
        const r = rentals.find(x => x.id === btn.dataset.id);
        r.returned = true;
        const book = books.find(b => b.id === r.bookId);
        if(book){ book.stock += 1; if(book.stock > 0) book.status = 'available'; saveBooks(); }
        saveRentals();
        toast('Возврат зафиксирован, книга снова доступна');
        renderAll();
      };
    });
  }
}

/* ---------------- MODE SWITCH ---------------- */
function setMode(mode){
  document.getElementById('userView').hidden = mode !== 'user';
  document.getElementById('adminView').hidden = mode !== 'admin';
  document.querySelectorAll('.mode-btn').forEach(btn => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active);
  });
}

/* ---------------- MASTER RENDER ---------------- */
function renderAll(){
  populateFilterOptions();
  renderShelf();
  renderMyRentals();
  renderAdminTable();
  renderReminders();
}

/* ---------------- INIT ---------------- */
function init(){
  loadState();

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  document.getElementById('filterCategory').addEventListener('change', renderShelf);
  document.getElementById('filterAuthor').addEventListener('change', renderShelf);
  document.getElementById('sortYear').addEventListener('change', renderShelf);
  document.getElementById('searchBox').addEventListener('input', renderShelf);
  document.getElementById('currentUser').addEventListener('input', renderMyRentals);
  document.getElementById('addBookBtn').addEventListener('click', addNewBook);
  document.getElementById('modalBackdrop').addEventListener('click', closeModal);
  document.addEventListener('keydown', e => { if(e.key === 'Escape') closeModal(); });

  renderAll();

  // Автоматическая периодическая проверка напоминаний об аренде (симуляция крон-задачи в браузере).
  setInterval(renderReminders, 60000);
}

document.addEventListener('DOMContentLoaded', init);
