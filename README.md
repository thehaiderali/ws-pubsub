# Scalable WebSocket Chat System with Redis Pub/Sub

A horizontally scalable real-time chat system using WebSockets and Redis Pub/Sub.

## Architecture

Multiple WebSocket server instances share a Redis instance for cross-server communication. Messages published to Redis are broadcast to all connected clients across all server instances.

## Prerequisites

- Node.js or Bun runtime
- Redis server running on localhost:6379

## Installation

```bash
cd server-one
bun install

cd ../server-two
bun install
```

## Running the System

Start Redis:

```bash
redis-server
```

Start server instances:

```bash
# Terminal 1
cd server-one
bun run index.ts

# Terminal 2
cd server-two
bun run index.ts
```

Open browsers at:
- http://localhost:3000
- http://localhost:3001

## Server Configuration

| Instance | Port | WebSocket Endpoint |
|----------|------|-------------------|
| Server One | 3000 | ws://localhost:3000 |
| Server Two | 3001 | ws://localhost:3001 |

## Message Protocol

### Client to Server

```json
{
  "type": "chat",
  "text": "message content",
  "username": "webuser",
  "timestamp": 1703123456789
}
```

### Server Broadcast

```json
{
  "type": "chat",
  "username": "User1",
  "text": "message content",
  "userId": 1,
  "timestamp": 1703123456789
}
```

## Project Structure

```
server-one/
├── index.ts          # Server on port 3000
├── index.html        # Chat client
├── package.json      # Dependencies
└── tsconfig.json     # TypeScript config

server-two/
├── index.ts          # Server on port 3001
├── index.html        # Chat client
├── package.json      # Dependencies
└── tsconfig.json     # TypeScript config
```

## Key Dependencies

- `ws` - WebSocket server
- `ioredis` - Redis client with Pub/Sub support
- `typescript` - Type safety

## Troubleshooting

**Redis connection failed**: Ensure Redis is running with `redis-cli ping`

**Port already in use**: Change port number in index.ts or kill existing process

**Messages not broadcasting**: Verify Redis channel subscription is active