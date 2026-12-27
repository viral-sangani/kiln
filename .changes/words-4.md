## Added

- Dispatch board and Week dashboard take `labels`, and Task table takes `wordLabels` (its `labels` already lists the tags tasks carry), for every word they write themselves, including what screen readers hear, the menus, empty states and forms, and the words of the Dialog, Drawer, Select, Time picker, Input, Textarea, Date chip, Data table and Pagination inside them.
- Dispatch board, Week dashboard and Task table take `locale` (default "en-US") for their dates, times and numbers: Task table no longer writes English month names, and Dispatch board's hour axis and new visit form follow the locale's clock.
