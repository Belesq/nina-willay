# Quechua audio recording guide

These are the fragment keys returned by `quechuaFragments()` in `src/engine/messages.js` (`FRAGMENT_CATALOG`). A native speaker records each key once; the app assembles any day's voice message from them. Save one file per key as `{key}.mp3` in this folder (or run `node scripts/import_audio.mjs <folder>` on the phone recordings). Keys without a file keep the **TEMP AUDIO** label in the app.

The Quechua text is intentionally not written here: the speaker says it in their own words. The Spanish and English text is the meaning, not a script to translate word for word. The printable version for the recording session is [`docs/RECORDING_SCRIPT.md`](../../docs/RECORDING_SCRIPT.md).

How a message is assembled: `greeting` → community → `day_today`/`day_tomorrow` → `alert_high` or `alert_low` → `avoid_all`, or for each range `avoid_from` + hour + `to` + hour → `why_afternoon` → `if_fire` → `precautions` → `not_permit` → `closing`.

| Key / file name | Spanish meaning | English meaning |
|---|---|---|
| `greeting` | Atención, comunidad. | Attention, community. |
| `community_calca` | Calca | Calca |
| `community_pisac` | Pisac | Pisac |
| `community_urubamba` | Urubamba | Urubamba |
| `community_ollantaytambo` | Ollantaytambo | Ollantaytambo |
| `community_chinchero` | Chinchero | Chinchero |
| `day_today` | Hoy. | Today. |
| `day_tomorrow` | Mañana. | Tomorrow. |
| `alert_high` | Hoy hay condiciones de mucho peligro de fuego. Escuche al Willaq. | Today there are conditions of high fire danger. Listen to the Willaq. |
| `alert_low` | Hoy el peligro de fuego es menor, pero tenga cuidado. | Today the fire danger is lower, but be careful. |
| `why_afternoon` | En la tarde el viento sube por la ladera y el pasto se seca; por eso el fuego se escapa más fácil. | In the afternoon the wind climbs the slope and the grass dries; that is why fire escapes more easily. |
| `avoid_all` | Hoy evite todo uso de fuego. | Today avoid any fire use. |
| `avoid_from` | Evite el fuego desde | Avoid fire from |
| `to` | hasta | to |
| `hour_06` | 06:00 | 06:00 |
| `hour_07` | 07:00 | 07:00 |
| `hour_08` | 08:00 | 08:00 |
| `hour_09` | 09:00 | 09:00 |
| `hour_10` | 10:00 | 10:00 |
| `hour_11` | 11:00 | 11:00 |
| `hour_12` | 12:00 | 12:00 |
| `hour_13` | 13:00 | 13:00 |
| `hour_14` | 14:00 | 14:00 |
| `hour_15` | 15:00 | 15:00 |
| `hour_16` | 16:00 | 16:00 |
| `hour_17` | 17:00 | 17:00 |
| `hour_18` | 18:00 | 18:00 |
| `if_fire` | Si en su comunidad se usa fuego de todos modos: | If your community uses fire anyway: |
| `precautions` | Haga cortafuego, tenga agua, nunca deje el fuego solo, avise al Willaq. | Make a firebreak, keep water, never leave the fire alone, tell the Willaq. |
| `not_permit` | Esto no es un permiso para quemar. | This is not a permit to burn. |
| `closing` | Gracias. Cuidemos nuestra comunidad. | Thank you. Let us look after our community. |
| `press_one` | Marque 1 si escuchó este aviso. | Press 1 if you heard this alert. |
| `reminder` | Todavía no confirmó el aviso de hoy. | You have not confirmed today’s alert yet. |
| `thanks_confirmed` | Gracias, su confirmación quedó registrada. | Thank you, your confirmation was recorded. |
| `relayed` | Gracias por avisar a su comunidad. | Thank you for telling your community. |
| `name_check` | Pregunta para usted: ¿cómo diría «aviso de fuego» en su comunidad? ¿«Nina Willay» suena natural? Grabe su respuesta. | Question for you: how would you say “fire warning” in your community? Does “Nina Willay” sound natural? Record your answer. |

## Speaker consent

Participation is voluntary. See [`docs/CONSENT.md`](../../docs/CONSENT.md) and the consent sentence in `docs/RECORDING_SCRIPT.md`. Do not publish a recording without the speaker's informed permission.
