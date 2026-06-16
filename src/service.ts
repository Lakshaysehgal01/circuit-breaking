import express from "express";
import axios from "axios";
import { createClient } from "redis";

type eventTypes = {
  service: "serviceD";
  healthy: boolean;
};

const app = express();
const port = 3000 + Number(process.argv[2]);

const health = {
  serviceD: true,
};

const subscriber = createClient();
async function start() {
  await subscriber.connect();

  await subscriber.subscribe("service-health", (message) => {
    const event: eventTypes = JSON.parse(message);
    health[event.service] = event.healthy;
    console.log(
      `[Service on port: ${port}] Updated Health: ${JSON.stringify(health)}`,
    );
  });

  app.get("/feed", async (req, res) => {
    if (!health.serviceD) {
      return res.json({
        source: "fallback",
        data: [],
      });
    }
    try {
      const response = await axios.get("http://localhost:3000/recommendations");
      return res.json({
        source: "serviceD",
        data: response.data,
      });
    } catch (error) {
      return res.json({
        source: "fallback",
        data: [],
      });
    }
  });

  app.listen(port, () => {
    console.log(`service is running at port ${port}`);
  });
}

start();
