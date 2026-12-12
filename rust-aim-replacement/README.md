# Полная Rust-сборка с новым аимом 0.9.8

Сохранённого отдельного файла Rust без аима в доступных ветках и рабочих
каталогах не обнаружено. Эта сборка заново очищает текущий мод и компилирует
остальные функции в отдельный Wasm-профиль. Исходная папка `rust-mod` и прежний
канал автообновления не перезаписываются.

Удалены старые ILM/BBY, адаптер, Rust-модули расчёта движения/перехвата,
выбор цели, вращение/Jitter, автоогонь и копейный аим. Их настройки, сохранение
отдельного профиля аима, меню, бинды и точки подключения также удалены.
Не устанавливаются 11 прежних игровых хуков: история позиций/удалений старого
движка, подмена углов и владения направлением, обработчики выстрела/отпускания,
движения и старых сбросов сессии, отдельный транспорт команд аима.
Из JS-моста удалены вспомогательные функции старых расчётов и выбора цели.
Готовый Wasm содержит 182 функции оставшихся собственных модулей.

Встроен JS-модуль 0.9.8, закреплённый в
`aim-0.9.8.js` по SHA-256
`23f60e580f9a8940af7c7e34e28c6140a8f7c8bd11a6b45049ad486082b4ae56`.
Он использует собственные подключения к нативным числовым наблюдениям,
камере и вводу. Включение — пробел, выбор — ближайший к курсору противник,
союзники своего игрового клана исключаются. Одна тонкая линия соединяет точку выхода снаряда с точкой упреждения;
хитбоксы, окружности, следы движения, стрелки и телеметрия аима удалены.
Слой остаётся прозрачным, обновляется каждый кадр и после новых координат цели и очищает только
прежнюю область линии. В 0.9.7 обновлена оценка текущей скорости при устойчивом разгоне/торможении
на прямой: короткий квадратичный тренд даёт производную в последней позиции.
Разгон в будущее не продолжается. При повороте, остановке, шуме или слабом
подтверждении остаётся прежняя оценка. Круг и стрейф сохраняют отдельные модели.
После смены оружия сразу выбирается текущий профиль, включая его замеры
скорости; старый профиль АК не применяется к лазеру. Настройки задержки,
номинальные скорости и калибровка смещения ствола не подменены. Слева отображается AimBot — ВКЛ/ВЫКЛ.

Меню остальных функций открывается H. Сохранены визуальные функции,
клановые цвета, список игроков, зум, лут, автостройка, AutoTake, двери,
настройки и управление входом/восстановлением соединения. Сборщик сохраняет
ускоренный сбор объектов с кешированием,
отбор объектов под курсором и кеш списка игроков. Основной canvas перерисовывается в каждом
нативном кадре с текущей камерой; сбор объектов ограничен интервалом 30 мс.
Это устраняет исчезновение визуалов между кадрами. Прежнее сохранённое открытие меню на M заменяется на H. Клавиша аима по умолчанию —
пробел. H → Keyboard → AimBot: нажать поле, затем нужную клавишу.
Привязка сохраняется, прежняя клавиша освобождается. Конфликты с другими
биндами обрабатываются общим механизмом настроек. Сохранены сетевые логи, проверка входа и восстановление соединения
для остальных функций мода. Исторический ключ общих
настроек `DevastILM:settings:v3` оставлен для совместимости; старые настройки
аима из него не импортируются, отдельное хранилище аима не используется.

SAutoLoot (X) выбирает ближайший доступный предмет в радиусе подбора
независимо от положения курсора; сохраняет фильтр предметов и интервал 200 мс.
FAutoLoot (Q) сохраняет ограничение пачки до 8 команд за 25 мс.
Режимы взаимоисключающие.

Масштаб теперь зависит только от `Zoom → View scale` и размера окна.
Поправки масштаба от зон, данжей и событий окружения не применяются при
работающем моде. Нативный пересчёт ширины/высоты видимой области сохранён;
аим и визуалы используют ту же камеру. Без установленного мода остаётся
прежняя формула игры.

Ранний запуск интерфейса игры дожидается DOMContentLoaded: при загрузке
из кеша контейнер редактора больше не инициализируется до своих дочерних узлов.

## Установка

Импортировать `Devast-io-Rust-New-Aim-0.9.7.json` целиком в Resource Override.
Отключить старую Rust-группу/её автообновлятор, прежние подмены игрового JS,
отдельный аим и отдельный загрузчик отключения анимаций. Оставить одну новую
группу, все её пять правил включёнными, перезагрузить игру. Пак скинов можно
подключать отдельно. В этом JSON пользовательского пака нет.

Это полный игровой JS с Rust/Wasm и встроенным аимом. Выполнять его поверх
уже запущенной игры не нужно. Нативная база закреплена на игровом JS
`rQB3c3ka82zrO6gW2.js`; неизвестное обновление игры требует повторной проверки.

## Анимации отдельно

В текущем клиенте отключение анимаций не встроено: нативные анимации работают
по умолчанию. Фиксированный ручной зум сохранён отдельным изменением камеры.

Для серверной сборки импортировать обновлённый `Devast-io-Rust-Key-Loader.json`
вместо старого загрузчика. По желанию импортировать отдельный
`Devast-io-Animations-Optional.json` и включить его группу. После переключения
группы перезагрузить игру. Старый пакет анимаций, который подменяет главный
JS игры, нужно отключить: одновременно подменять один ресурс двумя группами нельзя.

