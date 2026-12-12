const round1 = (n) => Math.round(n * 10) / 10;
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

/**
 * Days since the last hour with ≥ 1 mm of rain, up to refTime.
 * Returns { days, atLeast }. If no rain is found in the data, days = the lookback covered by the
 * data (≈ PAST_DAYS) and atLeast = true: the real value is unknown but at least that many days.
 */
export function daysSinceRain(hours, refTime = Date.now()) {
  const past = hours.map(h => ({ ...h, timestamp: new Date(h.time).getTime() }))
    .filter(h => Number.isFinite(h.timestamp) && h.timestamp <= refTime);
  const rain = past.filter(h => (h.precip ?? 0) >= 1);
  if (rain.length) {
    const lastRain = Math.max(...rain.map(h => h.timestamp));
    return { days: Math.floor((refTime - lastRain) / 86400000), atLeast: false };
  }
  const first = past.length ? Math.min(...past.map(h => h.timestamp)) : refTime;
  return { days: Math.floor((refTime - first) / 86400000), atLeast: true };
}
export function riskLevel(score) {
  if (score == null) return 'Unknown';
  if (score < 30) return 'Low';
  if (score < 45) return 'Moderate';
  if (score < 65) return 'High';
  return 'Very high';
}
// dryAtLeast: dryDays is a lower bound (no rain found within the lookback window).
export function hourlyRisk(hour, dryDays, dryAtLeast = false) {
  const missing = [];
  if (hour.wind == null) missing.push('wind');
  if (hour.rh == null) missing.push('relative humidity');
  if (dryDays == null) missing.push('days since rain');
  const components = {
    wind: hour.wind == null ? null : round1(.45 * Math.min(100, hour.wind / 30 * 100)),
    humidity: hour.rh == null ? null : round1(.35 * (100 - hour.rh)),
    dryness: dryDays == null ? null : round1(.2 * Math.min(100, dryDays / 15 * 100)),
  };
  const score = missing.length ? null : Math.round(components.wind + components.humidity + components.dryness);
  const reasons = [];
  if (hour.wind != null && hour.wind >= 15) reasons.push(`Wind ${hour.wind} km/h (≥ 15 km/h)`);
  if (hour.rh != null && hour.rh < 35) reasons.push(`Low humidity ${hour.rh}%`);
  if (dryDays != null && dryDays >= 7) reasons.push(dryAtLeast ? `≥ ${dryDays} days without rain (lookback limit)` : `${dryDays} days without rain`);
  return { time: hour.time, score, level: riskLevel(score), components, reasons, missing };
}
export function lowerRiskWindows(hoursToday, dryDays) {
  const windows = []; let current = null;
  for (const h of hoursToday) {
    const hr = new Date(h.time).getHours(), r = hourlyRisk(h, dryDays);
    const ok = hr >= 6 && hr < 17 && r.score != null && r.score < 45 && h.wind < 15;
    if (ok) {
      if (current && hr !== current.end) {
        windows.push(current);
        current = null;
      }
      if (!current) current = { start: hr, end: hr + 1, maxScore: r.score };
      else { current.end = hr + 1; current.maxScore = Math.max(current.maxScore, r.score); }
    } else if (current) { windows.push(current); current = null; }
  }
  if (current) windows.push(current);
  return windows.filter(w => w.end - w.start >= 2);
}
function compareAfternoon(hours) {
  const avg = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : null;
  const pick = (from,to,f) => hours.filter(h => { const n=new Date(h.time).getHours(); return n>=from&&n<to; }).map(f).filter(v=>v!=null);
  const morning=avg(pick(6,12,h=>h.risk.score)), afternoon=avg(pick(12,18,h=>h.risk.score));
  const windM=avg(pick(6,12,h=>h.wind)), windA=avg(pick(12,18,h=>h.wind));
  const rhM=avg(pick(6,12,h=>h.rh)), rhA=avg(pick(12,18,h=>h.rh));
  return { morningAvg: morning==null?null:Math.round(morning), afternoonAvg: afternoon==null?null:Math.round(afternoon),
    rises: morning!=null&&afternoon!=null&&afternoon>=morning+5,
    windUp: windM!=null&&windA!=null&&windA>=windM+2, rhDown: rhM!=null&&rhA!=null&&rhA<=rhM-5 };
}
/** Keep every field consumed by the UI/mock contract; dayOffset 1 means tomorrow. */
export function dailySummary(community, weather, dayOffset = 0) {
  const target = new Date(); target.setHours(0,0,0,0); target.setDate(target.getDate()+dayOffset);
  const dry = daysSinceRain(weather.hours, dayOffset === 0 ? Date.now() : target.getTime());
  const dryDays = dry.days;
  const day = target.toDateString();
  const today = weather.hours.filter(h=>new Date(h.time).toDateString()===day);
  const hours = today.map(h=>({...h,risk:hourlyRisk(h,dryDays,dry.atLeast)}));
  const windows = lowerRiskWindows(today,dryDays), scored=hours.filter(h=>h.risk.score!=null);
  const peak=scored.reduce((a,b)=>b.risk.score>(a?.risk.score??-1)?b:a,null);
  const missing=hours.filter(h=>h.risk.missing.length).map(h=>`${String(new Date(h.time).getHours()).padStart(2,'0')}:00 — ${h.risk.missing.join(', ')}`);
  const afternoon=compareAfternoon(hours);
  const daylight=hours.filter(h=>{const n=new Date(h.time).getHours();return n>=6&&n<17;});
  const maxWind=Math.max(...daylight.map(h=>h.wind??-Infinity)), rhs=daylight.map(h=>h.rh).filter(v=>v!=null);
  return { afternoon, daylight:{maxWind:Number.isFinite(maxWind)?maxWind:null,minRh:rhs.length?Math.min(...rhs):null},
    community, date:localDate(target), dayOffset, isForecast:dayOffset>0, dryDays, dryDaysAtLeast:dry.atLeast, hours, windows,
    postpone:windows.length===0,
    peak:peak&&{hour:new Date(peak.time).getHours(),score:peak.risk.score,level:peak.risk.level,wind:peak.wind,rh:peak.rh},
    missing, source:weather.source, fetchedAt:weather.fetchedAt, isDemo:false };
}
