# Liquid Glass controls and motion

Compared on 30 December 2026 with the [button](https://liquidglass.onemorethink.dev/docs/button) and
[tabs](https://liquidglass.onemorethink.dev/docs/tabs) examples. Kiln uses the
[renderer at 64e8148](https://github.com/bilalgursen/liquid-glass/tree/64e81488d06060c6e5d3a4625a25d8fcf31afc0b/src/components/liquid-glass)
under its own React controls. See the [source and license review](liquid-glass-license-review.md).

## What changed

The heatmap used to draw a dark glass button inside the period selector. It carried its entire rim
with it. A separate rim around the table toggle and a second edge on the date picker drew attention
away from the labels.

- The track now owns the frosted face. The selected option rests on a single translucent fill.
- A click lifts a clear lens that bends the text and track underneath it. A press lasting 100 ms
  on another option opens the lens at the pointer. Drag follows a faster spring than a click.
  The label stays readable as the flat fill returns.
- The lens loads separately. The flat selection works during loading, without WebGL2, under reduced
  motion and for arrow-key changes. The transient canvas takes no space in a scrollable row at rest.
- Clear buttons pick up nearby colours. Tinted buttons keep the action colour. Hover, press and pull
  run through the same renderer so the icon, label and edge move together.

## Frame measurements

The comparison used a controlled animation clock at 60 Hz. Each step advanced the browser's animation
callbacks and JavaScript timers by 16.67 ms. Canvas samples used every second device pixel at 2× scale,
counting alpha values of at least 100 out of 255. Treat edges as approximate to one CSS pixel.
The static fill is a DOM element. A blank lens canvas at rest is expected.

| Click to Month | Rest height | Peak height | First peak after click |
| --- | ---: | ---: | ---: |
| Reference tabs | 40 px | 54.5 px | 11 frames, 183 ms |
| Kiln heatmap, 007c05f | 28 px | 28 px | No lift |
| Kiln heatmap, updated | 26 px | 35.5 px | 11 frames, 183 ms |

The reference starts on Week. The compact Kiln control starts on 2 weeks. Both drag tests moved
from Month to Year. For the reference Clear button and Kiln's Add to week button, width increased by
about 4.2% on hover and 7.9% ten frames after pressing. The previous Kiln table toggle had a similar
scale response. Its dark face and high-contrast rim made the larger visual difference.

For repeatable comparisons, use the same pointer sequence in every run. Frame numbers start at zero.

| Gesture | Events |
| --- | --- |
| Click | Press the next option at frame 5. Release and click at 10. |
| Drag | Press the selected option at 5. Move to the next centre over frames 19–36. Release at 38. |
| Button | Enter at 5. Press at 25. Move 132 px right and 12 px up over frames 35–48. Release and leave at 54. |

The fixed clock measures the shape of the transition. For a separate real-time check, headless Chrome
ran the compiled Kiln heatmap and button examples at 390 × 900 CSS pixels and 2× scale. Both the first
and repeat interactions averaged 60 animation callbacks per second, with no interval above 25 ms.
This measures browser callbacks on one machine. Pixel readback during the reference capture slowed
the live run, so that run is unsuitable for comparing throughput. Display refresh and GPU performance
can differ on other devices.

Run `pnpm check` to exercise the built site's browser checks, including changing reduced motion while
a lens is moving. To review by hand, open `/glass/charts/hour-heatmap`, `/glass/actions/button` and
`/glass/choice/segmented-control` in light and dark mode. Check the resting selection, click, drag,
release, keyboard focus and the switch back to the flat fill.
