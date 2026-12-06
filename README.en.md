<div align="center">

<img src="docs/hero.svg" width="100%" alt="MESh-widget — Your school day at a glance"/>

[![iOS](https://img.shields.io/badge/iOS-Scriptable-9d7bfa?style=flat-square&logo=apple&logoColor=white)](https://scriptable.app/)
[![License](https://img.shields.io/badge/License-GPL--3.0-9d7bfa?style=flat-square)](LICENSE)

**[Install](#installation) · [Video tutorial ↗](https://youtube.com/shorts/kM2mOoYIf8g?feature=share) · [Русский](README.md)**

A native iOS widget for Scriptable that combines the Moscow Electronic School (MESh) diary with Unified State Exam (USE / EGE) and Basic State Exam (OGE) preparation. No dedicated server required.

</div>

<div align="center">
<img src="docs/widget-preview.webp" width="480" alt="Actual MESh-widget on an iPhone home screen"/>
<br/>
<sub>Actual medium widget · v1.1.0</sub>
</div>

## Features

| Exam preparation | School diary | Design |
| --- | --- | --- |
| EGE: 1–4 subjects; OGE: 2–4 | Timetable and classrooms | Native iOS typography |
| Exam dates and countdowns | Current and upcoming lessons | Purple cards and SF Symbols |
| Mock exam scores and progress | Bell countdown and daily grades | Small, medium and large widgets |

## Installation

[![Watch tutorial](https://img.shields.io/badge/YouTube-Watch_tutorial-FF0033?style=for-the-badge&logo=youtube&logoColor=white)](https://youtube.com/shorts/kM2mOoYIf8g?feature=share)
[![Get script](https://img.shields.io/badge/Scriptable-Get_source-9674e8?style=for-the-badge&logo=javascript&logoColor=white)](https://raw.githubusercontent.com/wiseakk/MESh-widget/main/WiseDashboard.js)

1. Install [Scriptable](https://apps.apple.com/app/scriptable/id1405459188).
2. Open the [raw JavaScript file](https://raw.githubusercontent.com/wiseakk/MESh-widget/main/WiseDashboard.js), copy it and paste it into a new Scriptable script.
3. Run the script and select **Войти в МЭШ · Mos ID**. Confirm sign-in using your student account.
4. Choose EGE or OGE in **Тип экзамена** (exam type), then select subjects and enter mock exam scores. Exam dates are populated automatically.
5. Add a Scriptable widget to your Home Screen and select your script. Medium or large is recommended.

To update, replace the source in the existing script. Your local settings and session are retained.

## EGE and OGE modes

Since v1.3.0, OGE (grade 9) is supported alongside EGE. Russian and mathematics are included, with up to two electives. Each mode has separate subject selections, scores and manual dates; the MESh session is shared.

The [OGE 2027 calendar](data/oge-2027.json) contains draft dates for the main examination period and subject-specific maximum primary scores based on [FIPI materials](https://fipi.ru/oge/demoversii-specifikacii-kodifikatory). An asterisk indicates the earliest remaining possible date, not the student's confirmed assignment. Select the assigned day in **Даты ОГЭ**. The calendar is downloaded and cached just like the EGE calendar. No conversion to grades is performed. Dates are provisional. [Ministry announcement, 26 October 2026](https://edu.gov.ru/press/12259/sergey-kravcov-proekty-grafika-provedeniya-ekzamenov-pozvolyayut-uchenikam-spokoyno-i-kachestvenno-podgotovitsya-k-nim/).

## Widget parameters

| Parameter | Appearance |
| --- | --- |
| Empty | Cards; live numeric countdown and exact bell time |
| `live` | Live system countdown with seconds (default) |
| `minutes` | Russian minute label at refresh time |
| `classic` | Richer purple cards |
| `plain` | Minimal layout without borders |
| `classic live` | Combined modes |

## Calendar, privacy and limitations

The [2027 calendar](data/ege-2027.json) is downloaded from this repository at most once per day after a successful fetch. It is manually maintained from government publications and has an offline fallback. It currently contains the draft schedule, not a final order. Exam dates can be overridden manually. Scores are stored by subject; basic mathematics uses a 2–5 grading scale and is excluded from the 100-point total.

MESh requests go directly to mos.ru. The session, cached school data and settings are stored in Scriptable's local Keychain. No tokens or grades are sent to GitHub. This is an independent project using an unofficial MESh API for student accounts; that API may change.

Since v1.2.0, the widget requests a refresh every 10 minutes during or shortly before lessons, or at the next lesson boundary, whichever comes first. Outside school hours it requests less frequent refreshes (30–60 minutes); on data errors it requests a retry within 15 minutes. iOS controls the actual schedule. The MESh header shows the last rendering time, and the timer is accompanied by the exact bell time. Live timers can count up after zero until the next refresh; the minute-only label is not live. School times use Moscow time. iOS may recolor widgets in Tinted mode. The widget interface is in Russian.

## Author & license

[wiseakk](https://github.com/wiseakk) · [Guns.lol](https://guns.lol/wisea) · [Video tutorial](https://youtube.com/shorts/kM2mOoYIf8g?feature=share)

The MESh integration is based on studying the protocol of [MOSDiary](https://github.com/vra000/MOSDiary). Licensed under [GPL-3.0-only](LICENSE).
