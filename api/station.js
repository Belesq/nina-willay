import { stationHandler } from '../server/station.js';
import { toVercel } from '../server/vercel.js';

export default toVercel(stationHandler);
