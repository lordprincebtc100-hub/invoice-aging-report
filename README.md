# Invoice Aging Report

[Open calculator](https://invoice-aging-report.humaneadage4096.chatgpt.site)

**Scenario** · No further payments for seven days. Current invoices are assumed due today. The comparison keeps all other inputs fixed. Save plan downloads the current inputs and labels as unencrypted JSON. Open saved plan validates the file and recalculates results. Saved plan v2 includes the optional recovery target; existing v1 plans reopen with the target blank. Pinned comparisons are temporary.

See how much customers still owe, separate current balances from overdue ones and flag invoices ready for follow-up.

Choose how many days late a payment must be before you follow up. The report subtracts partial payments and leaves settled invoices off the follow-up list.

## Partial settlement at the threshold

At 30 days, an invoice for 100 with 40 already paid contributes 60 to follow-up. A 29-day invoice and a fully settled invoice contribute zero.

[Calculation](site/engine.js) · [Regression test](tests/engine.test.js) · [Related work: Weekly Cash Flow](https://github.com/lordprincebtc100-hub/weekly-cash-flow) · [Portfolio](https://github.com/lordprincebtc100-hub/data-analysis-portfolio)

## How to use it

Intended users are bookkeepers reviewing unpaid invoices. Use the same reporting date for every invoice. Enter the original amount, payments received and days overdue. Use zero days for invoices due today or later. Use reference codes instead of customer names.

**Features** — Identify overdue amounts, outstanding balances and invoices at the selected threshold. The optional cash recovery target ranks eligible unpaid invoices by largest outstanding balance (then age and row order), selects the fewest that could meet the target if paid in full, and reports any uncovered amount. This is a transparent planning aid, not a payment forecast or instruction to contact customers. Disputed balances must be reconciled first. Users can add, remove and edit rows, calculate, clear, load a worked example and print the result.

**Outside v1** — Sending collection notices, accounting sync and customer credit scoring. No account, cloud sync or third-party integration.

## Worked example

Open the app and select **Try example**. These are fictional inputs for checking the calculation. The 45-day invoice has 600 left to pay. A newer overdue bill adds 350 to the overdue total but is below the 30-day follow-up threshold.

The example passes when the headline reads **600.00**, all rows appear in the breakdown and editing any input hides the previous result. No adoption or impact figures have been assumed.

### Compare two options

Select **Pin for comparison** after calculating. Edit an amount or time, then calculate again. The pinned copy includes the original inputs and results. Print both together or remove the pinned copy. Clear and Try example replace both plans after confirmation. Reloading may discard the session. Check your print preview for clipped fields before sharing.

## Architecture and actual data model

```mermaid
flowchart LR
    User --> Form
    Form --> Validation
    Validation --> Engine
    Engine --> Report
    Report --> Print[Browser print dialog]
    Validation --> Errors[Correct invalid fields]
```

The HTTPS host serves static files only. The DOM holds one editable plan plus an optional read-only comparison with the fields below and 1–50 rows. Each row has an optional 45-character label and the numeric fields listed below. Position determines display order. These are the implemented local form fields. There are no database tables, persistent collections or external schemas.

| Plan field | Input |
|---|---|
| Follow-up after (days) | 1.0 to 3650.0, up to 0 decimal places |
| Cash recovery target | Optional / 0 to 5000000000, up to 2 decimal places |

| Row field | Input |
|---|---|
| Invoice total | 0.0 to 100000000.0, up to 2 decimal places |
| Paid | 0.0 to 100000000.0, up to 2 decimal places |
| Days overdue | 0.0 to 36500.0, up to 0 decimal places |

`site/engine.js` parses decimal text to scaled integers, validates ranges and calculates the report. `site/app.js` reads the form and renders text safely. The aging report visits rows once; optional collection prioritisation sorts eligible unpaid rows (O(n log n) time, O(n) report space). The 50-row bound remains.

**Trust boundary** — No login or backend. Anyone with access to the tab can read the plan. No app storage, analytics or submission endpoints. The host may log page requests. Browser history restoration and print files are outside the app’s control. Use a private device, avoid identifiers and protect printouts.

## Failure handling

Overpayments are rejected. Fully paid invoices never trigger follow-up. Reconcile disputed balances separately. Missing fields, negatives, unsupported precision and out-of-range inputs block calculation. Use a decimal point without grouping separators. Row labels may repeat and each entry counts separately. Removing the last row leaves a blank row. Replacing an edited plan asks for confirmation.

No runtime API calls means no API quota or retry loop. If a static asset fails, restore connectivity and reload before entering data. For host HTTP 429 responses, respect Retry-After and avoid repeated refreshes. A failed print can be retried while the plan is open. Unsaved work can be lost on navigation.

## Phased build and verification

| Phase | Acceptance check |
|---|---|
| Setup | Serve site locally. The form opens on a phone and desktop without credentials. |
| Vertical slice | Run the worked example above, check every row and print preview. |
| Edge cases | Run npm test, clear a required field and check for an error. Cancel a reset and verify the entries remain. |
| Deployment | Publish only site over HTTPS. Repeat the example from the public URL, check the console and confirm the report prints. Roll back by redeploying the previous known good site folder. |

## Run and deploy

Use Node 22+ for tests and Python 3 for local hosting. There are no runtime dependencies.

```sh
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open http://127.0.0.1:8080. For GitHub Pages select GitHub Actions under Settings → Pages, then run **Test and publish** manually from main. Pushes run tests only.

## Release and privacy

Reconcile disputes, credits and payments before contacting anyone. See the [deployment, data handling and recovery checklist](RELEASE.md).
