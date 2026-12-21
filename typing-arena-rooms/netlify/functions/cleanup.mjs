import {getStore} from '@netlify/blobs';
import {clean} from '../../handler.mjs';
export const config = {schedule:'15 * * * *'};
export default async ()=>{await clean(getStore({name:'arena-v1',consistency:'strong'}));};
