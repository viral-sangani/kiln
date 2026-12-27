## Breaking

- AnalyticsDashboard takes your daily numbers instead of finished figures: pass `dates` and give each metric `values` (with `aggregate`, `change`, `format`); the figure, its change against the range before and the chart are worked out from them. Metrics without `values` still take a fixed `value` and `delta`. `trend` and `deltaUnit` are gone (use `detail`, and `change: "points"`); `series` and `points` are gone (a metric's `values` is its series).
- AnalyticsDashboard's table takes your own rows: `rows` with `columns` (Data table columns), `rowKey`, `filters` for the tabs and `searchText`. The built-in campaign columns and the `AnalyticsDashboardRow`, `AnalyticsDashboardStatus` and `AnalyticsDashboardColumn` types are gone; `defaultHiddenColumns` takes column keys.
- Fewer blocks, named for what they are for (each listed in renamed.json):
  - removed SocialOverview (use SocialDashboard), WorkforceShowcase (use CommandHero), PasskeyLogin (use PasswordlessSignIn), PaintedLogin (use SignIn with your own `art`), SalesToday (use RevenueCard), CtaSection (use CtaBanner with `align="center"`), and the exported block parts Panel, Delta and Sparkline (use Card, StatCard and the Sparkline chart);
  - renamed WorkforceCommand to CommandHero, SignInSteps to PasswordlessSignIn, ResourceSidebar to DualSidebar, SalesKpiRow to KpiRow and CustomerSummary to TopCustomers, with the same props;
  - the three-step SignUp is now WorkspaceSignUp, and SignUp is the one-card form that was SignUpCard.
- KpiRow's `SalesKpi` type is now `KpiRowMetric`.
- SiteFooter no longer reads the clock for its copyright year: pass `year` (from your build or server), or the line reads "© Brand" without one.
- PlannerCalendar's event colour `"violet"` is now `"plum"`.

## Added

- Every block passes `ref` and the native props of its root on; AppShell, AppearanceSettings, ApprovalWithHistory, BalanceCard, BuildHealth, ChatPanel, DataTests, ErrorBudget, KpiRow, PlannerCalendar, ProfitAndLoss, PromptCache, RevenueCard, TaskTable, TopCustomers, TrendsCard, WorkspaceSidebar and WorkspaceSignUp did not.
- BuildHealth, DataTests and ErrorBudget take a `locale` for the numbers they write.
- Loading and error states for the data cards and RecordsTable: `loading` shows placeholders, `error` shows a message with a retry button when you pass `onRetry`, and `stateLabels` replaces their words. On BalanceCard, BuildHealth, DataTests, ErrorBudget, ProfitAndLoss, PromptCache, RevenueCard, TopCustomers, TrendsCard and RecordsTable. ApprovalWithHistory takes `labels` for the words it writes and a `locale` for the time it stamps on a decision.
- AnalyticsDashboard: metrics pick what the chart draws (`metric`, `defaultMetric`, `onMetricChange`), and the chart dashes the period before underneath; `loading`, `error` with `onRetry`, an empty table state, `labels` for every word it writes, `ref` and the native props of its root.

## Fixed

- Blocks lay out right to left: their padding, margins, borders, corners and text alignment follow the writing direction.
- A `ref` passed to AppointmentCalendar, BlogGrid, CompanyRecord, ComparisonTable, ContactRecord, DualSidebar, SiteHeader or WeekDashboard no longer replaces the block's own, which stopped things like a press inside SiteHeader keeping its menu open.
- BuildHealth works out how far under target it is from the rounded figure it shows, so 88% against 90% reads "2 pts under", not "1.9".
