# Revenue Forecast Lab

An interactive FY2027 planning case study for a fictional B2B software company. Compare independent forecasts for subscription and Professional Services revenue and see how commercial assumptions and delivery capacity change the annual outlook.

## Run the demo

Open **index.html** in a browser. There are no dependencies, accounts or API keys. For GitHub Pages, publish the repository root containing index.html.

Run the checks with Node.js 20 or newer:

    node --test model.test.js

## Try this planning review

1. Open the Base forecast. Compare exit ARR with full-year subscription revenue, then trace the monthly movements in the ARR bridge.
2. Change ARR from Contract & pipeline to Portfolio bridge. Compare the two views side by side and see how the different renewal and bookings assumptions affect the year.
3. Switch Professional Services from Backlog & pipeline to Capacity constrained. Set the team to five FTE and compare capacity, deferred hours and revenue.
4. Try the Downside preset to test weaker retention and a one-month pipeline delay. Export the forecast to retain the method and assumption values with the numbers.

## Forecast methods

| Stream | Method | Calculation |
| --- | --- | --- |
| ARR | Contract & pipeline | Begins with active contract ARR. At each scheduled renewal, applies account-level retention and uplift, adjusted by the preset or user assumptions. Adds opportunity ARR by expected close month, weighted by win probability. |
| ARR | Portfolio bridge | Applies the monthly equivalent of annual retention and a monthly share of portfolio uplift to the remaining ARR. Adds an assumed monthly new-ARR run rate adjusted for pipeline probability and delay. |
| Services | Backlog & pipeline | Spreads delivery hours evenly over planned project months. Booked work has full weight and pipeline uses win probability. T&M revenue follows delivered hours, and milestone revenue is recognised on completion. |
| Services | Capacity constrained | Uses the same project schedule and recognition rules, caps delivery at FTE × 160 hours × billable utilisation, prioritises booked work and then source order within each status, and carries unfinished hours into later months. |
| Services | Prior-year seasonal trend | Applies a growth assumption to each corresponding prior-year month, preserving the seasonal pattern. The project schedule is shown as a separate operational reference. |

Closing ARR is opening ARR less churn plus net expansion or contraction plus new ARR. Monthly subscription revenue uses the midpoint of opening and closing ARR divided by 12. Full-year revenue is the sum of monthly subscription and Services revenue. Pipeline deals scheduled beyond December do not enter the FY2027 forecast.

## Data and scope

The scenario selector loads editable presets. Changing a preset resets its assumptions. The win multiplier applies to pipeline probabilities in the detailed models, with probabilities capped at 100%. In the portfolio method it scales the monthly new-ARR assumption directly. Pipeline delay affects new business and unbooked Services projects. Booked Services schedules retain their original start dates, subject to capacity.

Source records are deterministic and fictional. The app includes 36 opening contracts, 30 sales opportunities, 22 projects and 12 months of Services actuals. View them under **Source data** or edit the fixtures in model.js. The CSV uses unscaled GBP and exposes the monthly bridge, revenue, delivery metrics, selected methods and assumptions.

The midpoint convention approximates subscription recognition. This case study models expected values and pooled capacity, with no contract-level revenue subledger, invoicing, skill matching or probability distributions. The contract method models one renewal per opening contract during the forecast year.
