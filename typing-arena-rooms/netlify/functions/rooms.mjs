import {getStore} from '@netlify/blobs';
import {handle} from '../../handler.mjs';
export const config={path:'/arena-rooms',rateLimit:{action:'rate_limit',aggregateBy:['ip'],windowSize:60,windowLimit:1200}};
export default async req=>handle(req,getStore({name:'arena-v1',consistency:'strong'}));
