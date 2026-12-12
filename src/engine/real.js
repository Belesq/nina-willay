export { fetchHourly } from './weather.js';
export { daysSinceRain, riskLevel, hourlyRisk, lowerRiskWindows, dailySummary } from './risk.js';
export { buildCard, buildRadioScript, buildSMS, quechuaFragments } from './messages.js';
export { posterior, explainSteps } from './bayes.js';
export { CONFIDENCE } from './confidence.js';
export { crossCheck } from './verify.js';
export { runCycle } from './agents.js';
export const IS_MOCK = false;
export const COMMUNITIES = [
  {id:'calca',name:'Calca',lat:-13.3226,lon:-71.9567,approx:true},
  {id:'pisac',name:'Pisac',lat:-13.4236,lon:-71.8506,approx:true},
  {id:'urubamba',name:'Urubamba',lat:-13.3047,lon:-72.1158,approx:true},
  {id:'ollantaytambo',name:'Ollantaytambo',lat:-13.2583,lon:-72.2633,approx:true},
  {id:'chinchero',name:'Chinchero',lat:-13.3925,lon:-72.0486,approx:true},
];
