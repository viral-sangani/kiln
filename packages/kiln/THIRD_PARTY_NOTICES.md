# Third-party notices

Kiln's own code is MIT licensed (see LICENSE). Kiln also contains code from the projects below. Their licenses
require that the copyright notice and the permission notice travel with every copy, so this file ships inside
the `@kiln/ui` package.

The Liquid Glass theme (`src/themes/glass/`) copies no third-party code. Its component and block modules only
re-export Porcelain's, so the notices below cover them through the Porcelain files they point to; its look
(tokens and material layer) is original Kiln work.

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

## Arc: free components and blocks (MIT)

- Source: <https://github.com/kuratlielia/uiarc>, directories `registry/components/` and `registry/blocks/`, commit
  `8302b52`.
- Used in: the Porcelain files whose header names Arc as their source. Each one names its upstream path and lists
  what Kiln changed (styling rewritten from CSS modules as design-token utilities, Kiln's component API, and
  accessibility fixes).
- Not included: Arc Pro components, blocks, screens and templates, and any reconstruction of them. Arc's Pro
  license does not allow them in a component library, and it does not cover the sample content in Arc's previews.

```
MIT License

Copyright (c) 2026 Elia Kuratli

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

## beUI: free components (MIT)

- Source: <https://github.com/starc007/ui-components>, commit `76c1804`.
- Used in: the Porcelain files whose header names beUI as their source. Each one names its upstream path and lists
  what Kiln changed.
- Not included: beUI Pro (pro.beui.dev). Its license does not allow its source in a component library or a public
  repository. Free and Pro items share some names; Kiln takes code only from the public repository above.

```
MIT License

Copyright (c) 2026 Saurabh Chauhan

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

## Panelo UI: free blocks (MIT)

- Source: <https://github.com/raycanvas-ai/paneloui>, directory `components/panelo/`, commit `e619cf0`.
- Used in: the Porcelain files whose header names Panelo UI as their source. Each one names its upstream path and
  lists what Kiln changed.
- Not included: Panelo Pro, whose license does not allow its source in a component library or a public repository;
  and the third-party material in the free repository: the Transitions.dev "Texts reveal" snippet in
  `styles/globals.css` (under its own paid license), the Remix and Keyline icons, and other companies' logos.

```
MIT License

Copyright (c) 2026 Raycanvas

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
