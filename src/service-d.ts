import express from "express";
import { createClient } from "redis";

const app = express();

let healthy = true;

const publisher = createClient();

async function start() {
  await publisher.connect();

  app.get("/recommendations", (req, res) => {
    if (!healthy) {
      return res.status(503).json({
        message: "server D is unhealthy",
      });
    }
    res.status(200).json({
      recommendations: ["redis", "kafka", "system design"],
    });
  });

  app.post("/fail", async (req, res) => {
    healthy = false;

    await publisher.publish(
      "service-health",
      JSON.stringify({
        service: "serviceD",
        healthy: false,
      }),
    );

    res.send("service-d set to fail");
  });

  app.post("/recover", async (req, res) => {
    healthy = true;
    await publisher.publish(
      "service-health",
      JSON.stringify({
        service: "serviceD",
        healthy: true,
      }),
    );

    res.send("service d is healthy now");
  });

  app.listen(3000, () => {
    console.log("service D is listening on port 3000");
  });
}

start();
