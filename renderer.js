console.log("✅ Renderer loaded");

const video = document.getElementById("video");
const canvas = document.getElementById("overlay");
const ctx = canvas.getContext("2d");

let detecting = false;

let stats = { ball: 0, person: 0, bat: 0 };
let timeline = [];

// VIDEO EVENTS
video.addEventListener("play", () => {
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  canvas.style.width = video.clientWidth + "px";
  canvas.style.height = video.clientHeight + "px";

  detecting = true;
  detectFrame();
});

video.addEventListener("pause", () => detecting = false);

// DETECTION LOOP
async function detectFrame() {

  if (!detecting || video.paused || video.ended) return;

  try {

    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = video.videoWidth;
    tempCanvas.height = video.videoHeight;

    const tempCtx = tempCanvas.getContext("2d");
    tempCtx.drawImage(video, 0, 0);

    const frameData = tempCanvas.toDataURL("image/jpeg");

    const response = await fetch("http://127.0.0.1:5000/detect", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ image: frameData })
    });

    const data = await response.json();

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // RESET
    stats = { ball: 0, person: 0, bat: 0 };

    if (data.detections) {
      data.detections.forEach(det => {

        const { x1, y1, x2, y2 } = det;

        let color = "lime";
        if (det.class === "sports ball") color = "yellow";
        if (det.class === "person") color = "cyan";
        if (det.class === "baseball bat") color = "orange";

        // BOX
        ctx.lineWidth = 3;
        ctx.strokeStyle = color;
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

        // LABEL
        const label = det.class + " " + (det.confidence * 100).toFixed(1) + "%";

        ctx.fillStyle = color;
        ctx.fillRect(x1, y1 - 20, 120, 20);

        ctx.fillStyle = "black";
        ctx.fillText(label, x1 + 5, y1 - 5);

        // STATS
        if (det.class === "sports ball") stats.ball++;
        if (det.class === "person") stats.person++;
        if (det.class === "baseball bat") stats.bat++;

        // TIMELINE
        const t = video.currentTime.toFixed(1);
        timeline.push(`${t}s - ${det.class}`);

        if (timeline.length > 15) timeline.shift();
      });
    }

    // UPDATE UI
    document.getElementById("stats").innerHTML = `
      <h3>📊 Analytics</h3>
      <p>Ball: ${stats.ball}</p>
      <p>Players: ${stats.person}</p>
      <p>Bat: ${stats.bat}</p>
    `;

    document.getElementById("timeline").innerHTML = `
      <h3>⏱ Timeline</h3>
      <ul>${timeline.map(e => `<li>${e}</li>`).join("")}</ul>
    `;

  } catch (err) {
    console.log("Error:", err);
  }

  requestAnimationFrame(detectFrame);
}