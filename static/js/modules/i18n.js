/**
 * Tajik / Russian language switch.
 * Tajik is written in the HTML (good for SEO and no-JS visitors);
 * Russian lives here. Elements opt in with:
 *   data-i18n="key"       -> textContent
 *   data-i18n-html="key"  -> innerHTML (trusted strings from this file only)
 *   data-i18n-ph="key"    -> placeholder
 *   data-i18n-aria="key"  -> aria-label
 * Placeholders {year} {p1} {p2} are filled from <body data-*>.
 */

const STORAGE_KEY = "saidgold-lang";

const RU = {
  skip: "Перейти к содержанию",
  "brand.tag": "Душанбе · с {year}",
  "nav.home": "Главная", "nav.about": "О нас", "nav.collections": "Категории",
  "nav.catalog": "Коллекция", "nav.tools": "Калькулятор", "nav.process": "Как купить",
  "nav.faq": "Вопросы", "nav.contact": "Контакты", "nav.login": "Войти",
  "nav.logout": "Выйти", "nav.admin": "Админка",
  "cta.write": "Написать",

  "hero.eyebrow": "Золотые украшения · Душанбе",
  "hero.title": "Золото, которое<br><em>передают из поколения</em> в поколение.",
  "hero.lead": "Кольца, колье, серьги и гарнитуры из золота 585 и 750 пробы. Смотрите коллекцию онлайн, узнайте цену и примерьте в магазине.",
  "hero.cta": "Смотреть коллекцию", "hero.ask": "Узнать цену",
  "hero.trust1": "год основания", "hero.trust2": "проба золота",
  "hero.trust3v": "Садбарг", "hero.trust3": "1-й этаж", "hero.badge": "Настоящее золото",
  "rates.today": "Цена золота сегодня", "unit.perGram": "сомони/г",

  "about.years": "лет с вами", "about.eyebrow": "О SAIDGOLD",
  "about.title": "Украшения — <em>для важных моментов.</em>",
  "about.p1": "С {year} года SAIDGOLD предлагает жителям Душанбе золотые украшения: от помолвочного кольца до свадебного гарнитура. Для каждого изделия мы указываем вес и пробу, чтобы ваш выбор был понятным и надёжным.",
  "about.p2": "Смотрите коллекцию на сайте, задайте вопрос в WhatsApp и приходите в магазин — наши консультанты помогут подобрать размер и дизайн.",
  "stats.years": "лет опыта", "stats.purity": "основная проба",
  "stats.products": "изделий на сайте", "stats.categories": "категорий",

  "col.eyebrow": "Категории", "col.title": "С чего <em>начнём?</em>",
  "col.lead": "Выберите категорию — её изделия появятся ниже.",
  "cat.eyebrow": "Коллекция SAIDGOLD", "cat.title": "Наша <em>коллекция</em>",
  "cat.search": "Поиск…", "cat.favOnly": "Избранное",
  "sort.new": "Сначала новые", "sort.asc": "Цена: по возрастанию", "sort.desc": "Цена: по убыванию",
  "cat.note": "Цена и вес взяты из данных магазина. Перед покупкой уточните их в магазине. «Образец» — демонстрационное изделие, цену уточняйте.",
  "cat.empty": "Ничего не найдено. Попробуйте другое слово или категорию.",
  "cat.reset": "Сбросить фильтры",

  "why.eyebrow": "Почему SAIDGOLD?", "why.title": "Доверие, <em>проверенное годами</em>",
  "why.1t": "Понятная проба", "why.1p": "Для каждого изделия указаны проба (585, 750) и вес — вы точно знаете, что покупаете.",
  "why.2t": "С {year} года", "why.2p": "Много лет на золотом рынке Душанбе — семьи возвращаются к нам за подарками и к свадьбе.",
  "why.3t": "Личная консультация", "why.3p": "Задайте вопрос в WhatsApp или Telegram — пришлём фото, вес и точную цену.",
  "why.4t": "Удобное место", "why.4p": "Садбарг Тиҷоратӣ Сентер, 1-й этаж — в центре города, легко найти.",

  "tools.eyebrow": "Полезные инструменты", "tools.title": "Перед покупкой — <em>посчитайте сами</em>",
  "tools.lead": "Узнайте примерную стоимость золота по весу и пробе и определите размер кольца дома.",
  "calc.title": "Калькулятор золота", "calc.sub": "Вес × цена за 1 грамм", "calc.purity": "Проба",
  "calc.weight": "Вес (грамм)", "calc.rate": "Цена за 1 грамм (сомони)", "calc.ratePh": "Например, 900",
  "calc.result": "Примерная стоимость",
  "calc.foot": "Это ориентировочный расчёт. Итоговая цена зависит от дизайна и работы мастера и определяется в магазине.",
  "ring.title": "Размер кольца", "ring.sub": "По своему кольцу или нитке",
  "ring.byDiameter": "По диаметру", "ring.byCirc": "По окружности",
  "ring.diameter": "Внутренний диаметр кольца (мм)", "ring.circumference": "Длина окружности пальца (мм)",
  "ring.your": "Ваш размер",
  "ring.foot": "Совет: оберните нитку вокруг пальца, измерьте её длину линейкой и выберите режим «окружность».",

  "proc.eyebrow": "Как купить", "proc.title": "Четыре шага <em>к своему выбору</em>",
  "proc.1t": "Смотрите", "proc.1p": "Просматривайте коллекцию на сайте и добавляйте понравившееся в «избранное».",
  "proc.2t": "Спросите", "proc.2p": "Нажмите кнопку WhatsApp — название изделия автоматически появится в сообщении.",
  "proc.3t": "Приходите", "proc.3p": "Приходите в Садбарг Тиҷоратӣ Сентер, примерьте изделие и проверьте вес.",
  "proc.4t": "Владейте", "proc.4p": "Покупайте спокойно — золото останется с вами на долгие годы.",

  "rev.eyebrow": "Отзывы клиентов", "rev.title": "Те, кто <em>нам доверился</em>",

  "faq.eyebrow": "Частые вопросы", "faq.title": "Ответы на <em>ваши вопросы</em>",
  "faq.lead": "Не нашли ответ? Напишите нам — ответим быстро.", "faq.ask": "Задать вопрос",
  "faq.q1": "Можно ли купить онлайн на сайте?",
  "faq.a1": "Сейчас сайт предназначен для просмотра коллекции. Спросите о понравившемся изделии в WhatsApp или приходите в магазин — мы отложим его для вас.",
  "faq.q2": "Чем отличаются пробы 585 и 750?",
  "faq.a2": "Число показывает долю чистого золота из 1000: 585 — 58,5% золота, 750 — 75%. Проба 750 желтее и дороже, 585 — прочнее и удобнее на каждый день.",
  "faq.q3": "От чего зависит цена изделия?",
  "faq.a3": "От веса, пробы, цены золота на день и сложности дизайна. Примерную цену покажет «Калькулятор золота»; точную назовут в магазине.",
  "faq.q4": "Я не знаю размер кольца. Что делать?",
  "faq.a4": "Воспользуйтесь инструментом «Размер кольца» на этой странице или приходите в магазин — мы точно измерим размер специальным инструментом.",
  "faq.q5": "Где находится магазин?",
  "faq.a5": "Душанбе, Садбарг Тиҷоратӣ Сентер, 1-й этаж, у главного входа. Маршрут — на карте в разделе «Контакты».",
  "faq.q6": "Как быстро с вами связаться?",
  "faq.a6": "Позвоните по номеру {p1} или {p2}, либо напишите в WhatsApp и Telegram. Можно заполнить форму ниже — мы перезвоним сами.",

  "contact.eyebrow": "Ждём вас", "contact.title": "Встретимся <em>в магазине</em>",
  "contact.address": "Адрес", "contact.addressV": "Садбарг Тиҷоратӣ Сентер, 1-й этаж",
  "contact.addressN": "Душанбе · у главного входа", "contact.phone": "Телефон",
  "contact.map": "Открыть в Google Maps",
  "form.title": "Хотите обратный звонок?",
  "form.lead": "Оставьте номер — консультант перезвонит в рабочее время.",
  "form.name": "Ваше имя", "form.namePh": "Например, Мадина", "form.phone": "Телефон",
  "form.product": "Изделие (необязательно)", "form.productPh": "Например, кольцо 585",
  "form.message": "Сообщение (необязательно)", "form.messagePh": "Напишите ваш вопрос",
  "form.submit": "Отправить", "form.privacy": "Ваш номер используется только для связи с вами.",

  "cta.title": "Выберите своё золото <em>сегодня</em>", "cta.catalog": "К коллекции",
  "footer.about": "Золотые украшения для свадьбы, подарка и на каждый день. Садбарг Тиҷоратӣ Сентер, Душанбе.",
  "footer.nav": "Страницы", "footer.contact": "Контакты", "footer.social": "Соцсети",
  "footer.rights": "Все права защищены", "footer.top": "Наверх ↑",
  "fav.title": "Избранное", "fav.send": "Отправить список в WhatsApp",

  // Auth pages
  "auth.back": "На главную",
  "auth.regTitle": "Регистрация", "auth.regIntro": "Создайте аккаунт, чтобы сохранять избранное и получать новости магазина.",
  "auth.name": "Ваше имя", "auth.password": "Пароль", "auth.passwordHint": "Не менее 8 символов, не только цифры.",
  "auth.create": "Создать аккаунт", "auth.haveAccount": "Уже есть аккаунт?", "auth.signIn": "Войти",
  "auth.loginTitle": "Вход", "auth.loginIntro": "Введите email или имя пользователя и пароль.",
  "auth.login": "Email или имя пользователя", "auth.noAccount": "Нет аккаунта?", "auth.register": "Зарегистрируйтесь",
  "auth.loginBtn": "Войти", "auth.confirmTitle": "Код из email",
  "auth.confirmIntro": "Введите 5-значный код. Он действует 10 минут.", "auth.code": "Код подтверждения",
  "auth.confirmBtn": "Подтвердить", "auth.resend": "Отправить новый код", "auth.backReg": "Вернуться к регистрации",
  "auth.storyReg": "Каждый блеск <em>хранит свою историю.</em>",
  "auth.storyLogin": "Найдите <em>своё сияние.</em>",
  "auth.storyConfirm": "Подтвердите <em>ваш аккаунт.</em>",
  "auth.showPw": "Показать пароль",
};

