# Design

Project-specific design rules. The base rules are in `.claude/rules/10-ui.md` (app-factory);
parameters are in `brand.json`. Values live only in the generated tokens.

## Tone of voice
<!-- 3 "yes" and 3 "no" example sentences, in en and it. -->

## Landing hierarchy
<!-- Fixed order of blocks on the main screen; what the hero figure is. -->

## Domain semantics
<!-- What each domain state/colour means and where it may appear. -->

## Overrides of the base rules
<!-- Each line: rule overridden → what applies instead → [D-NNN]. Empty means none. -->

## Target devices
Default test devices, mirrored in `brand.json` `platform.devices` (that file wins; the setup
wizard proposes these and the owner may edit them).

| Device | Viewport (CSS px) | DPR | Physical |
|---|---|---|---|
| Galaxy Z Fold 4, cover (folded) | 344 x 882 | 2.625 | 904 x 2316, 6.2" |
| Galaxy Z Fold 4, main (unfolded) | 690 x 829 | 2.625 | 1812 x 2176, 7.6" |

Source: owner-supplied figures (2026-12-14); physical resolutions from GSMArena; the CSS values
agree with physical / DPR (904 / 2.625 = 344, 1812 / 2.625 = 690). Samsung does not publish CSS
viewports and no independent table lists the Fold 4, so confirm on the device (browser
`window.innerWidth`). `window.innerHeight` is lower than the viewport height (browser bars, taskbar);
the DPR also changes with the display-size setting. The cover is very narrow and tall, the main
screen almost square: do not stretch a phone layout.

## Mockups
| Page or flow | Mockup | Status |
|---|---|---|
