import {getStore} from '@netlify/blobs';
import {handle} from '../../leaderboard.mjs';

export const config = {
  path:'/arena-boards',
  rateLimit:{action:'rate_limit',aggregateBy:['ip'],windowSize:60,windowLimit:90}
};
export default async req=>handle(req,getStore({name:'arena-boards-v1',consistency:'strong'}));
