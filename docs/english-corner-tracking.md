# English Corner tracking

On an English Corner episode card, select **Track English Corner**, choose a Wednesday, tick the students attending, and choose five sentences (default) or two per student. Save before the deadline. The episode must already be released before that deadline. Students see their requirement in the episode and its final writing section.

Completion requires the existing episode completion rules (story finished, quiz passed if present, writing submitted), the assigned sentence minimum, and a meaningful response to the student's chosen final writing prompt. The AI accepts simple English and grammar mistakes when meaning is clear. A failed or uncertain check requires teacher review and never automatically becomes an additional English Corner. Teachers can accept completion, excuse a student, or clear an override, with a note.

The cutoff is exclusive Thursday 00:00 in Asia/Shanghai. Server-created attempt timestamps are authoritative; offline work must synchronize before the deadline. A later successful response is marked late and still requires follow-up. Earlier valid submissions remain evidence even after editing/replaying. Versions cannot be replaced in place after tracking is assigned. Requirements cannot change after the deadline.

Tracking lives in private `teacher_workspace` records under the class owner's identity. Clients can only reach teacher tracking actions through the authenticated learning-content function, which verifies ownership of the fixed English Corner class. Students receive only their own requirement/status. No student data is stored in this repository or in public web assets.

## Scheduled report

The notification route is a local AI automation, not Appwrite Messaging. It runs Thursday at 06:30 Asia/Shanghai, reads Appwrite via `node scripts/english-corner-report.mjs`, and sends the summary through the user's connected Gmail to `david.hepting@cdischina.com`. The Mac must be online and the desktop app running. App/OS sleep, network failures, permissions, or mailbox delivery can delay a report; 07:00 is the delivery target, not an unconditional guarantee. No SMTP/Resend credentials or new Appwrite permissions are needed.

The default report covers the most recent elapsed Wednesday deadline. It includes every tracked student, including all-complete and no-students-selected outcomes, plus uncertain and late statuses. It omits raw answers. A query failure exits nonzero and must be reported as a system failure, never converted to a list of student failures or an all-clear. The automation must check `previousEmail` and Gmail Sent for the exact date/subject/recipient before sending, then record the confirmed Gmail message ID:

```
node scripts/english-corner-report.mjs --date=YYYY-MM-DD --record-email=CONFIRMED_ID
```

To register a successfully created automation, use `--register-automation=CONFIRMED_ID`. To expose a notification problem in the tracking panel, use `--record-error=SHORT_REASON`. These explicit operations update only delivery metadata. A normal report command is read-only. The script loads the existing private `~/.config/learningisfun/appwrite.env` without printing credentials.

The learning-content function also runs every five minutes to check one previously unassessed historical submission (for work completed before tracking was enabled). New submitted work is checked when saved. Paid AI requests use the existing billing/allowance system, deterministic request IDs, and cached checks; ambiguous failures are not automatically rebilled. The check is saved separately from attempt evidence, so AI latency does not change submission time.

Deploy `learning-content` with the existing `deploy-episode-backend.mjs` script, then run `configure-english-corner-schedule.mjs`. The latter preserves function access/scopes and adds no permissions. The generic deployment script also preserves this schedule on future deployments.