Новый дополнительный JSON использует `fileInject` в head, регистрирует
преобразование и не заменяет игровые JS/текстуры/стили. В загрузчике сначала
проверяется ключ и SHA-256 закрытого клиента, только потом применяется
локально установленный модуль. В основной сборке нет самих анимационных
патчей. При неизвестной версии клиента дополнительный модуль оставляет
обычные анимации и пишет предупреждение вместо незапуска игры.

`optional-motion.cjs` собирает 36 независимых изменений прежнего профиля
(37 замен текста: у камеры две точки), исключая обязательную фиксацию зума.
`optional-motion.test.cjs` проверяет нативную базу, независимый JSON,
совпадение точного результата, сохранение аима/зума и безопасный отказ
на неизвестном клиенте. `OPTIONAL_ANIMATIONS=1 node rust-aim-replacement/browser.test.cjs`
проверяет полный изменённый клиент в контролируемой сцене.

## Ручные настройки аима 0.9.8

Меню H → AimBot. Значения сохраняются в `DevastAim:tuning:v1` отдельно от
старого Rust-аима. «Сбросить настройки» возвращает нейтральные значения.

| Настройка | Значение по умолчанию | Действие |
| --- | --- | --- |
| Дистанция (0 = авто) | 0 | Дальность захвата; 0 — дальность текущего оружия. Физическая дальность снаряда остаётся ограничением. |
| Коэф. упреждения (`distanceCoefficient`) | 1 | Множитель горизонта движения цели во время полёта. 0 — без упреждения полёта. Возраст позиции и ручная задержка учитываются отдельно. |
| Коэф. скорости пули | 1 | Множитель автоматической или ручной скорости. Больше скорость — меньше упреждение. |
| Автоскорость пули | Включена | Скорость из текущего оружия и подтверждённых наблюдений его снарядов. |
| Ручная скорость | 1500 | Ед/с, используется при выключенной автоскорости. |
| Задержка | 0 мс | Добавочная поправка для момента выстрела и позиции цели. |

Множитель скорости применяется и к измеренной, и к нативной скорости, а не
только к неиспользуемому резервному значению. Упреждение входит в само
уравнение перехвата; линия и направление используют его конечную точку.
Недопустимые значения, NaN и Infinity не сохраняются.

В 0.9.8 мелкое дрожание позиции подавляется только после устойчивого
кластера наблюдений не короче 250 мс. Это убирает ложную скорость
неподвижной цели; короткая остановка в периодическом движении не считается
подтверждённым стоянием. Цели вне разрешённой дальности исключаются до
выбора ближайшей к курсору.

`tuning.test.cjs` проверяет коэффициенты всех источников скорости,
240 сцен неподвижной цели с шумом и 640 независимых общих траекторий.
Среднее отклонение точки в наборе шума снизилось с 4.40 до 0.31 единицы;
результаты общих траекторий не изменились. Это симуляция, не процент
попаданий на игровом сервере. Полный браузерный тест дополнительно проверяет
одну линию шириной 1 CSS px, отсутствие прочих фигур и телеметрии,
контроллеры меню, действие скорости, предел дальности и восстановление
настроек после перезагрузки, с отдельным модулем анимаций и без него.

## Проверки и сборка

`audit.cjs` проверяет очищенный JS, Rust, Wasm, нативную часть, единственный
встроенный Wasm, отсутствие старых API/хуков, точное совпадение нового аима
и побайтовое восстановление клиента из итогового Resource Override JSON.
Имена удалённых механизмов в отчётах — данные проверки, а не исполняемый код.

`host.test.cjs` запускает настоящий Wasm и проверяет отсутствие старого
runtime, меню, клавиши, зум, клановые метки, кеш списка игроков, двери и
освобождение обработчиков. Ещё 25 существующих тестов проверяют вход,
подготовку входа, повторное появление и восстановление соединения с новым
Wasm-профилем. `browser.test.cjs` проверяет полный клиент в Chromium/Firefox:
нативные поля клана/угла, новый аим, немедленную смену АК → лазер, единственный слой линий, H, пробел,
отсутствие бинда Z, смену клавиши через GUI, разрешение конфликтов,
восстановление после перезагрузки и совместное завершение двух модулей.
`camera.test.cjs` проверяет 32 очищенных кадра со сменой камеры/масштаба:
до исправления нарисованы 8 кадров, после — 32 при прежних 8 сборах мира.
`zoom.test.cjs` проверяет 144 кадра с изменением поправок окружения,
ручного масштаба и базового разрешения; тот же сценарий выполняется
в полном клиенте обоих браузеров. До исправления отклонение было
в 142 кадрах, после — ни в одном.
`accuracy.test.cjs` сравнивает старый и новый расчёт независимым полётом
пули: 240 сцен разгона/торможения, 480 сцен с джиттером прихода пакетов
и 320 общих сцен движения. Отдельный seed проверяет повторяемость выигрыша.
Средний промах в двух наборах разгона уменьшился на 15.5% и 8.7%;
с джиттером — примерно на 6%. Допуск 20 единиц — условие симуляции,
а не реальный игровой процент попаданий. Движение со внезапным будущим
разворотом, разброс, стены и неизвестная сетевая задержка не решены этим тестом.
`loot.test.cjs` проверяет обычный/быстрый подбор, фильтры, расстояние и бинды.