/* Strings created by JavaScript, in both languages. */
const DYNAMIC = {
  tg: {
    "cat.all": "Ҳама", "cat.count": "{n} маҳсулот", "cat.sample": "Намуна",
    "cat.items": "{n} маҳсулот", "cat.titleOf": "{name} <em>SAIDGOLD</em>",
    "card.weight": "Вазн", "card.purity": "Намуна", "card.ask": "Нархро пурсед", "card.more": "Тафсилот",
    "card.sale": "−{n}%", "unit.g": "г", "unit.som": "сомонӣ",
    "fav.label": "Дӯстдоштаҳо", "fav.add": "Ба дӯстдоштаҳо илова шуд", "fav.remove": "Аз дӯстдоштаҳо хориҷ шуд",
    "fav.addAria": "Ба дӯстдоштаҳо илова кардан", "fav.removeAria": "Аз дӯстдоштаҳо хориҷ кардан",
    "fav.empty": "Ҳоло холӣ аст. Дар маҳсулоти писандида ♡-ро пахш кунед.",
    "detail.ask": "Дар WhatsApp пурсидан", "detail.call": "Занг задан", "detail.callback": "Занги баргашт",
    "detail.price": "Нарх", "detail.size": "Андоза", "detail.share": "Пайванд",
    "detail.note": "Нарх ва вазнро дар мағоза тасдиқ кунед. Фармоиши онлайн ҳоло дастрас нест.",
    "detail.sampleDesc": "Ин маҳсулоти намунавӣ аст. Барои дидани моделҳои монанд ва нархи дақиқ ба мо нависед.",
    "detail.copied": "Пайванд нусхабардорӣ шуд",
    "wa.product": "Салом! Ба ман «{name}» ({cat}) писанд омад. Нарх ва мавҷудияташро гуфта метавонед?",
    "wa.list": "Салом! Ба ман ин маҳсулот писанд омаданд:",
    "calc.pure": "Тиллои соф: {g} г", "calc.rateFrom": "Нархи имрӯзаи мағоза барои {p}",
    "calc.rateNone": "Нархи 1 граммро аз мағоза пурсед ва ин ҷо нависед.",
    "ring.diameter": "Диаметри дохилии ангуштарин (мм)", "ring.circumference": "Дарозии давраи ангушт (мм)",
    "form.sending": "Фиристода истодааст…", "form.ok": "Ташаккур! Мо ба зудӣ ба шумо занг мезанем.",
    "form.fail": "Хатогӣ рӯй дод. Лутфан занг занед ё дар WhatsApp нависед.",
    "form.errName": "Номи худро нависед.", "form.errPhone": "Рақамро дуруст нависед, масалан 918 70 10 01.",
    "auth.errName": "Номро ворид кунед.", "auth.errEmail": "Email-ро дуруст ворид кунед.",
    "auth.errPassword": "Рамз бояд камаш 8 аломат дошта бошад.", "auth.errPasswordDigits": "Рамз набояд танҳо аз рақамҳо иборат бошад.",
    "auth.errLogin": "Email ё номи корбарро ворид кунед.", "auth.errCode": "Рамзи 5-рақамаро ворид кунед.",
    "auth.errPasswordEmpty": "Рамзро ворид кунед.",
  },
  ru: {
    "cat.all": "Все", "cat.count": "{n} изд.", "cat.sample": "Образец",
    "cat.items": "{n} изд.", "cat.titleOf": "{name} <em>SAIDGOLD</em>",
    "card.weight": "Вес", "card.purity": "Проба", "card.ask": "Цена по запросу", "card.more": "Подробнее",
    "card.sale": "−{n}%", "unit.g": "г", "unit.som": "сомони",
    "fav.label": "Избранное", "fav.add": "Добавлено в избранное", "fav.remove": "Удалено из избранного",
    "fav.addAria": "Добавить в избранное", "fav.removeAria": "Удалить из избранного",
    "fav.empty": "Пока пусто. Нажмите ♡ на понравившемся изделии.",
    "detail.ask": "Спросить в WhatsApp", "detail.call": "Позвонить", "detail.callback": "Обратный звонок",
    "detail.price": "Цена", "detail.size": "Размер", "detail.share": "Ссылка",
    "detail.note": "Уточните цену и вес в магазине. Онлайн-заказ пока недоступен.",
    "detail.sampleDesc": "Это демонстрационное изделие. Напишите нам, чтобы увидеть похожие модели и узнать точную цену.",
    "detail.copied": "Ссылка скопирована",
    "wa.product": "Здравствуйте! Мне понравилось «{name}» ({cat}). Подскажите цену и наличие?",
    "wa.list": "Здравствуйте! Мне понравились эти изделия:",
    "calc.pure": "Чистое золото: {g} г", "calc.rateFrom": "Сегодняшняя цена магазина для {p}",
    "calc.rateNone": "Узнайте цену за 1 грамм в магазине и введите её здесь.",
    "ring.diameter": "Внутренний диаметр кольца (мм)", "ring.circumference": "Длина окружности пальца (мм)",
    "form.sending": "Отправка…", "form.ok": "Спасибо! Мы скоро вам перезвоним.",
    "form.fail": "Произошла ошибка. Пожалуйста, позвоните или напишите в WhatsApp.",
    "form.errName": "Укажите ваше имя.", "form.errPhone": "Введите номер правильно, например 918 70 10 01.",
    "auth.errName": "Введите имя.", "auth.errEmail": "Введите корректный email.",
    "auth.errPassword": "Пароль должен содержать не менее 8 символов.", "auth.errPasswordDigits": "Пароль не должен состоять только из цифр.",
    "auth.errLogin": "Введите email или имя пользователя.", "auth.errCode": "Введите 5-значный код.",
    "auth.errPasswordEmpty": "Введите пароль.",
  },
};

