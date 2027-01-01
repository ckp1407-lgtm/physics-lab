import {group} from './common.js';
import {absoluteZero} from './absolute-zero.js?v=0.16.0';
import {heating} from './heat-capacity.js?v=0.17.0';
import {heatEquilibrium} from './heat-equilibrium.js?v=0.18.0';
import {heatWork} from './heat-work.js?v=0.19.0';
export default group('熱',[absoluteZero,heating,heatEquilibrium,heatWork]);
