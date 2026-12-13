import { yesterdayHandler } from '../server/yesterday.js';
import { toVercel } from '../server/vercel.js';

export default toVercel(yesterdayHandler);
