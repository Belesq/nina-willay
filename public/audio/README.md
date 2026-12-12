# Audio fragments (TEMP until native Quechua recordings)

The phone simulator plays one file per fragment key, in order: `/audio/<key>.mp3`.
If a file is missing, it falls back to the browser's Spanish text-to-speech (labeled TEMP AUDIO), or to silence.

Only recordings made by a native Quechua speaker, with their consent, count as real Quechua audio.
Do not use machine translation for Quechua.

## Keys to record (short, one idea each)

| Key | Spanish reference | English |
|---|---|---|
| `greeting` | Atención, comunidad. | Attention, community. |
| `community_calca`, `community_pisac`, `community_urubamba`, `community_ollantaytambo`, `community_chinchero` | Community name | Community name |
| `day_today` | Hoy: | Today: |
| `day_tomorrow` | Mañana: | Tomorrow: |
| `status_window` | Horas de menor riesgo relativo: | Lower relative risk hours: |
| `status_postpone` | No queme. Posponga la quema. | Do not burn. Postpone burning. |
| `from` | desde | from |
| `to` | hasta | to |
| `hour_06` … `hour_17` | 06:00 … 17:00 | 06:00 … 17:00 |
| `afternoon_rises` | En la tarde sube el riesgo. No queme en la tarde. | Risk rises in the afternoon. Do not burn in the afternoon. |
| `advice` | Avise a sus vecinos y al Willaq. Haga cortafuego. Tenga agua lista. | Tell your neighbours and the Willaq. Make a firebreak. Keep water ready. |
| `disclaimer` | Es un indicador experimental. No garantiza seguridad. Siga a sus autoridades. | This is an experimental indicator. It does not guarantee safety. Follow your authorities. |

Format: mono MP3, 1–4 seconds each, no music. Add the Quechua transcript for each key to `quechuaFragments` in the engine.
