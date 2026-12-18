import express from "express"
import http from "node:http"
import path from "node:path"
import { Server } from "socket.io"
import {publisher,subsciber,st} from "./valkey.config.js"
async function main(){
  const app= express()
   await st.del("clicked")
  const io=new Server()
  await subsciber.subscribe("data:clicked")
  subsciber.on("message",(channel,message)=>{
    if(channel=='data:clicked'){
      const data =JSON.parse(message)

  io.emit('check:data:server',data)
    }

   
  })
const rateLimit=new Map
  app.use(express.static(path.resolve('public')))
  const server= http.createServer(app)
io.attach(server)
io.on('connection',(socket)=>{
 
  console.log("hello from new socket with my id is ",socket.id)
  socket.on("check:data",async ({index,checked})=>{
    const now=Date.now()
    const lastreq=rateLimit.get(socket.id)
    if(lastreq && now-lastreq<5000){
         socket.emit('rate-limit:error', {
        message: 'Wait 5 seconds before making another request'
      })
    
    }
      const rawData=await st.get('clicked')
    let data=rawData?JSON.parse(rawData):[]

data.push({index,checked})
   
       await st.set('clicked',JSON.stringify(data))

    publisher.publish('data:clicked',JSON.stringify({index,checked}))
socket.broadcast.emit('check:data:server',{index,checked})
rateLimit.set(socket.id,now)
  })
 
})
app.get("/hello",async (req,res)=>{
         const rawData=await st.get('clicked')
    let data=rawData?JSON.parse(rawData):[]
res.json(data)
})
const PORT =process.env.PORT||8080
server.listen(PORT,()=>[
  console.log("hello from server form ",PORT)
])
}
main()