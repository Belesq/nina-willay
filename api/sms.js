import { smsHandler } from '../server/voice.js';
import { toVercel } from '../server/vercel.js';

export default toVercel(smsHandler);
