## Breaking

- `MetricStrip` is gone: use `<StatsBand variant="strip">`. Each metric's `delta: { text, trend }` becomes `delta` (a percent number), `deltaLabel` and `goodDirection`.
- `Spinner` keeps five looks: `ring`, `dots`, `bars`, `dot-matrix` and `glyphs`. `dither`, `morph`, `comet`, `scramble` (with `word`), `metaballs`, `newton` and `helix` are gone; `ring` or `dots` fit where they were.
- `Toaster`: `label` is now `labels.region`.
- `NotificationStack`: `label`, `viewAllLabel`, `collapseLabel` and `emptyLabel` are now `labels.title`, `labels.viewAll`, `labels.collapse` and `labels.empty`.
- `PullToRefresh`: the five `*Label` props are now `labels.pulling`, `labels.release`, `labels.refreshing`, `labels.done` and `labels.refresh`.
- `Reactions` and `ReactionPicker`: `placement` is now `side`, and `addLabel` is now `labels.add`.
- `ChangelogEntry`: `readMoreLabel`, `readLessLabel` and `kindLabels` are now one `labels` object (`readMore`, `readLess`, `new`, `improved`, `fixed`).
- `CopyPromptBox`: `copyLabel` and `copiedLabel` are now `labels.copy` and `labels.copied`.
- `TestimonialWall`: the default `aria-label` is now `labels.region`; `aria-label` still overrides it.
- `NewsletterSignup`: `placeholder`, `buttonLabel`, `successTitle`, `resetLabel` and `errorMessage` are now `labels.placeholder`, `labels.submit`, `labels.doneTitle`, `labels.restart` and `labels.failed`; `title` defaults to "Subscribe by email", and `description` and `privacy` have no default.
- `WaitlistForm`: no default `count`, `people`, `shareUrl` or `joinedNote`; pass your own, or the joined state leaves them out. Its words are in `labels`.
- `StickySignup`: its words are in `labels`, and `title` and `description` have no default.
- `NewsletterSignup`, `WaitlistForm` and `StickySignup` no longer pretend to succeed without `onSubscribe` / `onJoin` or `action`: they say the address couldn't be sent.

## Added

- `NewsletterSignup`, `WaitlistForm`, `StickySignup` and `FeedbackWidget` post as real forms: `action` takes a URL or a React form action, with `name`, `method` (POST by default), `error` for the server's message, `status` / `defaultStatus` / `onStatusChange`, and they reset with their form.
- `CookieConsent`: `action` sends each choice to your server first (FormData with `choice` and the allowed categories), shows its error and keeps the bar open if it fails; `error` shows a server message; a screen reader hears when the choice is saved.
- `StatsBand`: `variant="strip"`, per-stat `delta`, `deltaLabel`, `goodDirection` and `comparison`, and `locale`.
- `labels` with English defaults on `Toaster`, `NotificationStack`, `NotificationCenter`, `OnboardingChecklist`, `PullToRefresh`, `ReactionPicker`, `Reactions`, `Countdown`, `DateChip`, `AnnouncementBar`, `AnnouncementPill`, `ChangelogEntry`, `CopyPromptBox`, `TestimonialWall`, `CookieConsent` (`saved`, `failed`) and the sign-up forms; each exports its defaults (`toasterLabels`, `countdownLabels`, ...).
- `locale` on `Countdown`, `DateChip` (words now follow its plural rules), `Progress`, `NotificationCenter`, `AnnouncementBar`, `Reactions`, `ReactionPicker`, `WaitlistForm` and `StatsBand`.
- `AlertBanner`, `EmptyState`, `AnnouncementPill`, `ChangelogEntry`, `CopyPromptBox`, `CtaBanner`, `FeatureTabs` and `TestimonialWall` pass `id`, `style`, `data-*`, `aria-*`, event handlers and (where they have one node) `ref` to their root.
- `Progress`: `fallbackLabel` for the name read when there is no label.

## Fixed

- `CookieConsent`, `FeedbackWidget`, `NotificationStack`, `OnboardingChecklist`, `PullToRefresh` and `ReactionPicker` pass your `ref` to their root and keep working, instead of dropping it.
- `AnnouncementBar` on a narrow screen (below 35rem) shows its message again, instead of an empty band with the controls on the left.
- A toast with one very long word wraps it instead of overflowing the card.
- Right-to-left pages: padding, close buttons, arrows, progress fills and arrow keys in the feedback and marketing components follow the writing direction.
- `NotificationStack`'s cards have their shadows, so the folded stack reads as cards and not as one block.
