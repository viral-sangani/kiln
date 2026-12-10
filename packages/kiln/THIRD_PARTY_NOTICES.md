# Third-party notices

Kiln's own code is MIT licensed (see LICENSE). Kiln also contains code from the project below. Its license
requires that the copyright notice and the permission notice travel with every copy, so this file ships inside
the `@kiln/ui` package.

## UI Stacks: free components (MIT)

- Source: <https://github.com/nazmijavier/uistacks>, directory `components/`, commit `71248f2`.
- Used in: `src/themes/porcelain/components/**` (the Porcelain theme), 72 files. Each file names its upstream
  path in its header and lists what Kiln changed (design tokens and theme utilities, a shared reduced-motion
  hook, motion tokens, a few hard-coded colours replaced by tokens, and the fixes listed in docs/port-report.md).
- Not included: UI Stacks Pro components, blocks and templates, and the UI Stacks free blocks. Those
  are covered by the UI Stacks license at <https://uistacks.dev/license>, which does not allow them in
  a component library. Kiln's blocks in `src/themes/porcelain/blocks/` are original work.

```
MIT License

Copyright (c) 2026 UI Stacks (Meya Lab)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
