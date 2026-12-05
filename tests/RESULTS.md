# Functional test results

Target: http://localhost:5183/ (Python Playwright, chromium)

| # | Test | Status | Detail |
|---|---|---|---|
| 1 | 1 focus: click paper -> textarea focused | PASS |  |
| 2 | 2 rapid typing 200 chars @60ms | PASS | 200/200 match; ink contains text |
| 3 | 3 wrapping: caret-marker top + rail-stage transform change | PASS | ink height 150->286 (wrapped); marker top 75.0->127.0 (viewport-anchored, not asserted); rail 'translateY(2.18554px) \| matrix(1, 0, 0, 1, 0, 2.18554)' -> 'translateY(53.0363px) \| matrix(1, 0, 0, 1, 0, 53.0363)' |
| 4 | 4 backspace x5 + Enter | PASS |  |
| 5 | 5 cursor nav: Home/ArrowRight/ArrowLeft insertion offsets | PASS |  |
| 6 | 6 select word via setSelectionRange + insertText | PASS |  |
| 7 | 7 undo/redo Control+z / Meta+z (record) | PASS | Control+z -> 'abc'; then Meta+z -> 'ab' (behaviour recorded, not asserted) |
| 8 | 8 unicode: textarea + ink layer intact | PASS |  |
| 9 | 9 3000-char limit + counter | PASS | length=3000; counter='3,000 / 3,000' |
| 10 | 10 carriage grip aligned with caret (<=12px) | PASS | diff=-4.0px |
| 11 | 11 carriage drag 60px left decreases selectionStart | PASS | selectionStart 55->48 |
| 12 | 12 persistence across reload | PASS |  |
| 13 | 13 sound toggle state change | PASS | before={'p': 'true', 'l': 'Mute sounds', 't': ''} after={'p': 'false', 'l': 'Enable sounds', 't': ''} |
| 14 | 14 reduced motion: typing works | PASS |  |
| 15 | 15 WebGL fallback (no swiftshader, --disable-webgl) | PASS | typing value correct; .rail-stage canvas present=False |
| 16 | 16 desktop: Start writing focuses textarea; no h-overflow | PASS | focus ok; no overflow at 1440/1280/1024/768/390/375 |
| 17 | 17 no uncaught page errors (all tests) | PASS | 0 pageerror events |

Page errors collected: 0