Живая проверка выполнена в двух сессиях настоящим Resource Override более 70 секунд каждая,
с включённым аимом, тем же персонажем/сокетом и декодированными наблюдениями.
В сессиях противник не появился; выбор цели и клана проверяется отдельно
в контролируемой сцене с настоящим клиентом. Проверка не доказывает точность
попаданий или отсутствие киков при любой будущей нагрузке. В одной сессии
подтверждены реальные вызовы быстрого подбора после подхода к предметам.
Изменение инвентаря сервером не утверждается; обычный подбор проверен на
настоящем Wasm в контролируемой сцене.

Для пересборки нужны Node 24, зависимости репозитория, Rust с целью
`wasm32-unknown-unknown` и wasm-bindgen-cli 0.2.105. Сначала получить Cargo-зависимости,
затем выполнить:

```sh
node rust-aim-replacement/build.cjs
node rust-aim-replacement/audit.cjs
node rust-aim-replacement/host.test.cjs
node rust-aim-replacement/camera.test.cjs
node rust-aim-replacement/zoom.test.cjs
node rust-aim-replacement/accuracy.test.cjs
node rust-aim-replacement/loot.test.cjs
node rust-aim-replacement/browser.test.cjs
AIM_BROWSER=firefox node rust-aim-replacement/browser.test.cjs
```

`CARGO` и `WASM_BINDGEN` задают пути к инструментам. Генератор пишет только
новый `profile/src/generated.rs`; старый `tools/generate_rust.cjs` не запускается.
`--skip-compile` пересобирает упаковку из уже проверенного Wasm.

## Анти-развороты W/S

Текущий импорт без ключей: `assets/runtime/data/r098/7c42/segments/rapid-reversal.json`.
В AimBot добавлена вложенная папка «Анти-развороты W/S» с включением и
показателем текущего режима. В Keyboard добавлена строка «Анти-развороты»:
нажать поле и выбрать свободную клавишу; Delete убирает, Escape отменяет.
По умолчанию детектор включён, горячая клавиша не назначена.
Настройка и клавиша сохраняются в профиле настроек аима.

Детектор использует только наблюдаемые координаты, а не чужие клавиши.
Две почти противоположные смены направления с промежутком до 220 мс
включают краткий режим реакции. Коррекция по свежему направлению ограничена
20 мс, чтобы упреждение не уносило линию далеко от текущего положения.
Через 350 мс без очередного разворота возвращается обычный решатель.
Пользовательские коэффициенты не перезаписываются. Состояние раздельное
для каждого игрока; смена поколения, телепорт и разрыв наблюдений его сбрасывают.

Проверки: `node rust-aim-replacement/rapid-reversal.test.cjs`,
`node rust-aim-replacement/wall-response.test.cjs`,
`node rust-aim-replacement/tuning.test.cjs`, браузерная проверка `browser.test.cjs`.
Отчёт конкретной опубликованной сборки: `rapid-reversal-verification.json`.
Синтетические проверки не гарантируют попадание при неизвестном будущем
движении и сетевых задержках. Отдельно проверена реальная сессия более 70 секунд.

Проверка конкретного JS: `AIM_CLIENT_FILE=/path/to/client.js node rust-aim-replacement/browser.test.cjs`.
Повторная сборка этого варианта из предыдущего полного JS:
`node rust-aim-replacement/build-rapid-reversal.cjs previous-client.js output-directory`.

## Быстрая реакция на координаты

Убраны отдельные ограничители 20 мс у решателя и 30 Гц у линии.
Обновление идёт каждый requestAnimationFrame; свежие наблюдения своего
игрока и выбранной цели дополнительно запускают пересчёт в микрозадаче.
Наблюдения из одного синхронного пакета объединяются в один пересчёт.
Направление обновляется до отрисовки той же вычисленной точки линии.
Сетевой транспорт не заменяется. Автоматическое изменение угла также
вызывает штатную ограниченную по частоте публикацию направления; её
повторный вызов из игрового цикла не создаёт дубликат пакета.

На первом неожиданном повороте больше 20 градусов на 100 мс исключаются
устаревшие кривые/периодические модели. Совпадающий с подтверждённой
траекторией поворот обычного круга/стрейфа сохраняет модель. Новые координаты
нужны от сервера: ввод чужого игрока и будущее движение неизвестны.

`responsive-turn.test.cjs` сравнивает прежний и новый прогноз первого
неожиданного разворота и проверяет сохранение круговой модели. В
`browser.test.cjs` два обновления координат через микрозадачи проверяют
немедленное изменение направления и конца линии без ожидания RAF/30 Гц.

## Зум и точность прогноза

`zoom-extended.js` заменяет ограниченный ползунок вкладки Zoom числовым полем.
Введите положительный масштаб и нажмите Enter: 0.1 — дальше, 1 — обычный,
5 — ближе. Колёсико над игровым холстом меняет масштаб без прежних границ
0.33–2; значение сохраняется между перезагрузками. Сброс возвращает ×1.
`zoom-extended.cjs` устанавливает проверенный нативный расчёт масштаба:
прямое умножение вместо ограниченного смещения. Неконечные, неположительные
и не представимые движком значения отклоняются.

Решатель возвращает угол в радианах; контроллер передаёт его нативной
функции через вектор постоянной длины. Масштаб, CSS/DPR и вычитание больших
мировых координат больше не влияют на это направление. Сетевой формат
угла и его дискретность остаются игровыми.

Устойчивое прямолинейное ускорение/торможение подтверждается на нескольких
наблюдениях. Поправка действует до 160 мс, затем сохраняет достигнутую
скорость; торможение не экстраполируется в выдуманный разворот. Остановка,
резкая смена направления и круговая модель отключают эту поправку.
`prediction-precision.test.cjs` сравнивает разгон/торможение с предыдущей
версией и проверяет аналитический луч. Браузерная проверка охватывает
ввод масштаба, колёсико, 384 нативных пересчёта и угол во всех квадрантах.

