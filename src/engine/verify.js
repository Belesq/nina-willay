import { CONFIDENCE } from './confidence.js';
/** Cross-check replay/declaration records without treating a hotspot as a confirmed fire. */
export function crossCheck(hotspots=[], declarations=[]) {
  return hotspots.map(h=>{
    const match=declarations.find(d=>Math.abs(d.lat-h.lat)<=.02&&Math.abs(d.lon-h.lon)<=.02);
    return { hotspot:h, confidence:match?CONFIDENCE.CORROBORATED_BY_SECOND_SOURCE:CONFIDENCE.SATELLITE_UNVERIFIED,
      priority:match?'review':'verify', reasons:match?['Nearby community declaration; still needs verification.']:['Satellite hotspot is unverified; it is not a confirmed fire.'] };
  });
}
