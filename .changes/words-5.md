## Added

- Company record, Contact record, Designer profile and Social dashboard take `labels`: every word they write themselves, on screen and for screen readers, in menus, dialogs, empty states and announcements, can be replaced, and they pass the close and "Show more" words on to their dialogs, drawer, popovers and breadcrumbs.
- Company record and Designer profile take `locale` for the counts they write; Designer profile lists its featured links the locale's way ("A, B, and C" in English), and Social dashboard writes its shares as the locale's percentages.

## Fixed

- Social dashboard: in a right-to-left page the activity grid's left and right arrow keys now move the way the days run.
- Contact record: a pinned local time writes plain spaces, so a page built ahead of time matches the browser's.