Сборщик принимает также полный `Devast-0.9.8-Responsive-Aim.js` предыдущей
версии и добавляет новый прогноз вместе с расширенным зумом. Имя выходного
файла сборщика сохранено для совместимости.

## Независимая камера и резкий поворот

`camera-independent.cjs` отделяет направление камеры от автоматического
направления персонажа: при AimBot/Spiner смещение обзора вычисляется из
физических координат мыши. Нативный угол выстрела остаётся автоматическим.
Временная подстановка направления теперь восстанавливает координаты мыши
для обеих функций, а не только для Spiner. Обычная камера, движение и
отдача не заменяются.

Смена положения указателя запускает объединённый пересчёт в микрозадаче,
как и новый пакет координат. Поворот задаётся сразу конечным углом, без
интерполяции: браузерный тест переключает цель на 180° и обратно без
ожидания следующего RAF. Отдельная проверка поворачивает AimBot и Spiner
по всем квадрантам: камера и координаты физического ввода не меняются.

## Стрельба в движении

Исправлена экстраполяция точки выстрела после небольшого поворота своего
игрока: средняя скорость нескольких старых направлений больше не сдвигает
начало луча вбок. Если последняя подтверждённая траектория отличается по
направлению больше 10° или скорости больше 20%, для линейной модели своего
движения используется последняя наблюдаемая скорость. Подтверждённые круг,
стрейф, ускорение и остановка сохраняют свои модели. Скорость своего игрока
не прибавляется к скорости уже летящей пули.

`moving-shooter.test.cjs` проверяет стрельбу после поворотов в обе стороны
на дистанциях 200/450/800, скорости 1400/1450/1500, боковой сдвиг ствола,
прямое движение и недостижимую дальность. Это идеальные траектории,
а не проверка процента попаданий на сервере.

Нативные профили проверяются в `browser.test.cjs`: AK47 — 1400 ед/с,
900 ед; лазерный пистолет/автомат — 1450 ед/с, 900 ед; лазерная снайперка —
1500 ед/с, 1100 ед. Для этих значений нужна включённая «Автоскорость пули»
и коэффициенты скорости/упреждения ×1. Пользовательские настройки не
сбрасываются при обновлении. Решатель рассчитывает время полёта по текущей
дистанции и движению цели; недостижимая точка за пределами дальности
отклоняется.

## Восстановление упреждения после серии разворотов

Исправлен конфликт защиты от частых разворотов с дальними выстрелами:
после двух согласованных наблюдений направления снова используется полное
время полёта, а не ограничение 20 мс на весь 350-мс период активности.
При продолжающихся противоположных движениях короткая поправка сохраняется.
Остановка немедленно даёт нулевую скорость. Вкладка и назначенная клавиша
сохранены. Это не предугадывает будущий ещё не наблюдавшийся разворот.

Замеры скорости снарядов принимаются только в пределах 2% нативной скорости
(минимальный допуск 10 ед/с учитывает кодирование). Поэтому запоздалая пуля
AK47 со скоростью 1400 не обучает лазерное оружие со скоростью 1450 и наоборот.
Ручной режим и коэффициенты остаются доступными.

`adaptive-distance.test.cjs` проверяет 108 сочетаний дистанции 120/300/600/850,
скоростей 1400/1450/1500, явно заданных задержек 0/60/120 мс и трёх
скоростей своего движения, а также
переключение оружия. В проверенных прямолинейных продолжениях после серии
разворотов предыдущая ошибка точки превышала 1 единицу, новая меньше 1e-5.
Это точность решателя на заданной траектории, а не процент попаданий в игре.
Сетевые задержки в этих тестах известны; автоматическое измерение RTT
игрового сервера не добавлено.

## Плавный Spiner и передача угла

Локальное вращение переведено с таймера 50 мс на requestAnimationFrame.
Spiner сохраняет J, настройку скорости, паузу при стрельбе и приоритет
активной цели аима. Камера по-прежнему использует физическую мышь.

`network-facing.cjs` меняет два проверенных нативных отправителя угла.
Для Spiner минимальный промежуток 40 мс, для аима 20 мс; ручные промежутки
150/60 мс сохранены. Передаётся штатный пакет 6 штатным кодировщиком через
тот же сокет. Общая метка времени и проверка целого градуса отсекают
дубликаты. Это даёт серверу обновления вращения; частота репликации и
отрисовка у другого клиента остаются на стороне игры. Во время прицельного
выстрела передаётся угол аима, а не одновременно несовместимый угол Spiner.

После неожиданного поворота цели больше 20° старая линейная траектория
отсекается сразу, а не усредняется с новым направлением. Подтверждённое
движение по кругу остаётся отдельной моделью. `snap-direction.test.cjs`
проверяет 18 сцен с поворотами ±25°, дистанциями 200/500/850 и тремя
скоростями пуль. В этих сценах ошибка прогноза меньше 1e-6 единицы.

`AIM_CLIENT_FILE=/path/to/client.js node rust-aim-replacement/network-facing.test.cjs`
проверяет частоту и содержимое нативных пакетов, ручной режим, отсутствие
дубликатов, обновление Spiner на каждом кадре и его остановку при аиме.

## Компенсация движения по подтверждению угла

