# Third-Party Licenses — `@lich-viet/calendar-engine`

This file records every runtime third-party dependency pinned inside `packages/calendar-engine/package.json` in accordance with [`docs/adr/ADR-005-006-007.md`](../../docs/adr/ADR-005-006-007.md) (`ADR-007` Option `4B`) and [`docs/reviews/design-gate.md`](../../docs/reviews/design-gate.md) (`DEF-G02-01`).

---

## 1. `astronomy-engine`

- **Package Name:** `astronomy-engine`
- **Pinned Version:** `2.1.19` (exact pin in `packages/calendar-engine/package.json`, locked in `pnpm-lock.yaml`)
- **Author:** Donald Cross (`cosinekitty`)
- **Repository:** `https://github.com/cosinekitty/astronomy`
- **SPDX License:** `MIT`
- **Verification Date:** `2026-12-19` (verified directly against installed `packages/calendar-engine/node_modules/astronomy-engine/package.json` and `esm/astronomy.js` header inside Docker container)
- **Architectural Role (`ADR-007`):** Isolated strictly behind the internal `AstronomyProvider` port (`packages/calendar-engine/src/domain/types.ts`, adapter implemented in `C04`/`C08`) to compute New Moon instants and Sun ecliptic longitudes in `UT` for conversion to `Asia/Ho_Chi_Minh` (`UTC+7`) civil dates. Zero direct imports outside `src/astronomy/`.

### Verbatim License Text (from `astronomy-engine@2.1.19` `esm/astronomy.js`)

```text
MIT License

Copyright (c) 2019-2023 Don Cross <cosinekitty@gmail.com>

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
