// Keep only a feature vector and [score, bytes per 1000 pixels] per setting.
// Truncate scores so rounding up cannot make a candidate clear the target.
export function train(rows) {
  if (rows.length < 5) throw new Error('Training requires at least five examples')
  return rows.map(({ features, size, results }) => [
    features.map(value => +value.toFixed(4)),
    ...results.map(({ score, bytes }) => [Math.floor(score), Math.round(1000 * bytes / size)])
  ])
}