`angle-feedback.js` пассивно сопоставляет штатно отправленные углы с углом
своего персонажа в авторитетных обновлениях сервера. Новые сетевые запросы,
проверочные повороты и подмена движений не создаются. Это оценка времени
«команда → серверное подтверждение», включающая планирование и репликацию;
она не называется точным пингом/RTT и не измеряет отдельно задержку вылета.

Нужны минимум восемь согласованных совпадений, окно подтверждений от 200 мс,
ограниченный разброс. Повторные обороты с неоднозначностью больше 80 мс,
чужие игроки, старые данные и смена поколения не дают поправки. Оценка
устаревает через 10 секунд без новых подтверждений. Интервал неоднозначности
квантованного угла включён в отображаемую оценку погрешности.

AimBot → «Сетевая компенсация» → «По подтверждению угла» включено по
умолчанию; там же показаны оценка и погрешность либо отсутствие надёжных
замеров. Когда оценка доступна, прогноз переносит положение стрелка и цели
к предполагаемому моменту обработки выстрела, затем рассчитывает полёт
пули. Без оценки сохраняется прежняя ручная поправка. Скрытый старый
экспериментальный VideoAim сохраняет собственную схему задержки.

Для исходного профиля оружия: автоскорость включена, коэффициенты скорости
и упреждения ×1, ручная «Задержка, мс» = 0. Эта ручная задержка добавляется
к автоматической, поэтому её не следует дублировать измеренным значением.
Точность попаданий в реальном бою всё ещё зависит от неизвестных поворотов,
разброса, препятствий и серверной обработки.

`angle-feedback.test.cjs` проверяет оценку, истечение, неоднозначность,
смену персонажа, нестабильные задержки и девять сцен движущегося стрелка.
При заданной задержке 180 мс и поперечной скорости 300 ед/с прежний расчёт
даёт смещение 54 ед; с подтверждённой поправкой идеальный луч совпадает
с целью. `browser.test.cjs` отдельно проверяет передачу оценки в контроллер,
её отключение через меню и сохранение остальных функций.

## Быстрый подбор и компактное меню

Сборка: `node rust-aim-replacement/build-loot-workbench.cjs previous-full-client.js output-directory`.
Вход — проверенный полный `Devast-0.9.8-Movement-Feedback.js`. Этот отдельный
сборщик сохраняет аим/Spiner/компенсацию/зум и обновляет только подбор и меню.

`fast-loot-sweep.js` заменяет листовой scanFastLoot в мосте Rust/JS. Использует
существующие настройки включения, штатный проверяемый отправитель и запись
запросов. Просматривает весь активный список дропа без предела 256, независимо
от угла персонажа/курсора. Режим «Быстрый лут: всё» включён по умолчанию;
при его отключении возвращается выбранный фильтр. Клавиши сохранены.

Очередь сначала обрабатывает ещё не запрошенные предметы, затем старые
повторные попытки, учитывает расстояние и поколения объектов. Повтор одного
дропа не раньше 600 мс; максимум восемь запросов за 25 мс сохранён. Небольшой
исходящий буфер допустим, при 4096 байтах или закрытом сокете отправка
приостанавливается. Неуспешный запрос к одному предмету не блокирует другие.
Серверная дальность и место в инвентаре не обходятся; запрос не равен
подтверждённому подбору.

Тесты: `node rust-aim-replacement/fast-loot-sweep.test.cjs` и
`WORKBENCH_VERIFY=1 AIM_CLIENT_FILE=/path/client.js node rust-aim-replacement/browser.test.cjs`.
Проверены 32 доступных предмета за 600 дальними записями во всех направлениях:
все запросы отправлены за четыре прохода (75 мс между первым и последним),
без повторов. Браузерная сцена использует реальный мост/отправитель клиента,
но перехватывает тестовые pickup-пакеты вместо обращения к серверу.

Меню 370×470 с 11 вкладками сверху, сохранением выбранного раздела,
переведёнными подписями, прокруткой настроек и переключением видимости H.
Проверяются все вкладки, ширина экрана 360 px, кнопка закрытия и возврат H.
Сравнение публичных исходников описано в `menu-references.md`.

Отчёт конкретной сборки: `loot-workbench-verification.json`; снимок:
`menu-designs/compact-preview.png`. В отчёте отдельно отмечено, что живая
70-секундная сессия проверяла тот же алгоритм подбора до уменьшения меню,
а окончательная компактная компоновка проверена в браузерной сцене.

## Фиолетовое меню по пользовательскому скриншоту

Текущий вариант — `purple-reference-menu.js` и `menu-designs/purple-reference.css`.
Вместо компактной сетки сверху используется узкий вертикальный список
исходных 11 папок. Ширина 280 px, высота зависит от раскрытых настроек,
с прокруткой в пределах окна. Разделы свёрнуты при первом открытии,
раскрываются штатными контроллерами GUI. Фиолетовый фон, небольшие строки,
тонкие разделители и минимум декоративных элементов повторяют направление
присланного пользователем образца. Клавиша H и значения настроек сохранены.

`loot-workbench.cjs` теперь устанавливает этот вариант меню. Большой и
компактный предыдущие варианты сохранены в исходниках как история дизайна.
Для полной актуальной сборки используется `build-rapid-reversal.cjs`.
В браузерном отчёте вариант определяется как `purple-accordion`.
Снимки: `menu-designs/purple-reference-preview.png` и
`menu-designs/purple-reference-open.png`.

## Восстановленный аим

По просьбе пользователя аим восстановлен побайтно из коммита `aeb6045` —
версии до изменений по видеореференсу. Убраны callback пересчёта перед
нативной отрисовкой, принудительная синхронизация позы и последующие
изменения ближнего расчёта. Восстановлен прежний цикл RAF и решатель.

