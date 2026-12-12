export function posterior(prior, pEgivenH1, pEgivenH0) {
  const numerator=pEgivenH1*prior, denominator=numerator+pEgivenH0*(1-prior);
  return denominator===0 ? null : numerator/denominator;
}
export function explainSteps(prior,pEgivenH1,pEgivenH0) {
  const value=posterior(prior,pEgivenH1,pEgivenH0);
  return [`Prior P(H1) = ${prior}`,`Likelihoods: P(E|H1) = ${pEgivenH1}, P(E|H0) = ${pEgivenH0}`,
    `Posterior P(H1|E) = ${value==null?'n/a':value.toFixed(2)} (illustrative assumptions, not calibrated values)`];
}
