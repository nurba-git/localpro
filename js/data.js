/* LocalPro demo data: sample specialists in the pilot city (Almaty). Not real people. */
window.CATS = [
  { id: 'plumbing', icon: 'plumbing' },
  { id: 'electrical', icon: 'electrical' },
  { id: 'cleaning', icon: 'cleaning' },
  { id: 'handyman', icon: 'handyman' },
  { id: 'appliances', icon: 'appliances' },
  { id: 'beauty', icon: 'beauty' },
  { id: 'tutoring', icon: 'tutoring' },
  { id: 'moving', icon: 'moving' }
];

const S = (id, ru, kk, en, price) => ({ id, name: { ru, kk, en }, price });
const N = (en, ru, kk) => ({ en, ru, kk });
const D = (en, ru, kk) => ({ en, ru, kk });

window.SPECS = [
  { id: 'aidar', name: N('Aidar Kassymov', 'Айдар Касымов', 'Айдар Қасымов'), cat: 'plumbing', rating: 4.9, reviews: 128, years: 8, jobs: 312, onTime: 98, km: 2.4, district: 'bostandyk', callout: 1500, reply: 15,
    hours: ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00', '18:30', '20:00'],
    services: [S('leak', 'Устранение протечки', 'Ағуды жөндеу', 'Leak repair', 6500), S('tap', 'Установка смесителя', 'Шүмек орнату', 'Tap or mixer installation', 5000), S('toilet', 'Установка унитаза', 'Унитаз орнату', 'Toilet installation', 12000), S('heater', 'Обслуживание бойлера', 'Су жылытқыш күтімі', 'Water heater service', 9000)],
    about: D('Fixing leaks, installing taps, toilets and water heaters. I bring all tools and common parts, and give a 6-month guarantee on my work. I speak Kazakh and Russian.', 'Устраняю протечки, ставлю смесители, унитазы и водонагреватели. Привожу все инструменты и ходовые детали, даю гарантию 6 месяцев. Говорю на казахском и русском.', 'Ағуды жөндеймін, араластырғыш, унитаз және су жылытқыш орнатамын. Барлық құрал мен жиі керек бөлшектерді өзім әкелемін, жұмысыма 6 ай кепілдік беремін. Қазақша және орысша сөйлеймін.') },
  { id: 'yerlan', name: N('Yerlan Abenov', 'Ерлан Абенов', 'Ерлан Әбенов'), cat: 'plumbing', rating: 4.8, reviews: 214, years: 12, jobs: 540, onTime: 96, km: 3.1, district: 'almaly', callout: 1500, reply: 30,
    hours: ['08:00', '10:00', '12:00', '14:00', '16:30', '18:00'],
    services: [S('leak', 'Устранение протечки', 'Ағуды жөндеу', 'Leak repair', 8000), S('drain', 'Прочистка слива', 'Ағынды тазалау', 'Drain cleaning', 7000), S('tap', 'Установка смесителя', 'Шүмек орнату', 'Tap or mixer installation', 6000)],
    about: D('Twelve years in plumbing: pipes, drains, boilers. Clean work and a fixed price before I start.', 'Двенадцать лет в сантехнике: трубы, канализация, бойлеры. Аккуратно и с фиксированной ценой до начала работ.', 'Сантехникада он екі жыл: құбыр, кәріз, бойлер. Ұқыпты, жұмыс басталмай тұрып бағасы белгіленеді.') },
  { id: 'timur', name: N('Timur Ospanov', 'Тимур Оспанов', 'Тимур Оспанов'), cat: 'plumbing', rating: 4.6, reviews: 37, years: 3, jobs: 64, onTime: 94, km: 1.2, district: 'bostandyk', callout: 1000, reply: 10,
    hours: ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00'],
    services: [S('leak', 'Устранение протечки', 'Ағуды жөндеу', 'Leak repair', 5000), S('drain', 'Прочистка слива', 'Ағынды тазалау', 'Drain cleaning', 5500), S('tap', 'Установка смесителя', 'Шүмек орнату', 'Tap or mixer installation', 4500)],
    about: D('Young plumber, fast to arrive in Bostandyk and Medeu districts. Small jobs welcome.', 'Молодой сантехник, быстро приезжаю в Бостандыкский и Медеуский районы. Берусь за небольшие работы.', 'Жас сантехникпін, Бостандық пен Медеу аудандарына тез келемін. Шағын жұмыстарды да аламын.') },
  { id: 'bolat', name: N('Bolat Iskakov', 'Болат Искаков', 'Болат Ысқақов'), cat: 'plumbing', rating: 4.7, reviews: 52, years: 7, jobs: 150, onTime: 97, km: 4.6, district: 'auezov', callout: 1500, reply: 20,
    hours: ['10:00', '12:30', '15:00', '17:30'],
    services: [S('heater', 'Обслуживание бойлера', 'Су жылытқыш күтімі', 'Water heater service', 8500), S('toilet', 'Установка унитаза', 'Унитаз орнату', 'Toilet installation', 11000), S('leak', 'Устранение протечки', 'Ағуды жөндеу', 'Leak repair', 7500)],
    about: D('Water heaters and bathroom installation. Certified for gas-free boilers.', 'Водонагреватели и установка сантехники в ванной. Сертификат на электрические бойлеры.', 'Су жылытқыштар және ваннаға сантехника орнату. Электр бойлерлеріне сертификатым бар.') },
  { id: 'ruslan', name: N('Ruslan Nurgali', 'Руслан Нургали', 'Руслан Нұрғали'), cat: 'electrical', rating: 4.7, reviews: 88, years: 10, jobs: 260, onTime: 95, km: 2.4, district: 'medeu', callout: 1500, reply: 25,
    hours: ['09:00', '11:00', '14:00', '16:00', '18:00'],
    services: [S('socket', 'Установка розетки', 'Розетка орнату', 'Socket installation', 4000), S('light', 'Монтаж светильника', 'Шам орнату', 'Light fitting', 5000), S('wiring', 'Диагностика проводки', 'Сымды тексеру', 'Wiring check', 7000)],
    about: D('Sockets, lights and wiring checks. I test everything with a multimeter before I leave.', 'Розетки, свет и проверка проводки. Перед уходом всё проверяю мультиметром.', 'Розетка, жарық және сым тексеру. Кетер алдында бәрін мультиметрмен тексеремін.') },
  { id: 'askar', name: N('Askar Bekov', 'Аскар Беков', 'Асқар Беков'), cat: 'electrical', rating: 4.9, reviews: 61, years: 6, jobs: 140, onTime: 99, km: 5.8, district: 'nauryzbay', callout: 2000, reply: 15,
    hours: ['10:00', '13:00', '16:00', '19:00'],
    services: [S('wiring', 'Диагностика проводки', 'Сымды тексеру', 'Wiring check', 6500), S('socket', 'Установка розетки', 'Розетка орнату', 'Socket installation', 3500), S('panel', 'Замена автомата', 'Автоматты ауыстыру', 'Circuit breaker replacement', 9000)],
    about: D('Licensed electrician. Panels, breakers and safe wiring for new apartments.', 'Электрик с допуском. Щиты, автоматы и безопасная проводка в новостройках.', 'Рұқсаты бар электрик. Жаңа үйлерде щит, автомат және қауіпсіз сым тарту.') },
  { id: 'dana', name: N('Dana Seitova', 'Дана Сеитова', 'Дана Сейітова'), cat: 'cleaning', rating: 4.8, reviews: 96, years: 5, jobs: 410, onTime: 97, km: 1.8, district: 'almaly', callout: 0, reply: 20,
    hours: ['09:00', '12:00', '15:00'],
    services: [S('regular', 'Уборка, 2 комнаты', 'Тазалау, 2 бөлме', 'Cleaning, 2 rooms', 12000), S('deep', 'Генеральная уборка, 2 комнаты', 'Жалпы тазалау, 2 бөлме', 'Deep cleaning, 2 rooms', 18000), S('windows', 'Мойка окон', 'Терезе жуу', 'Window cleaning', 8000)],
    about: D('Home cleaning with my own eco products and equipment. About 3 hours for a 2-room flat.', 'Уборка квартир своими экосредствами и инвентарём. Двухкомнатная квартира — около 3 часов.', 'Өз экоқұралдарыммен пәтер тазалаймын. Екі бөлмелі пәтер — шамамен 3 сағат.') },
  { id: 'gulnar', name: N('Gulnar Akhmetova', 'Гульнар Ахметова', 'Гүлнар Ахметова'), cat: 'cleaning', rating: 4.9, reviews: 143, years: 9, jobs: 620, onTime: 99, km: 3.5, district: 'bostandyk', callout: 0, reply: 30,
    hours: ['08:30', '11:30', '14:30', '17:30'],
    services: [S('regular', 'Уборка, 2 комнаты', 'Тазалау, 2 бөлме', 'Cleaning, 2 rooms', 14000), S('deep', 'Генеральная уборка, 2 комнаты', 'Жалпы тазалау, 2 бөлме', 'Deep cleaning, 2 rooms', 20000), S('after', 'Уборка после ремонта', 'Жөндеуден кейін тазалау', 'After-renovation cleaning', 26000)],
    about: D('Careful deep cleaning and after-renovation cleaning. Regular clients get a fixed day.', 'Генеральная уборка и уборка после ремонта. Постоянным клиентам — фиксированный день.', 'Жалпы тазалау және жөндеуден кейін тазалау. Тұрақты клиенттерге белгіленген күн.') },
  { id: 'nurlan', name: N('Nurlan Sadykov', 'Нурлан Садыков', 'Нұрлан Садықов'), cat: 'handyman', rating: 4.6, reviews: 44, years: 4, jobs: 120, onTime: 93, km: 2.9, district: 'auezov', callout: 1000, reply: 15,
    hours: ['10:00', '12:00', '14:00', '16:00', '18:00', '20:00'],
    services: [S('furniture', 'Сборка мебели', 'Жиһаз құрастыру', 'Furniture assembly', 5000), S('mount', 'Повесить полку или ТВ', 'Сөре не ТД ілу', 'Shelf or TV mounting', 4000), S('door', 'Регулировка дверей', 'Есікті реттеу', 'Door adjustment', 3500)],
    about: D('Furniture assembly, shelves, TVs and small fixes around the flat. One-hour minimum.', 'Сборка мебели, полки, телевизоры и мелкий ремонт по дому. Минимум час работы.', 'Жиһаз құрастыру, сөре, теледидар және үйдегі ұсақ жөндеу. Ең аз — бір сағат.') },
  { id: 'marat', name: N('Marat Zhunusov', 'Марат Жунусов', 'Марат Жүнісов'), cat: 'appliances', rating: 4.8, reviews: 70, years: 11, jobs: 330, onTime: 96, km: 4.1, district: 'medeu', callout: 2000, reply: 30,
    hours: ['09:00', '12:00', '15:00', '18:00'],
    services: [S('washer', 'Ремонт стиральной машины', 'Кір жуғыш машина жөндеу', 'Washing machine repair', 9000), S('fridge', 'Ремонт холодильника', 'Тоңазытқыш жөндеу', 'Fridge repair', 10000), S('diag', 'Диагностика техники', 'Техника диагностикасы', 'Appliance diagnostics', 3000)],
    about: D('Washing machines, fridges and dishwashers. Original parts, 3-month warranty.', 'Стиральные машины, холодильники и посудомойки. Оригинальные детали, гарантия 3 месяца.', 'Кір жуғыш, тоңазытқыш және ыдыс жуғыш машиналар. Түпнұсқа бөлшектер, 3 ай кепілдік.') },
  { id: 'aizhan', name: N('Aizhan Tulegenova', 'Айжан Тулегенова', 'Айжан Төлегенова'), cat: 'beauty', rating: 4.9, reviews: 201, years: 7, jobs: 900, onTime: 98, km: 1.5, district: 'almaly', callout: 0, reply: 10,
    hours: ['10:00', '11:30', '13:00', '15:00', '16:30', '18:00', '19:30'],
    services: [S('mani', 'Маникюр с покрытием', 'Жабынды маникюр', 'Manicure with gel polish', 6000), S('hair', 'Стрижка', 'Шаш қию', 'Haircut', 7000), S('makeup', 'Макияж', 'Макияж', 'Make-up', 10000)],
    about: D('Manicure, haircuts and make-up at your home. Sterilised tools for every client.', 'Маникюр, стрижки и макияж у вас дома. Стерильные инструменты для каждого клиента.', 'Маникюр, шаш қию және макияж үйіңізде. Әр клиентке стерильді құралдар.') },
  { id: 'aliya', name: N('Aliya Bekova', 'Алия Бекова', 'Әлия Бекова'), cat: 'tutoring', rating: 5.0, reviews: 64, years: 6, jobs: 380, onTime: 100, km: 2.2, district: 'bostandyk', callout: 0, reply: 20,
    hours: ['15:00', '16:30', '18:00', '19:30'],
    services: [S('math', 'Математика, 60 мин', 'Математика, 60 мин', 'Math, 60 min', 6000), S('ent', 'Подготовка к ЕНТ, 90 мин', 'ҰБТ-ға дайындық, 90 мин', 'UNT exam prep, 90 min', 9000), S('eng', 'Английский, 60 мин', 'Ағылшын тілі, 60 мин', 'English, 60 min', 7000)],
    about: D('Math teacher for grades 5–11 and UNT preparation. Lessons in Kazakh, Russian or English.', 'Учитель математики для 5–11 классов и подготовка к ЕНТ. Занятия на казахском, русском или английском.', '5–11 сыныптарға математика мұғалімі және ҰБТ-ға дайындық. Сабақ қазақ, орыс не ағылшын тілінде.') },
  { id: 'daniyar', name: N('Daniyar Omarov', 'Данияр Омаров', 'Данияр Омаров'), cat: 'moving', rating: 4.7, reviews: 39, years: 5, jobs: 170, onTime: 95, km: 6.3, district: 'zhetysu', callout: 0, reply: 15,
    hours: ['08:00', '11:00', '14:00', '17:00'],
    services: [S('small', 'Небольшой переезд', 'Шағын көшу', 'Small move', 15000), S('van', 'Газель + 2 грузчика, час', 'Газель + 2 жүкші, сағат', 'Van + 2 movers, per hour', 9000), S('lift', 'Подъём мебели', 'Жиһазды көтеру', 'Furniture lifting', 6000)],
    about: D('Van with two movers. Packing material included, careful with furniture.', 'Газель и два грузчика. Упаковка включена, аккуратно с мебелью.', 'Газель және екі жүкші. Орау материалы кіреді, жиһазға ұқыпты.') }
];

