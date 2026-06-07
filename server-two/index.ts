import fs from "fs"
import http from "http"
import { WebSocketServer, WebSocket } from "ws"
import Redis from "ioredis"

const redis = new Redis()
const redisPublisher = new Redis()

const html = fs.readFileSync("index.html")
const server = http.createServer({}, (req: http.IncomingMessage, res: http.ServerResponse) => {
    res.writeHead(200, { "Content-Type": "text/html" })
    res.end(html)
})

const port = 3001

const wss = new WebSocketServer({
    server
})

const clients = new Map<WebSocket, { id: number; connectedAt: string; username: string }>()
let nextClientId = 1

redis.subscribe("CHAT")

redis.on("message", (channel: string, message: string) => {
    if (channel === "CHAT") {
        const parsed = JSON.parse(message)
        wss.clients.forEach((client) => {
            if (client.readyState === 1) {
                client.send(JSON.stringify({
                    type: parsed.type,
                    username: parsed.username,
                    text: parsed.text,
                    userId: parsed.userId,
                    timestamp: parsed.timestamp
                }))
            }
        })
    }
})

function broadcastToAll(type: string, payload: any, excludeSocket: WebSocket | null = null) {
    const message = JSON.stringify({
        type: type,
        ...payload,
        timestamp: Date.now()
    })
    
    if (type === "chat" || type === "broadcast") {
        redisPublisher.publish("CHAT", JSON.stringify({
            type: type,
            ...payload,
            timestamp: Date.now()
        }))
    }
    
    wss.clients.forEach((client) => {
        if (client !== excludeSocket && client.readyState === 1) {
            client.send(message)
        }
    })
}

function sendToClient(socket: WebSocket, type: string, payload: any) {
    if (socket.readyState === 1) {
        socket.send(JSON.stringify({
            type: type,
            ...payload,
            timestamp: Date.now()
        }))
    }
}

wss.on("connection", (socket: WebSocket, req: http.IncomingMessage) => {
    const clientId = nextClientId++
    const clientInfo = {
        id: clientId,
        connectedAt: new Date().toISOString(),
        username: `User${clientId}`
    }
    clients.set(socket, clientInfo)
    
    console.log(`Client ${clientId} connected`)
    
    sendToClient(socket, "system", {
        text: `Welcome! You are ${clientInfo.username}`,
        isWelcome: true
    })
    
    broadcastToAll("broadcast", {
        event: "join",
        username: clientInfo.username,
        userId: clientId,
        message: `${clientInfo.username} joined the chat`
    }, socket)
    
    socket.on("message", (message: Buffer) => {
        try {
            const data = JSON.parse(message.toString())
            
            if (data.type === "chat") {
                const broadcastMessage = {
                    username: clientInfo.username,
                    text: data.text,
                    userId: clientId
                }
                
                redisPublisher.publish("CHAT", JSON.stringify({
                    type: "chat",
                    ...broadcastMessage,
                    timestamp: Date.now()
                }))
                
                console.log(`${clientInfo.username}: ${data.text}`)
            } else {
                redisPublisher.publish("CHAT", JSON.stringify({
                    type: "chat",
                    username: clientInfo.username,
                    text: message.toString(),
                    userId: clientId,
                    timestamp: Date.now()
                }))
                console.log(`${clientInfo.username}: ${message.toString()}`)
            }
        } catch (e) {
            redisPublisher.publish("CHAT", JSON.stringify({
                type: "chat",
                username: clientInfo.username,
                text: message.toString(),
                userId: clientId,
                timestamp: Date.now()
            }))
            console.log(`${clientInfo.username}: ${message.toString()}`)
        }
    })
    
    socket.on("close", () => {
        console.log(`Client ${clientId} disconnected`)
        
        redisPublisher.publish("CHAT", JSON.stringify({
            type: "broadcast",
            event: "leave",
            username: clientInfo.username,
            userId: clientId,
            message: `${clientInfo.username} left the chat`,
            timestamp: Date.now()
        }))
        
        clients.delete(socket)
    })
})

server.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`)
})