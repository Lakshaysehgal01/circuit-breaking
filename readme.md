# Redis Pub/Sub Circuit Breaker Demo

A simple demonstration of how Redis Pub/Sub can be used to propagate service health information across multiple microservices and implement a basic circuit breaker pattern.

## Problem Statement

Imagine a distributed system with multiple microservices.

```text
Service A
Service B
Service C
      |
      v
Service D
```

Services A, B, and C depend on Service D.

When Service D becomes slow or unhealthy, continuing to send requests to it can lead to:

- Long TCP connections
- Increased latency
- Thread exhaustion
- Cascading failures
- Complete system degradation

Instead of allowing every service to discover this independently, Service D publishes its health status through Redis Pub/Sub.

All dependent services receive the update and immediately stop making requests to Service D, returning fallback data instead.

This is a simplified example of:

- Circuit Breakers
- Graceful Degradation
- Event-Driven Architecture
- Distributed Configuration Updates

---

## Architecture

```text
                Redis Pub/Sub
                       ^
                       |
                service-health
                       |
                  Service D
              (Health Publisher)

                       |
      ---------------------------------
      |               |              |
      v               v              v

 Service A       Service B      Service C

 Updates local   Updates local   Updates local
 health state    health state    health state

 Uses fallback   Uses fallback   Uses fallback
 when unhealthy  when unhealthy  when unhealthy
```

---

## How It Works

### Healthy State

1. Service D is healthy.
2. Services A, B, and C call Service D normally.
3. Real data is returned.

```text
A --> D
B --> D
C --> D
```

---

### Failure State

Service D publishes:

```json
{
  "service": "serviceD",
  "healthy": false
}
```

All subscribers receive the event:

```js
health.serviceD = false;
```

Now requests are short-circuited:

```js
if (!health.serviceD) {
  return {
    source: "fallback",
    data: [],
  };
}
```

No request is sent to Service D.

---

### Recovery State

Service D publishes:

```json
{
  "service": "serviceD",
  "healthy": true
}
```

All services update their local state and resume normal traffic.

---

## Running Redis

Using Docker:

```bash
docker run -d --name redis -p 6379:6379 redis
```

Verify:

```bash
docker ps
```

---

## Start Service D

```bash
npm run service-d
```

Runs on:

```text
http://localhost:3000
```

---

## Start Subscriber Services

Terminal 1:

```bash
npm run service 1
```

Runs on:

```text
http://localhost:3001
```

Terminal 2:

```bash
npm run service 2
```

Runs on:

```text
http://localhost:3002
```

Terminal 3:

```bash
npm run service 3
```

Runs on:

```text
http://localhost:3003
```

---

## Test Normal Flow

```bash
curl http://localhost:3001/feed
```

Response:

```json
{
  "source": "serviceD",
  "data": {
    "recommendations": ["Redis", "Kafka", "System Design"]
  }
}
```

---

## Simulate Failure

```bash
curl -X POST http://localhost:3000/fail
```

All subscriber services receive:

```text
[Service on port: 3001] Updated Health: {"serviceD":false}
[Service on port: 3002] Updated Health: {"serviceD":false}
[Service on port: 3003] Updated Health: {"serviceD":false}
```

Now:

```bash
curl http://localhost:3001/feed
```

Response:

```json
{
  "source": "fallback",
  "data": []
}
```

The request never reaches Service D.

---

## Simulate Recovery

```bash
curl -X POST http://localhost:3000/recover
```

Subscribers receive:

```text
{"serviceD":true}
```

Normal traffic resumes automatically.

---

## Learning Objectives

This project demonstrates:

- Redis Pub/Sub
- Event-driven communication
- Health propagation across services
- Circuit breaker concepts
- Graceful degradation
- Preventing cascading failures

---

## Limitation

Redis Pub/Sub does not persist messages.

Example:

1. Service D publishes `healthy=false`
2. Service A is restarting
3. Service A misses the event
4. Service A comes back with stale state

### Production Solution

Store the latest health status in Redis:

```js
await redis.set("serviceD-health", JSON.stringify({ healthy: false }));
```

On startup:

```js
const currentHealth = await redis.get("serviceD-health");
```

This combines:

```text
Redis Pub/Sub
+
Redis Key-Value Storage
```

and prevents services from missing critical state changes.

---

## Future Improvements

- Redis Streams instead of Pub/Sub
- Automatic health checks
- Half-open circuit state
- Retry policies
- Exponential backoff
- Multiple dependent services
- Service registry integration
- Distributed configuration service
- Metrics and monitoring dashboard

```

This project is intentionally small and focused on understanding how Redis Pub/Sub can be used to distribute service health information and implement a lightweight circuit breaker mechanism in a microservice architecture.
```