window.DISTRICTS = {
  bostandyk: N('Bostandyk', 'Бостандыкский р-н', 'Бостандық ауданы'),
  almaly: N('Almaly', 'Алмалинский р-н', 'Алмалы ауданы'),
  auezov: N('Auezov', 'Ауэзовский р-н', 'Әуезов ауданы'),
  medeu: N('Medeu', 'Медеуский р-н', 'Медеу ауданы'),
  nauryzbay: N('Nauryzbay', 'Наурызбайский р-н', 'Наурызбай ауданы'),
  zhetysu: N('Zhetysu', 'Жетысуский р-н', 'Жетісу ауданы')
};

/* Review pool: shown on profiles, authors are sample first names */
window.REVIEWS = [
  { a: N('Madina S.', 'Мадина С.', 'Мадина С.'), s: 5, t: D('Came on time, fixed the problem in 40 minutes and left everything clean. The price was exactly as shown.', 'Пришёл вовремя, всё сделал за 40 минут и убрал за собой. Цена — ровно как в профиле.', 'Уақытында келді, 40 минутта бәрін жасап, артын жинап кетті. Бағасы профильдегідей.') },
  { a: N('Arman T.', 'Арман Т.', 'Арман Т.'), s: 5, t: D('Polite and fast. Explained what was wrong and showed the old part.', 'Вежливо и быстро. Объяснил, в чём была проблема, и показал старую деталь.', 'Сыпайы әрі жылдам. Не болғанын түсіндіріп, ескі бөлшекті көрсетті.') },
  { a: N('Gulnara K.', 'Гульнара К.', 'Гүлнара К.'), s: 4, t: D('Good work. Came 15 minutes late but warned me in advance.', 'Хорошая работа. Опоздал на 15 минут, но заранее предупредил.', 'Жақсы жұмыс. 15 минутқа кешікті, бірақ алдын ала ескертті.') },
  { a: N('Daulet M.', 'Даулет М.', 'Дәулет М.'), s: 5, t: D('Booked in the evening for the next morning. Everything as agreed, will book again.', 'Записался вечером на утро. Всё как договорились, обращусь ещё.', 'Кешке таңертеңге жазылдым. Бәрі келісілгендей, тағы жазыламын.') }
];
