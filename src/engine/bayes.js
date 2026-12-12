// P(H1|E) = P(E|H1)·P(H1) / [P(E|H1)·P(H1) + P(E|H0)·(1 − P(H1))]
// H1 = uncontrolled fire, H0 = declared controlled burn. Illustrative, not calibrated.
export function posterior(prior, pEgivenH1 = 0.90, pEgivenH0 = 0.15) {
  const num = pEgivenH1 * prior;
  const den = num + pEgivenH0 * (1 - prior);
  return den === 0 ? null : num / den;
}

export function explainSteps(prior, pEgivenH1 = 0.90, pEgivenH0 = 0.15) {
  const p = posterior(prior, pEgivenH1, pEgivenH0);
  return [
    `Prior P(H1) = ${prior}`,
    `Likelihoods: P(E|H1) = ${pEgivenH1}, P(E|H0) = ${pEgivenH0}`,
    `Posterior P(H1|E) = ${p == null ? 'n/a' : p.toFixed(2)} (illustrative assumptions, not calibrated values)`,
  ];
}
