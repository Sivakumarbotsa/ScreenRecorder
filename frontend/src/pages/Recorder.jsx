import React, { useState, useRef } from "react";
import Swal from "sweetalert2";
import "./styles.css"; // custom styles

function App() {
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [chunks, setChunks] = useState([]);
  const [videoURL, setVideoURL] = useState(null);
  const [timer, setTimer] = useState(0);
  const [intervalId, setIntervalId] = useState(null);
  const [uploadedList, setUploadedList] = useState([]);

  const videoRef = useRef();

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });

      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) setChunks((prev) => [...prev, e.data]);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        setVideoURL(URL.createObjectURL(blob));
      };

      recorder.start();
      setMediaRecorder(recorder);
      setRecording(true);
      setChunks([]);

      // start timer
      let sec = 0;
      const id = setInterval(() => {
        sec++;
        setTimer(sec);
        if (sec >= 180) stopRecording(); // auto stop at 3 mins
      }, 1000);
      setIntervalId(id);
    } catch (err) {
      console.error("Error:", err);
      Swal.fire("❌ Error", "Permission denied or error starting recording", "error");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      mediaRecorder.stream.getTracks().forEach((track) => track.stop()); // stop screen capture
    }
    setRecording(false);
    clearInterval(intervalId);
    setIntervalId(null);
  };

  const downloadVideo = () => {
    const blob = new Blob(chunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "recording.webm";
    a.click();
  };

  const uploadVideo = async () => {
    const blob = new Blob(chunks, { type: "video/webm" });
    const formData = new FormData();
    formData.append("recording", blob, "recording.webm");

    try {
      const res = await fetch("http://localhost:5000/api/recordings", {
        method: "POST",
        body: formData,
      });
      await res.json();
      Swal.fire("✅ Success", "Uploaded successfully!", "success");
      fetchRecordings();
    } catch (err) {
      Swal.fire("❌ Error", "Upload failed", "error");
    }
  };

  const fetchRecordings = async () => {
    const res = await fetch("http://localhost:5000/api/recordings");
    const data = await res.json();
    setUploadedList(data);
  };

  return (
    <div className="container">
      <h1>🎥 Screen Recorder</h1>

      <div className="controls">
        <button
          className="btn start"
          onClick={startRecording}
          disabled={recording}
        >
          ⏺ Start Recording
        </button>
        <button
          className="btn stop"
          onClick={stopRecording}
          disabled={!recording}
        >
          ⏹ Stop Recording
        </button>

        <p className="timer">
          ⏱ {Math.floor(timer / 60)}:{String(timer % 60).padStart(2, "0")}
        </p>
      </div>

      {videoURL && (
        <div className="card">
          <h3>📺 Preview</h3>
          <video ref={videoRef} src={videoURL} controls width="600"></video>
          <div className="actions">
            <button className="btn download" onClick={downloadVideo}>
              ⬇ Download
            </button>
            <button className="btn upload" onClick={uploadVideo}>
              ☁ Upload
            </button>
          </div>
        </div>
      )}

      <hr />
      <h2>📂 Uploaded Recordings</h2>
      <button className="btn refresh" onClick={fetchRecordings}>
        🔄 Refresh List
      </button>

      <div className="recordings-list">
        {uploadedList.map((rec) => (
          <div className="record-card" key={rec.id}>
            <p>
              <b>{rec.filename}</b> <br />
              {(rec.size / 1024).toFixed(1)} KB |{" "}
              {new Date(rec.createdAt).toLocaleString()}
            </p>
            <video
              src={`http://localhost:5000${rec.url}`}
              controls
              width="250"
            ></video>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
