## Fixed

- On right-to-left pages, animated numbers and words keep their order: Rolling number, Slot text, Text morph, Text reveal, Scroll reveal, Chromatic text and the buttons whose label rolls. Arabic and other joined scripts move word by word, so their letters stay joined.
- Tree view, Comment thread, Image compare, Timeline scrubber, Avatar groups, Copy field and Phone input follow the page's direction. Charts, JSON and phone numbers stay left to right on every page.
- Carousel can be dragged and flicked on right-to-left pages, and its arrows, arrow keys and cylinder turn around. The thumbs of Switch and Theme toggle, Usage meter's bar, Reasoning's side line and Arc picker's brackets sit on the right side.
- Code block, File diff, Audio player, Step slider, card numbers, countdowns and key hints read left to right on every page.
- Blocks write the change beside a figure in their `locale`.
- The `rtl:` and `ltr:` styles follow the nearest `dir`, so a left-to-right part of a right-to-left page is not mirrored.
