# Rust/Wasm на новой игровой основе

Сайт игры 24 ноября вечером отдаёт `https://devast.io/js/6LLJ9DaxTTzA8u6nu.js`.
SHA256 исходника: `aff468dc6fb946ff3d524ae98b8aa0ae810af256975c89171a55231789c41b29`.
Предыдущий Rust-выпуск использовал SoU74f1CSGBLrnN70LACrWeKIQ.js и сохранён
в artifacts/rust-mod-2026-11-24/.

Актуальный выпуск находится в **artifacts/rust-mod-2026-11-24-current/**:

- Devast-io-Rust-Resource-Override.json — автономный импорт со встроенным Wasm.
- Devast-io-Rust-source.zip — автономные исходники, зависимости и закреплённая основа.
- verification.json — итоговые контрольные суммы и результаты проверок.
- validation-chromium.json и validation-firefox.json — браузерные отчёты.

Сохранены 406 собственных функций. Перенос сопоставил 876 игровых функций и
83 обязательные привязки. Новый игровой снимок закреплён в baselines/latest.json,
Rust-основа обновлена в rust-mod/native-base/. Код собственной логики Rust
не регенерировался; пересобран Wasm с новыми игровыми именами полей.

SHA256 Rust-клиента: `234503d1863fe7be9cac9cc16ecde41687a50f78bfaf40a7a971e9efda1be908`.
SHA256 Wasm: `bf08588304e60674a4fa1f562184e1693be76ad2e5d639e34bec1532edc5cbdb`.

Сборка: npm run build:rust-client. Проверка перенесённого Rust-варианта:
`DEVAST_TEST_CANDIDATE=/path/to/candidate node tools/test_rust.cjs rust-mod/native`.
Браузерные проверки выполняются в отдельной копии каталога кандидата.

После импорта отключить прежнее правило основного игрового JS и перезагрузить
страницу. Это отдельный Rust-выпуск; публичная JS-ссылка автообновления этим
действием не заменяется. Проверки не устанавливают отсутствие киков или точность
на живом сервере. Динамический мост JsValue не даёт ускорения относительно JS.
