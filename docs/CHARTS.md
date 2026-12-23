# Charts

`lab/charts.html` is a design-lab reference for showing numbers over time. It uses invented data and is not a shipped component. `lab/chart-model.js` holds the arithmetic, separate from drawing.

## Rules it demonstrates

- **Start at zero**, with one scale and round steps.
- **A missing reading is a gap**, never a zero and never joined up. It is left out of the average, and the page says so.
- **Two series look different without color:** the current period is solid in the app's color; the earlier one is dashed gray, or a short line in columns.
- **Say it in words.** Choose a day by touch, pointer or arrow keys and read a full sentence. Every value is also in a table.
- **Keep it quiet:** thin lines, no number on every point, no animation.
- **Time runs left to right**, including in right-to-left pages.

Use a plain number instead when there is only one value to show. Checks: `tests/chart-model.test.js` and `tests/browser-charts.mjs`.
