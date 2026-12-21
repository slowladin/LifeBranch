# Life Blueprint

Choose **Life Blueprint** on the home screen or open the static build at #blueprint. All schedules are fictional. Use the example, enter ranges, or type a draft such as “More family time, earn at least €4,000 per month, work at most 40 hours per week.” The English and Russian phrase parser expects one measure per comma. Check the draft, including any unrecognized phrases, before choosing **Confirm & evolve**. The editor keeps the previous experiment separate until confirmation. Close the tab to discard the draft.

Minimum and maximum are inclusive. Blank entries leave a side open. A target guides selection. The main goal favors higher values except for work, where it favors fewer hours. Use the two slider handles for the selected measure or edit any cell directly. Clear a cell to remove a bound. Confirmed dinner and Sunday protections stay fixed during search and compromise comparisons. No financial or calendar transactions are available.

## Time and income

A simulation month contains four seven-day weeks. A fictional weekday job takes 20 hours a week and pays €600. Extra shifts require the work permission. Draft permission does not change this scenario. Every day reserves four hours for regular tasks. Nightly sleep is constant within a policy and varies from six to ten hours across policies. Protected family dinners reserve an hour per day. Family time is capped by simulated availability after work. Other activities consume the remaining weekly budget. Unallocated time is solo free time and counts against its maximum. The simulator models hours rather than specific appointment times.

The browser evaluates 32 candidates across 20 generations. A generation uses six common training months and six validation months. Selection ranks by months meeting every bound, then by normalized shortfall and excess. Ties use target fit and the selected aspiration, with additional slots for different income and time profiles. A single weekly violation fails that month. Observed outcomes on 18 separate months are shown only after selection. Best fit is an exploratory comparison within this frozen cohort. Passing every simulated month gives no guarantee for a real household.

If no finalist qualifies, the report lists distinct compromises that cover observed extremes. The search also tries removing one flexible time range at a time and increases demand for shifts in the work variant. It discards options with uniformly worse gaps. It never writes these changes to your draft. Price comparisons use the same 18 months for both policies and require both to satisfy every bound. The report compares finalists and up to three reduced-shift variants per finalist. Differences are observed ranges, not statistical confidence intervals. The variants are exploratory and do not enter selection.

## Local model and privacy

The offline build runs without model calls. The optional local service started by python -I -B serve.py adds **Ask local OpenClaw**. Draft from text populates the form locally. The separate OpenClaw button sends only the visible numeric ranges and goal category indicators to the loopback service, including manual corrections. The goal sentence stays in the browser. The service asks local OpenClaw to recommend one mentioned priority. A model reply cannot change limits or permissions. Review the resulting form before confirming. The simulation runs locally in JavaScript. The reference MXC evidence and recorded advisers apply to the standard experiment only.

**Export experiment** includes the confirmed numeric preferences, policies and synthetic outcomes. The goal sentence is excluded. Treat any personal numbers in an export as private.

## Checks

Run python -I -B verify.py for the offline suite, node blueprint-browser.cjs for Chrome and python -I -B test_blueprint.py --live for the optional local model test. The browser test requires playwright-core. All test inputs are synthetic.
