import { voiceAckHandler } from '../server/voice.js';
import { toVercel } from '../server/vercel.js';

export default toVercel(voiceAckHandler);
