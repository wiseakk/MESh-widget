<div align="center">

<img src="docs/hero.svg" width="100%" alt="MESh-widget — Your school day at a glance"/>

[![iOS](https://img.shields.io/badge/iOS-Scriptable-9d7bfa?style=flat-square&logo=apple&logoColor=white)](https://scriptable.app/)
[![JavaScript](https://img.shields.io/badge/JavaScript-native-f7df1e?style=flat-square&logo=javascript&logoColor=black)](WiseDashboard.js)
[![License](https://img.shields.io/badge/License-GPL--3.0-9d7bfa?style=flat-square)](LICENSE)

**[Установить](#установка) · [Видеоинструкция ↗](https://youtube.com/shorts/kM2mOoYIf8g?feature=share) · [English](README.en.md)**

Расписание, оценки и подготовка к ЕГЭ — прямо на домашнем экране iPhone.

</div>

## Один виджет вместо нескольких приложений

<div align="center">
<img src="docs/widget-preview.webp" width="480" alt="Реальный средний виджет MESh-widget с четырьмя предметами ЕГЭ, расписанием и оценками"/>
<br/>
<sub>Реальный скриншот среднего виджета на iPhone · v1.1.0</sub>
</div>

| ЕГЭ | МЭШ | Оформление |
| --- | --- | --- |
| 1–4 предмета на выбор | Расписание и кабинеты | Нативные шрифты iOS |
| Счётчики и даты экзаменов | Текущий и следующие уроки | Фиолетовые карточки и SF Symbols |
| Баллы пробников и прогресс | Таймер до звонка и оценки за день | Малый, средний и большой виджеты |

Не требует собственного сервера. Авторизация через Mos ID; запросы к МЭШ идут напрямую.

## Установка

[![Watch tutorial](https://img.shields.io/badge/YouTube-Смотреть_видеоинструкцию-FF0033?style=for-the-badge&logo=youtube&logoColor=white)](https://youtube.com/shorts/kM2mOoYIf8g?feature=share)
[![Get script](https://img.shields.io/badge/Scriptable-Открыть_код-9674e8?style=for-the-badge&logo=javascript&logoColor=white)](https://raw.githubusercontent.com/wiseakk/MESh-widget/main/WiseDashboard.js)

1. Установите [Scriptable](https://apps.apple.com/app/scriptable/id1405459188).
2. Откройте [исходный код (Raw)](https://raw.githubusercontent.com/wiseakk/MESh-widget/main/WiseDashboard.js), скопируйте его целиком в новый скрипт.
3. Запустите скрипт и выберите **«Войти в МЭШ · Mos ID»**. Подтвердите вход в своём аккаунте ученика.
4. В меню **«Предметы ЕГЭ»** выберите до четырёх дисциплин; затем заполните баллы пробников. Даты подставятся автоматически.
5. Добавьте виджет Scriptable на домашний экран и выберите созданный скрипт. Рекомендуется средний или большой размер.

При обновлении достаточно заменить код в существующем скрипте: настройки и сессия сохраняются.

## Настройка

| Parameter | Режим |
| --- | --- |
| пусто | Карточки, русские минуты до звонка (на момент обновления) |
| `live` | Живой системный таймер с секундами |
| `classic` | Более насыщенные фиолетовые карточки |
| `plain` | Минимализм без рамок |
| `classic live` | Комбинация режимов |

<details>
<summary><b>Календарь ЕГЭ и баллы</b></summary>

Виджет получает [календарь ЕГЭ 2027](data/ege-2027.json) из этого репозитория не чаще раза в сутки после успешной загрузки. Есть ручная команда обновления и резервный встроенный календарь. JSON поддерживается вручную по публикациям ведомств; скрипт не отслеживает их самостоятельно.

На 3 декабря 2026 года используется [проект расписания от 26 октября](https://edu.gov.ru/press/12259/sergey-kravcov-proekty-grafika-provedeniya-ekzamenov-pozvolyayut-uchenikam-spokoyno-i-kachestvenno-podgotovitsya-k-nim), а не окончательный приказ. Можно выбрать назначенную дату или ввести её вручную. Информатика — 18 или 19 июня; для иностранного языка отдельно учитываются письменная и устная части. Базовая и профильная математика взаимоисключающие; базовая оценивается по шкале 2–5 и не включается в сумму стобалльных результатов. Баллы сохраняются по предметам.

</details>

<details>
<summary><b>Конфиденциальность и ограничения</b></summary>

- Сессия Mos ID, кэш расписания, оценки и настройки остаются в локальном Keychain Scriptable. Токены не передаются в GitHub; оттуда загружается только публичный календарь.
- Используется неофициальный API МЭШ. Поддерживается аккаунт ученика. Проект не связан с МЭШ или Mos ID; API может измениться.
- iOS определяет фактическую частоту обновления. Виджет запрашивает обновление раз в 15 минут; после нуля живой таймер может считать вверх до следующего обновления. Русские минуты без секунд пересчитываются только при обновлении.
- Время занятий — московское. iOS может менять цвета в Tinted.
- Не публикуйте токены, QR-ссылки, коды подтверждения и снимки с персональными данными.

</details>

## Автор и лицензия

**[wiseakk](https://github.com/wiseakk)** · [Guns.lol](https://guns.lol/wisea) · [YouTube / tutorial](https://youtube.com/shorts/kM2mOoYIf8g?feature=share)

Механизм авторизации и запросов МЭШ основан на изучении протокола [MOSDiary](https://github.com/vra000/MOSDiary). Проект распространяется под [GPL-3.0-only](LICENSE).
