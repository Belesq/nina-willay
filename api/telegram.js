import { telegramHandler } from '../server/handlers.js';
import { toVercel } from '../server/vercel.js';

export default toVercel(telegramHandler);
