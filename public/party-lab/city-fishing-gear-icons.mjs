// Compatibility adapter for earlier shop and inventory consumers.
import {cityItemIcon} from './city-item-icons.mjs?v=1';
export function fishingGearIcon(key){return ['bamboo_rod','river_rod','ocean_rod','worm_bait','glow_bait'].includes(key)?cityItemIcon(key):null;}
