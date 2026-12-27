## Breaking

- `GroupedBar` is gone: use `<BarChart>`, which draws its series side by side unless `stacked` is set, with the same props.
- `ActivityHeatmap` is gone: use `<ContributionChart views={["calendar"]} stats={false}>` with the same `days`, `weeks`, `end` and `unit`.
- `DonutChart` is gone: use `<PieChart variant="donut">`; its `totalLabel` is now `labels={{ total: "…" }}`.
- Every chart's own words moved into a `labels` object with English defaults, exported as `<chart>Labels`: write `labels={{ empty: "…" }}` instead of `emptyLabel`, `labels={{ category: "…" }}` instead of `categoryName`, `labels={{ target: "…" }}` instead of Gauge's `targetLabel`, `labels={{ root: "…" }}` instead of Treemap's `rootLabel`, `labels={{ biggest, average }}` instead of CompareBars' `statLabels`, and `labels={{ filter: "…" }}` instead of LinkGraph's string `groupLabel`.
- `groupLabel` is now `categoryLabel` on LineChart, BarChart and PixelChart, and BumpChart's `periodLabel` is `categoryLabel` too.
- The list of x-axis names is `categories` everywhere: BumpChart's `periods`, SparklineChart's `labels` and CompareBars' `labels` are now `categories`.
- LinkGraph's `noun` is now `unit`.
- Ridgeline's `domain={[min, max]}` is now `min` and `max`.
- CompareBars no longer formats values as US dollars by default; pass `format` for a currency, or `locale` for the number style.
- Line and Bar charts show their legend whenever there is a reference line, and name the line there (`Flood alert 4.00 m`) instead of beside it; pass `legend={false}` for the old look.

## Added

- Every chart takes `locale` for its numbers, percentages and dates (default `"en-US"`). Plots keep time running left to right on a right-to-left page; text, legends and tooltips follow the page.
- PieChart's `variant="donut"`, with `thickness`, `values` and the total in the middle.
- ContributionChart's `views` (calendar, 3D or both) and `description`.
- Long axis names are spaced out and shortened to fit instead of running into each other, on Line, Bar, Brush, Bump, Composition, Pixel and Streamgraph.

## Fixed

- A `ref` passed to a chart no longer breaks it: Gauge read 0%, and PieChart, SparklineChart and HourHeatmap drew nothing.
- On touch screens a tooltip stays after the finger lifts, until the next tap elsewhere, on LineChart and ten other charts.
- A LineChart with 3,000 points answers the pointer at once; moving over it took 40 ms a step.
- HourHeatmap and every chart with computed positions now match between the server and the browser, so pages built ahead of time no longer fail hydration.
- Streamgraph only names a band where the name fits inside it.
- WaffleChart sits beside its legend once there is room, instead of leaving empty space, and long legend names wrap in WaffleChart and PieChart.
- BumpChart fits every period on a phone, and SankeyChart fades its edge while more of it is scrolled out of view.
- Gauge's scale ends, SlopeChart's column names, FunnelChart's large counts and CompareBars' long names no longer wrap onto two lines or overlap.
- RingStats with no rings shows "No data yet" instead of crashing.
- BrushChart draws negative values below zero instead of flattening them onto it.
- A LineChart value with a gap on both sides shows as a dot instead of disappearing.
- Ridgeline's axis writes large numbers short ("1.2B") unless you pass `format` or `formatAxis`.
- PieChart's biggest slice wears the accent, as the donut's does, and its slices stay solid in Liquid Glass.
- Any accent hue works: in Porcelain the first chart series now stays apart from the second at every `--kiln-signal-hue`, as it does in Liquid Glass, and text on Treemap tiles and the accent on menus keep their contrast.
