import {Redis} from "ioredis"
const redis=new Redis({
  host:"localhost",
  port:6379
})
export const publisher=redis
export const subsciber=redis
export const st=redis