const ATTRS = [
  ["data-i18n", (el, v) => { el.textContent = v; }, (el) => el.textContent],
  ["data-i18n-html", (el, v) => { el.innerHTML = v; }, (el) => el.innerHTML],
  ["data-i18n-ph", (el, v) => { el.placeholder = v; }, (el) => el.placeholder],
  ["data-i18n-aria", (el, v) => el.setAttribute("aria-label", v), (el) => el.getAttribute("aria-label") || ""],
];

const originals = new WeakMap();
const listeners = new Set();
let current = "tg";

function fill(text, vars = {}) {
  const data = { ...document.body.dataset, year: document.body.dataset.founded,
    p1: document.body.dataset.phone1, p2: document.body.dataset.phone2, ...vars };
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in data && data[name] != null ? data[name] : match));
}

export function t(key, vars) {
  const table = DYNAMIC[current] || DYNAMIC.tg;
  return fill(table[key] ?? DYNAMIC.tg[key] ?? key, vars);
}

export const getLang = () => current;
export const onLangChange = (fn) => listeners.add(fn);

function translateTree(root = document) {
  ATTRS.forEach(([attr, write, read]) => {
    root.querySelectorAll(`[${attr}]`).forEach((el) => {
      let saved = originals.get(el);
      if (!saved) { saved = {}; originals.set(el, saved); }
      if (!(attr in saved)) saved[attr] = read(el);
      const key = el.getAttribute(attr);
      const value = current === "ru" && RU[key] ? fill(RU[key]) : saved[attr];
      write(el, value);
    });
  });
}

export function setLang(lang) {
  current = lang === "ru" ? "ru" : "tg";
  document.documentElement.lang = current === "ru" ? "ru" : "tg";
  try { localStorage.setItem(STORAGE_KEY, current); } catch { /* private mode */ }
  translateTree();
  document.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.lang === current));
  });
  listeners.forEach((fn) => fn(current));
}

export function initI18n() {
  let saved = "tg";
  try { saved = localStorage.getItem(STORAGE_KEY) || "tg"; } catch { /* ignore */ }
  document.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.addEventListener("click", () => setLang(btn.dataset.lang));
  });
  if (saved === "ru") setLang("ru");
}
