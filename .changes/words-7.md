## Added

- Every word these blocks write themselves can be replaced through a `labels` prop: BalanceCard, BlogGrid, BuildHealth, ChangelogFeed, ChatPanel, CommandHero, ComparisonTable, DataTests, ErrorBudget, FaqSection, HeroSection, NotFound, PageHeader, PlanComparison, ProfitAndLoss, PromptCache, RecordsTable, RevenueCard, SiteFooter, SiteHeader, TopCustomers and TrendsCard; AnalyticsDashboard's labels also name its sidebar (`sidebar`).
- These blocks pass words on to the Kiln components inside them: `chartLabels` (BalanceCard, ProfitAndLoss, RevenueCard, TrendsCard), `paginationLabels` (BlogGrid, RecordsTable), `tableLabels` and `toolbarLabels` (RecordsTable), `messageLabels` and `promptLabels` (ChatPanel), `breadcrumbsLabels` (PageHeader) and `copyLabels` (HeroSection).
- PlanComparison takes a `locale` for its default prices.
- ChangelogFeed, FaqSection, HeroSection, PageHeader, SiteFooter and SiteHeader read right to left: their arrows turn around, and the header's current-link bar and the feed's bullets and notes sit on the reading side.

## Fixed

- SiteHeader's ← and → follow the writing direction on a right-to-left page.
- ProfitAndLoss's chart, BlogGrid's pager and filter counts, and TrendsCard's default figures now follow `locale` instead of always writing en-US numbers.