Фиолетовое меню, быстрый автолут, Spiner, зум и компенсация по подтверждению
угла сохранены. Старые native-frame/close-range отчёты относятся только
к указанным в них прежним хешам; они не описывают восстановленную сборку.
Текущий отчёт: `restored-aim-verification.json`.

## Attached Responsive-Aim variant

`aim-responsive-tuned.js` upgrades the exact user-provided Responsive-Aim client (SHA-256 `0e4a0c33f1c2f507672c610181af4ee96982bb9ce159f9bd4a9d177a67f1d0e4`). Pointer changes request an immediate update; unexpected turns above 20 degrees start a new direction fit. Velocity fitting is cached until the next observation and computed only for queried tracks. Projectile speed learning rejects samples belonging to the previous weapon after switching.

The builder verifies that every byte outside the aim module and seven reviewed native input/facing/fire/camera sites remains identical. This is a separate downloadable variant at `assets/runtime/data/r098/7c42/segments/responsive-tuned.json`.

```sh
node rust-aim-replacement/build-responsive-tuned.cjs /path/Devast-0.9.8-Responsive-Aim.json out
node rust-aim-replacement/responsive-tuned.test.cjs
AIM_CLIENT_FILE=/path/Devast-0.9.8-Responsive-Tuned.js node rust-aim-replacement/browser-responsive-tuned.test.cjs
```

Twenty-three tests cover 18 abrupt-turn cases, velocity-fit work, weapon switching, stops, circles and 2400 paired synthetic trajectories. Browser checks cover immediate pointer retargeting, packet-driven guide updates, zoom and persisted controls. The preceding build passed Resource Override import and a 70.435-second live server session. The latest refinement passed controlled browser checks. No nearby players were available in that session, so it does not measure live hit rate. See `responsive-tuned-verification.json` for hashes and results.

The refined solver uses safeguarded interpolation for monotone curved-path intercepts, retaining a bracket and checking spatial residual. Across 27 deterministic cases, gap evaluations decreased from 918 to 306 and maximum numerical residual decreased from 1.06e-6 to 1.60e-9 world units. This numerical gain does not imply a corresponding change in server hit rate. Active player observations also request a coalesced update when that player is not yet selected. Run `node rust-aim-replacement/responsive-refinement.test.cjs` for this additional solver check.

Motion results are now reused for the same observation and solve timestamp, with invalidation on every accepted observation. Results are returned as copies; advancing time recomputes age and turn state. Generation mismatches reset the retained target track, preventing velocity from a prior incarnation with the same player ID from affecting a newly visible player. Browser coverage verifies this reset. The latest 2400-trajectory comparison against build `6ace0a3` retained identical numerical benchmark results.

The active variant uses restored build `1a0cdf8` as its base with a narrow stop-recognition change in `motion()`. An unchanged newly observed position (<=0.5 units) suppresses stale trajectory lead immediately; a step <=1 unit after a step >=8 units also counts as an abrupt near-stop. No timing wait is introduced. History is retained so prediction can resume on the next moving observation and normal periodic motion is preserved. No menu controls or shooter/shot direction changes are included.

`stop-response.test.cjs` covers 24 combinations of four directions, exact/one-unit stops and three projectile speeds, plus resuming prediction. The full browser fixture confirms the endpoint returns to the stopped position in one packet-triggered microtask before another frame. The 2400-case independent trajectory benchmark retains baseline results. This does not infer a stop before a packet arrives or establish live hit accuracy. The user video was inspected with Video Understanding; it shows target movement toward the right boundary and subsequent line adjustment, but cannot reveal server timing.

## Projectile contact prediction

The active variant now solves contact with a conservative interior region of the future target body rather than always waiting for a centre intercept. Native descriptor radii verified in the full client fixture are player 38 and projectile 4. The native visual projectile contact routine `օᚂރ` compares centre distance against entity radius minus 4 (34 for players). This is client-side visual logic, not proof of the server collider. The predictor uses radius 30 (a further projectile-radius inset) to avoid a grazing-edge aim point. No new settings were added.

For linear motion without a lateral offset, the analytic intercept includes contact radius in radial reach. With lateral muzzle geometry or nonlinear motion, the bracketed gap solver finds the first contact time. The launch geometry still uses the real supplied forward/side values: the contact radius is not a fake muzzle offset. The returned aim point is the projectile position on that ray; the future target centre is retained separately in collision diagnostics. Missing target dimensions preserve the previous centre-interception path.

Runtime speed/range come from the weapon descriptor and confirmed own projectile observations. Existing stationary-ray calibration supplies confirmed lateral offsets per weapon. Forward spawn distance and projectile age cannot be uniquely recovered from a delayed observation; the code retains the existing zero-forward fallback rather than assigning sprite offsets to physics.

`projectile-contact.test.cjs` covers 216 combinations of three speeds, three distances, three lateral offsets, linear/circular targets and four shooter directions, plus independent weapon calibration and missing-dimension fallback. The full browser fixture verifies native radii, ray/guide agreement and contact inside the estimated body. Legacy 2400-case trajectory checks retain their prior results but exercise the centre-intercept fallback. Server spread, obstruction, tick timing and collider geometry are not controlled by these tests.

## Fresh local shooter movement

