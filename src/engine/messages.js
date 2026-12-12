const pad=h=>`${String(h).padStart(2,'0')}:00`, windowText=w=>`${pad(w.start)}–${pad(w.end)}`;
const DISCLAIMER='Experimental indicator. Does not guarantee safety. Follow local rules and authorities.';
export function buildCard(s) {
  return {status:s.postpone?'Postpone burning today':'Lower relative risk hours available',
    variables:[{label:'Days since rain',value:`${s.dryDays}`},{label:'Peak wind',value:s.peak?`${s.peak.wind} km/h at ${pad(s.peak.hour)}`:'n/a'},
      {label:'Humidity at peak',value:s.peak?.rh!=null?`${s.peak.rh}%`:'n/a'},{label:'Peak indicator',value:s.peak?`${s.peak.score}/100 (${s.peak.level})`:'n/a'}],
    why:s.postpone?'No block of 2+ hours between 06:00 and 17:00 has an indicator under 45 and wind under 15 km/h.':
      `Between ${s.windows.map(windowText).join(' and ')} the indicator stays under 45 and wind under 15 km/h.`,
    uncertainty:`Weights are unvalidated assumptions. Forecasts can change; local wind in valleys can differ from the grid forecast.${s.missing.length?` Missing data: ${s.missing.join('; ')}.`:''}`,
    advice:['Tell your neighbours and the community authority before burning.','Clear a firebreak and keep water and tools ready.','Never leave the burn alone; stop if the wind picks up.'],
    source:s.source,fetchedAt:s.fetchedAt,disclaimer:DISCLAIMER};
}
export function buildRadioScript(s,lang='en') {
  const es=lang==='es', day=s.dayOffset===1?(es?'mañana':'tomorrow'):(es?'hoy':'today');
  const intro=es?`Atención, comunidad de ${s.community.name}.`:`Attention, ${s.community.name} community.`;
  const body=s.postpone?(es?`No hay horas de menor riesgo relativo para quemar ${day}. Nina Willay recomienda posponer la quema.`:`There are no lower relative risk hours for burning ${day}. Nina Willay recommends postponing burns.`):
    (es?`Para ${day}, las horas de menor riesgo relativo son ${s.windows.map(windowText).join(' y ')}.`:`For ${day}, lower relative risk hours are ${s.windows.map(windowText).join(' and ')}.`);
  const advice=es?'Avise a sus vecinos, haga una línea cortafuego y tenga agua lista.':'Tell your neighbours, clear a firebreak and keep water ready.';
  const disclaimer=es?'Indicador experimental: no garantiza seguridad. Siga las normas y a las autoridades locales.':DISCLAIMER;
  return [intro,body,advice,disclaimer].join(' ');
}
export function buildSMS(s) {
  return s.postpone?`NINA WILLAY ${s.community.name} ${s.date}: POSTPONE burning ${s.dayOffset===1?'tomorrow':'today'}. Experimental, not a safety guarantee.`:
    `NINA WILLAY ${s.community.name} ${s.date}: lower relative risk ${s.windows.map(windowText).join(', ')}. Warn neighbours, keep water. Experimental.`;
}
export function quechuaFragments(s) {
  const make=(key,es,en)=>({key,file:`/audio/${key}.mp3`,qu:null,es,en,temp:true}), tomorrow=s.dayOffset===1;
  const out=[make('greeting','Atención, comunidad.','Attention, community.'),make(`community_${s.community.id}`,s.community.name,s.community.name),
    make(tomorrow?'day_tomorrow':'day_today',tomorrow?'Mañana:':'Hoy:',tomorrow?'Tomorrow:':'Today:')];
  if(s.postpone) out.push(make('status_postpone','No queme. Posponga la quema.','Do not burn. Postpone burning.'));
  else { out.push(make('status_window','Horas de menor riesgo relativo:','Lower relative risk hours:')); for(const w of s.windows){out.push(make('from','desde','from'),make(`hour_${String(w.start).padStart(2,'0')}`,pad(w.start),pad(w.start)),make('to','hasta','to'),make(`hour_${String(w.end).padStart(2,'0')}`,pad(w.end),pad(w.end)));} }
  out.push(make('disclaimer','Es un indicador experimental. No garantiza seguridad. Siga a sus autoridades.','This is an experimental indicator. It does not guarantee safety. Follow your authorities.'));
  return out;
}
