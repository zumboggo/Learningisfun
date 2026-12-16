# Personal study in Learning is Fun

Start studying with the existing Study Now button. Open **Settings → Study preferences**, **Knowledge → Study tools**, or **Controls → Study preferences** on a card to personalize the experience. During review, Controls also offers one-step switches for Flow Mode and Speed Focus. Closing the dialog returns to the same card and side.

## Choose a starting point

| Preset | Card and controls | Progress and completion |
| --- | --- | --- |
| Minimalist | Minimal paper, fast transitions, swipe-first controls | Hides counters, mastery, directions and celebrations |
| Balanced | Living Book, visible ratings, normal transitions | Shows mastery, counters and a subtle achievement |
| Playful | Living Book with a more expressive arrival | Shows counters, mastery and a larger unfolding leaf |

The initial Balanced setting follows the system appearance. Selecting Balanced explicitly chooses Living Book. The bilingual preview can be flipped before applying a preset or theme. Options may be adjusted individually. Apply saves the draft. Closing discards it. Section resets and Restore defaults affect the study experience. The weekly scheduling form has its own Save schedule action.

## Preference guide

| Preference | Recommended value | What it changes |
| --- | --- | --- |
| Study theme | Follow app theme | Living Book in light mode and dark paper with system dark mode. Choose Living Book, Midnight, OLED Black, Sepia, Minimal, Mountain Lake or Forest independently. Minimal also follows system light/dark. |
| Font | Literary serif | Local literary, modern sans, system and Chinese font stacks support pinyin and Han characters. |
| Prompt size / answer size | 100% each | Scale the two faces separately. Long text scrolls inside the card. |
| Card spacing / line spacing | 100% / 1.3 | Adjust page padding and text leading. |
| Scenic paper opacity | 98% | Adjust Mountain Lake's paper while retaining a readable surface. |
| Card movement | Balanced | Choose subtle, balanced, expressive or still. System reduced motion takes priority. |
| Speed Focus / Flow Mode | Off / off | Focus reminds or reveals after a recall interval. Flow clears the surrounding interface. Controls remains available. |
| Recall interval / display / action | 8 seconds / fine line / pulse | Presets include 3, 5, 8, 10, 15 and 20 seconds. Custom intervals allow 1–600 seconds. Choose a line, ring, number or hidden timer. Haptic reminders appear on compatible devices. |
| Deck focus override | Use my default | Set Speed Focus independently for the current deck in the in-session preferences. |
| Rating buttons / direction guide | Shown | Hide visual controls for swipe-first review. Focused keyboard rating controls stay reachable. Existing explicit visibility choices are honored. |
| Swipe distance / left-handed controls | Standard / off | Light, standard and firm distances change the committed drag. Left-handed layout moves the menu. |
| Haptic feedback / reduce motion | On when supported / follow system | Device controls. A supported vibration API receives a short pulse after an intentional rating. |
| Keyboard and controller | Space or Enter to reveal, 1–4 to rate, Z to undo, P to pause, X to exit | Remap the shortcuts in Flashcard controls. The test field identifies the action without rating a card. |
| Session counters / mastery | Shown | Independently control progress and the mastery strip. Flow hides both while active. |
| Streaks / schedule consistency | Shown | Choose which rhythm metrics appear in personal progress. |
| Celebrations | Subtle | Off, subtle or expressive feedback on the receipt. Thresholds use recorded work. |

## Data and offline use

Appearance, focus and motivation are stored as a versioned, account-keyed local preference record. Device-specific input and accessibility choices use a separate account/device record. A deck override has a separate account/deck key. Applying the form saves locally. Previews and slider movements generate no synchronization traffic. Private memory aids, pins, schedule observations and earned milestones use the existing local database. The existing shared class and personal weekly schedules still use their established save and offline cache paths.

The settings and study card run offline after the PWA is cached. The scenic WebP loads on selection and is eligible for offline reuse after it has loaded online. Personalization is specific to this browser profile. Per-device settings are convenient for a shared tablet and a controller-equipped computer. Clearing site data removes local preferences and cached personal history.

## Study history and forecasts

Open **Your progress → Study days** on the dashboard. Dates use the local calendar. Explore this month, the last twelve weeks, this year, or the previous year when recorded activity exists. Selecting a day describes its evidence. Review events supply ratings and recorded seconds. Reading annotations, completed quizzes and completed non-preview episode attempts have their own filters. Opening the app earns no activity. A completed episode uses the attempt's recorded update date.

Scheduled consistency uses observed class or personal weekdays. It counts planned days through yesterday, plus today once active. The first observation starts the measurement period. A new observed schedule applies from that local day. Unobserved schedule changes between visits make this a device-local estimate. Scheduled rest days can contribute learning activity without increasing the denominator.

**Knowledge → Study tools → Seven-day forecast** uses cached cards, their FSRS states and the existing class/personal review calendar. Overdue cards appear separately. Suspended cards are excluded. A buried card can first appear after its release. Select the scope and tap a date to inspect the expected workload.

**My challenge cards** uses missed recalls on two of the last six distinct review dates. Two consecutive Good/Easy study dates without a miss graduate the card. Learners can also pin cards from Controls and remove their pins in the collection. Review due challenges records ordinary ratings. Unlimited practice leaves FSRS state and due dates intact. Each entry offers recent ratings, its next scheduled date, a private memory aid and a report action for assigned cards.

## Living Garden foundation

Known-card milestones use the existing two-week mastery threshold. The receipt recognizes 10, 50 and 100 known cards, and clearing the scheduled selection once per day. An account-keyed achievement receipt records the first award. Closing, refreshing, missing school or changing themes cannot revoke earned growth. For Session 9, use the same stable achievement identifiers as inputs to illustrated garden growth. Add a durable learner-owned achievement store before promising cross-device or post-reinstallation permanence.

## Design references

The review calendar, optional timed prompt and challenge-card browser draw on existing Anki workflows. [Review Heatmap](https://github.com/glutanimate/review-heatmap) · [Speed Focus Mode](https://github.com/glutanimate/speed-focus-mode) · [Advanced Browser](https://github.com/ankitects/advanced-browser) · [FSRS Helper](https://github.com/open-spaced-repetition/fsrs4anki-helper)

The scoped background, theme and receipt choices draw on personal study environments. [Onigiri](https://github.com/thepeacemonk/Onigiri) · [Memory Forest](https://github.com/baraklevy20/memory-forest) · [Custom Background Image](https://github.com/AnKing-VIP/Custom-background-image-and-gear-icon) · [Anki appearance](https://docs.ankiweb.net/manual/preferences) · [Anki Auto Advance](https://docs.ankiweb.net/manual/deck-options)

## See the experience

[Compare all seven themes and Follow app](previews/study-themes.jpg) · [Compare the three presets](previews/study-presets.jpg) · [Study preferences](previews/preferences.jpg)

[Watch a timed reveal](previews/speed-focus.gif) · [Flow Mode](previews/flow-mode.jpg) · [Monthly study calendar](previews/calendar.jpg) · [Seven-day forecast](previews/forecast.jpg)

[Browser checks, measurements and design review](verification.md)