The active aim now keeps a separate `shooter:<id>` track from native local actor coordinates and the native frame timestamp. It is sampled once per fresh native frame, keyed by session epoch and own identity; repeated reads of the same frame are not new observations. Local shooter motion is used for launch prediction while targets retain their server-observation tracks. Frames older than 100 ms fall back to the existing packet-based shooter track. Weapon selection and per-weapon stationary muzzle calibration still use their original data paths. No new menu settings or network interception were added.

This prevents an old moving server observation from continuing to move the launch estimate after the local actor has stopped, and allows local direction changes to reach the solver without waiting for the next own-position packet. The browser fixture supplies deliberately stale moving own packets and fresh local frames, and verifies all four directions, stopping and reversal. Native coordinates may themselves be interpolated: this is not a measurement of authoritative server shot position or latency. All 13 unit tests, 216 contact cases and the extended browser fixture passed; no live combat hit-rate claim.

## BulletSpeedCoefficient and DistanceCoefficient

The existing two controls are now displayed under their explicit coefficient names, with readable labels and detailed Russian tooltips. `BulletSpeedCoefficient` multiplies the selected nominal, measured or manually configured speed exactly once: higher speed means shorter computed flight and normally less lead. `DistanceCoefficient` multiplies only the target-motion time during flight, preserving the existing separate observation-age/latency correction. It does not change selection range, local shooter velocity or muzzle geometry. Values of 1 and 1 retain the unscaled calculation. Neither changes actual game projectile speed. Controller changes now request a coalesced immediate aim update. Values retain the existing storage keys and persist across reloads.

`aim-coefficients.test.cjs` covers all three speed sources, target lead scaling, unchanged shooter/muzzle geometry and flight reduction. The browser fixture changes the real menu controllers and checks actual shot speed, predicted target centre, guide/ray agreement, labels and persisted values. Exact physical spawn coordinates cannot be established from the two user screenshots; stationary observed projectile-ray calibration is retained, and no screen-pixel muzzle offset is fabricated.

## Sharp crossing and reversal updates (superseded reversal policy)

The attachment-based aim now preserves full flight-time target lead during rapid reversals, using the newest observed velocity instead of a 20 ms displacement clamp that moved the prediction toward the current body. Unexpected turns that contradict an established curved/periodic prediction discard the fitted old leg immediately; predictable continuous curves and ordinary straight-motion fitting remain available. Native input and guide already update directly in the packet-triggered microtask; no smoothing or new UI controls were added.

On feed-epoch changes with reset sequence numbers, the read adapter is asked for history from zero before advancing the cursor, preventing loss of the first motion samples.

`crossing-snap.test.cjs` covers 36 combinations of moving shooter, crossing target, 90/180-degree direction changes, three projectile speeds and muzzle geometry, as well as repeated reversal lead and established-curve invalidation. The browser fixture checks a continuously moving local shooter while the target reverses repeatedly: both velocities remain correct, full lead changes sign immediately, one packet-triggered calculation updates the guide and applied angle together. All 19 unit tests, the 2400-case legacy benchmark and the extended browser fixture passed. These checks do not predict unobserved remote keypresses or establish a live hit rate.

## Native facing and camera snap (superseded camera behavior)

`native-snap-responsive.cjs` applies five reviewed patches to the exact attachment: two native facing publishers, the synchronous input adapter, and the two native camera lookahead interpolation statements. The builder reverses all five patches plus the aim-module replacement and asserts equality with the complete original input, so unrelated client bytes remain unchanged.

Active aim publishes changed whole-degree angles through the original native encoder/socket/opcode 6 and shared timestamp with a 20 ms minimum interval instead of the native 150/60 ms cadence. Calls are deduplicated and disabled for closed sockets. The sync adapter updates the active local actor orientation immediately and invokes the native publisher. Manual input and Spiner retain their previous cadence. The lookahead offset uses its full target value on the first camera frame while the aim owns direction; manual camera interpolation remains original. These are native direction/camera changes, not another prediction formula change or a projectile trajectory modification.

`native-snap-responsive.test.cjs` covers bounded/deduplicated native publishing, unmodified manual cadence, closed sockets, immediate own-actor angle without modifying other actors, and aim/manual camera interpolation. The full browser fixture confirms 180-to-90-degree own-actor facing changes and camera offsets (-100,0) to (0,100) in one camera update. All 23 unit tests and the matching browser fixture passed. The new build has not been measured in live combat; network/server delay, spread and whole-degree native facing precision remain relevant. Changes affect direction for subsequent shots, not already emitted bullets.

## Immediate turns while retaining the same target

The active attachment variant now splits a confirmed straight trajectory when its next observation changes direction beyond coordinate noise. Previously a 10-degree turn first produced roughly 3 degrees, then 7 degrees, and the mixed history could later fit a false circle. The split retains the last pre-turn position and the new sample, applying the new velocity immediately and preventing that stale fit from returning. Player ID/generation, prediction controls and native facing/camera patches remain intact. Very small displacements remain subject to a 1.5-unit transverse noise guard; no unreceived remote input is inferred.

`same-target-turn.test.cjs` covers 144 combinations of heading, signed turn and observation rate, checking the first and nine following observations, plus a one-unit quantization-noise case. The extended full-client browser fixture retains target ID 9 and generation 99 through 10, -15, 45, -90 and 180 degree turns. For each of five observations after each turn it checks the calculated velocity, native local actor angle, native publish invocation and first-frame camera offset; the first changed guide point is drawn immediately. Later sub-quarter-pixel raster changes retain the existing draw deduplication. All 25 unit tests and the matching browser fixture passed. The 2400-case benchmark kept baseline tolerance counts with small mean-error changes; this does not establish a live hit-rate improvement.

