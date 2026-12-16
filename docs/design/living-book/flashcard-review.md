# Living Book flashcard review

The review screen pairs the warm paper and Fold & Leaf mark from Living Book with the next-card stack from Direction C. During a drag the lower sheet reveals the next prompt. The answer appears on the top sheet only after the learner asks for it.

## Reading and rating

Tap the card or use Space or Enter to reveal. Swipe left for Again, up for Hard, right for Good or down for Easy. Keys 1 through 4 use that same order, including on a keyboard-mapped controller. The Controls menu remembers the rating-button preference on the device. Tall answers scroll inside the paper. The folio and mastery strip still accept vertical ratings.

A deliberate 48-pixel drag commits on release. A flick can commit from 16 pixels when its recent velocity reaches 0.44 pixels per millisecond on the dominant axis. The velocity window is 100 milliseconds. Cancellation, focus loss and hiding the tab clear a drag. Reduced motion removes the tilt, flight and pacing delay.

## Progress and scheduling

New, learning and review count the unique cards still in the session. A difficult card can return. Its leaf fills when the card finishes the session. The answer’s mastery label uses the existing FSRS state and interval buckets. Unlimited practice and parent browsing leave scheduling history intact.

The page handles session transitions. StudyCard renders the prompt and answer, useSwipeCard tracks input, and the flashcard service applies the existing FSRS rules. Each scheduled answer saves the state, review, event, session totals and sync operations in one local transaction. A failed save leaves the answer available to retry.

Immediate Undo restores the previous state and removes the pending review and event together. The latest rating is held from upload until the next rating, session exit or a two-minute recovery window. After an upload starts, the history is immutable. Refreshing reopens deck study from the saved schedule. It can change the order of the remaining cards.


## Weekly study schedules

In Classes, the teacher can edit a class and select its review weekdays. A student can use My review schedule in Knowledge to follow class defaults or set a personal override. A shared deck uses the union of its class days. Personal decks default to daily study. Saving a schedule requires a connection. The cached schedule works offline.

A long FSRS interval becomes eligible at the start of the first selected local calendar day on or after its due date. Short learning steps retain their clock time on a study day. Once a review becomes due it stays available on off-days as well. Changing weekdays recalculates eligibility from the original FSRS date. Only rating the card changes its FSRS state.

Scheduled sets take due cards first, oldest first across the selected decks. A set limit bounds one sitting. Unfinished cards remain in the backlog. Fresh cards enter on study days after the due queue clears. Reopening a set uses the remaining daily new-card allowance. Combined decks share an allowance equal to the largest selected deck limit. Unlimited practice remains available on any day.
