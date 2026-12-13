import { statusHandler } from '../server/status.js';
import { toVercel } from '../server/vercel.js';

export default toVercel(statusHandler);