## Stepped local character direction

The active variant now holds its commanded ray between authoritative own/target observations rather than recalculating the angle from increasing snapshot age every RAF. Each new own/target observation commits the entire predicted direction synchronously to native mouse input and the local actor. A continuously changing local position can also trigger a discrete correction on a 50 ms cadence; effective timing depends on the next update/frame. Between these corrections the held ray translates with the own body without rotating, and the guide uses that same applied ray. Explicit pointer input, target/weapon/profile changes and tuning revisions bypass the hold. Release clears the latch. Other player packets do not force a commit. Render-only fallback feeds retain frame solving because they lack authoritative observation boundaries. No new UI controls or angular quantization were added.

`stepped-character.test.cjs` verifies held direction across 99 intermediate ticks, an immediate full turn on a new same-target observation, local movement translation and discrete correction, forced input, identity changes, failed solves and reset. The browser fixture checks the real local actor and camera: six explicit aim ticks retain angle 0.6391213 radians, an unrelated player observation retains it too, and the next observation of target ID 9/generation 99 immediately applies about 0.0686186 radians to both input and actor, with no intermediate orientations. Exact recorded values are in the matching verification report. All 28 unit tests and the full browser fixture passed. The Resource Override v1 JSON was parsed, its numeric group ID checked, and embedded chunks decoded back to the exact compiled client hash. This intentionally trades continuously updated steering for steps; unchanged standalone-predictor benchmarks do not measure that steering tradeoff or live hit accuracy.

## Wire-aligned guide and independent camera

The active variant now uses one nearest whole-degree direction for native input, the local actor, the published facing packet and the displayed ray. The native publisher records the angle only after its send call. While a newer requested direction waits for the bounded publisher, the applied vector and own facing retain the last sent angle; the guide displays that same ray. The prediction still produces the requested intercept. `alignShotRay` rotates the forward/lateral launch geometry about the same launch centre to the actual applied direction and builds the endpoint along that ray, retaining flight-distance length. First acquisition forces the initial facing packet, and the native fire-start handler flushes any changed direction before opcode 4. Normal aim publishing remains bounded to 20 ms, with identical degree packets deduplicated.

Automated aim and Spiner now restore the physical cursor after native angle calculation. Camera lookahead uses that physical cursor rather than the automated body angle, and its original interpolation is retained. The previous aim-only camera snap was removed. Normal native camera shake/jolt effects remain; no synthetic screen-pixel muzzle offset or projectile trajectory rewrite was added. The builder proves preservation outside the aim module and seven reviewed native sites.

The eight native tests cover manual cadence, bounded sending, pointer preservation, nearest-degree wraparound, opcode ordering, holding the actual sent direction through the timer window, local actor facing and camera independence. `wire-ray-alignment.test.cjs` adds 126 combinations of angle, projectile speed and forward/lateral offsets, plus pending-angle and legacy-origin cases. The full browser fixture captures native encoder arguments: a 37-degree command, a different pending prediction held at 37 during the timer window, opcode 4 following that applied direction, then an immediate step to the published 4-degree direction. Actor and guide match each published angle; the camera stays at its physical-pointer lookahead through both aim and a full Spiner sweep. All 35 tests and the matching browser fixture passed. The downloadable Resource Override v1 JSON was parsed and its chunks decoded to the exact compiled client hash. This has not been measured in live combat and does not guarantee every projectile follows the commanded ray in the presence of server spawn geometry, spread and latency.

## Adaptive anti-W/S controls and bounded alternating-motion prediction

The active attachment variant retains the existing AimBot / Анти-развороты W/S checkbox and Keyboard / Анти-развороты key capture; it does not add duplicate folders or overwrite bindings. No key is bound by default. The status distinguishes disabled, waiting for a target, active W/S compensation and ordinary prediction. Both checkbox and assigned key request immediate recalculation; saved bindings and tuning retain their keys.

Detection uses received opposite displacement legs, never remote key state. A short-leg reversal (preceding leg at most 160 ms), or two recent reversals, enables the override. Its newest-direction prediction stays within recent observed turn endpoints plus a 2-unit noise margin and within half the client contact interior, capped at 16 world units (15 with the current 30-unit contact interior). This supersedes the earlier full-flight rapid-reversal policy: ordinary prediction still uses the original flight-time model when the override is inactive. The bounded path uses the bracketed contact solver rather than incorrectly applying a constant-velocity analytic root.

A continuing movement that leaves the alternating envelope returns to ordinary prediction immediately, preventing the prediction from remaining behind the body. Sustained steady movement, confirmed stopping, expiry, disabling, generation changes, teleports and long gaps also end/reset the override. Subsequent short reversals reactivate it. The steering latch includes override activity so a mode transition cannot retain an obsolete command. User speed/distance/latency settings are never rewritten to implement the override.

`responsive-anti-strafe.test.cjs` covers 132 bounded alternation checks across axes, observation rates and projectile speeds, automatic breakout and re-entry, stopping, settings preservation, disable/reset/incarnation/gap handling and noise rejection. Crossing and same-target tests retain ordinary full-flight checks while applying the new bound only during the explicitly enabled override. The full browser fixture verifies active/ordinary/re-entry status, checkbox and F9 capture/toggle behavior, and preservation of distance 1.2 and latency 37 throughout those transitions. All 40 tests and the matching browser fixture passed, with previous wire-angle and camera checks retained. The Resource Override v1 JSON was parsed and decoded back to the exact compiled client hash. This heuristic does not know unreceived future movement and has not been measured in live combat.
