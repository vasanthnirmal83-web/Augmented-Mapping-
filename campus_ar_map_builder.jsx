import React, { useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, MapPin, Trash2, Upload, Camera, Compass, School } from "lucide-react";

const starterLocations = [
  {
    id: 1,
    name: "Reception / Main Entry",
    category: "Access",
    description: "Primary arrival point on the 2nd floor, 666 Burrard Street",
    x: 20,
    y: 70,
    lat: "",
    lng: "",
  },
  {
    id: 2,
    name: "Classroom Zone",
    category: "Academic",
    description: "Main teaching and learning area",
    x: 48,
    y: 34,
    lat: "",
    lng: "",
  },
  {
    id: 3,
    name: "Student Services",
    category: "Support",
    description: "Student help, advising, and academic support",
    x: 72,
    y: 56,
    lat: "",
    lng: "",
  },
  {
    id: 4,
    name: "Faculty / Admin",
    category: "Administration",
    description: "Faculty and academic administration area",
    x: 60,
    y: 22,
    lat: "",
    lng: "",
  },
];

function downloadFile(filename, content, type = "application/json") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function CampusARMapBuilder() {
  const mapRef = useRef(null);
  const [campusName, setCampusName] = useState("Acsenda School of Management");
  const [tagline, setTagline] = useState("NV Indoor AR Map Builder");
  const [heroImage, setHeroImage] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedMessage, setCapturedMessage] = useState("Use your camera to capture the indoor space map.");
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [locations, setLocations] = useState(starterLocations);
  const [selectedId, setSelectedId] = useState(starterLocations[0].id);
  const [newCategory, setNewCategory] = useState("Academic");

  const selected = useMemo(
    () => locations.find((l) => l.id === selectedId) || locations[0],
    [locations, selectedId]
  );

  const updateSelected = (field, value) => {
    setLocations((prev) =>
      prev.map((loc) => (loc.id === selectedId ? { ...loc, [field]: value } : loc))
    );
  };

  const addLocation = () => {
    const id = Date.now();
    const next = {
      id,
      name: `New Point ${locations.length + 1}`,
      category: newCategory,
      description: "Add details here",
      x: 50,
      y: 50,
      lat: "",
      lng: "",
    };
    setLocations((prev) => [...prev, next]);
    setSelectedId(id);
  };

  const removeSelected = () => {
    if (!selected) return;
    const filtered = locations.filter((l) => l.id !== selected.id);
    setLocations(filtered);
    if (filtered.length) setSelectedId(filtered[0].id);
  };

  const onMapClick = (e) => {
    if (!selected || !mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    updateSelected("x", Math.max(0, Math.min(100, Number(x.toFixed(1)))));
    updateSelected("y", Math.max(0, Math.min(100, Number(y.toFixed(1)))));
  };

  const exportJson = () => {
    const payload = {
      campusName,
      tagline,
      generatedAt: new Date().toISOString(),
      locations,
    };
    downloadFile(
      `${campusName.toLowerCase().replace(/\s+/g, "-")}-map-data.json`,
      JSON.stringify(payload, null, 2)
    );
  };

  const exportViewerHtml = () => {
    const payload = JSON.stringify({ campusName, tagline, locations }, null, 2);
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${campusName} AR Viewer</title>
<style>
body{font-family:Arial,sans-serif;margin:0;background:#0f172a;color:#fff}
.wrap{max-width:960px;margin:0 auto;padding:24px}
.card{background:#111827;border-radius:20px;padding:20px;margin-bottom:18px}
button{padding:12px 16px;border-radius:12px;border:none;cursor:pointer;font-weight:600}
video{width:100%;border-radius:20px;background:#000}
.badge{display:inline-block;padding:6px 10px;border-radius:999px;background:#1f2937;margin:4px 8px 0 0}
.overlay{position:relative;margin-top:16px}
.pin{position:absolute;transform:translate(-50%,-50%);background:rgba(255,255,255,.92);color:#111;padding:8px 10px;border-radius:12px;font-size:12px;min-width:120px}
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    <h1>${campusName}</h1>
    <p>${tagline}</p>
    <button id="startBtn">Start Camera View</button>
    <p id="status">Tap the button to allow camera access.</p>
  </div>
  <div class="card">
    <video id="video" autoplay playsinline muted></video>
    <div class="overlay" id="overlay" style="height:260px"></div>
  </div>
</div>
<script>
const DATA = ${payload};
const startBtn = document.getElementById('startBtn');
const video = document.getElementById('video');
const status = document.getElementById('status');
const overlay = document.getElementById('overlay');
DATA.locations.forEach(loc => {
  const el = document.createElement('div');
  el.className = 'pin';
  el.style.left = loc.x + '%';
  el.style.top = loc.y + '%';
  el.innerHTML = '<strong>' + loc.name + '</strong><br/>' + loc.category;
  overlay.appendChild(el);
});
startBtn.addEventListener('click', async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    video.srcObject = stream;
    status.textContent = 'Camera started successfully.';
  } catch (err) {
    status.textContent = 'Camera access was blocked or unavailable: ' + err.message;
  }
});
</script>
</body>
</html>`;
    downloadFile(`${campusName.toLowerCase().replace(/\s+/g, "-")}-viewer.html`, html, "text/html");
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setHeroImage(String(reader.result));
    reader.readAsDataURL(file);
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      setCapturedMessage("Camera is live. Position the view and capture your indoor map base.");
    } catch (error) {
      setCapturedMessage(`Unable to access camera: ${error.message}`);
    }
  };

  const captureFromCamera = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/png");
    setHeroImage(dataUrl);
    setCapturedMessage("Indoor map base captured. Now click on the image to place your points.");
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const clearCapturedMap = () => {
    setHeroImage("");
    setCapturedMessage("Map image cleared. You can start the camera again.");
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-slate-500">
                <School className="h-5 w-5" />
                <span>NV Indoor Campus AR Map Builder</span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight">Create your indoor campus map with your camera</h1>
              <p className="mt-2 max-w-3xl text-slate-600">
                Build the Acsenda indoor map from a live camera capture, place markers on the captured space, and export the data for a student-facing camera link.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={exportJson} className="rounded-2xl"><Download className="mr-2 h-4 w-4" />Export JSON</Button>
              <Button variant="outline" onClick={exportViewerHtml} className="rounded-2xl"><Camera className="mr-2 h-4 w-4" />Export Viewer</Button>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="rounded-3xl shadow-sm lg:col-span-1">
            <CardHeader>
              <CardTitle>NV Branding & Campus Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Campus Name</Label>
                <Input value={campusName} onChange={(e) => setCampusName(e.target.value)} className="mt-2 rounded-2xl" />
              </div>
              <div>
                <Label>Subtitle</Label>
                <Input value={tagline} onChange={(e) => setTagline(e.target.value)} className="mt-2 rounded-2xl" />
              </div>
              <div>
                <Label>Capture Indoor Map with Camera</Label>
                <div className="mt-2 space-y-3">
                  <div className="flex flex-wrap gap-3">
                    <Button type="button" variant="outline" className="rounded-2xl" onClick={startCamera}>
                      <Camera className="mr-2 h-4 w-4" />Start Camera
                    </Button>
                    <Button type="button" className="rounded-2xl" onClick={captureFromCamera}>
                      <Compass className="mr-2 h-4 w-4" />Capture Map Base
                    </Button>
                    <Button type="button" variant="outline" className="rounded-2xl" onClick={clearCapturedMap}>
                      Clear Image
                    </Button>
                  </div>
                  <p className="text-sm text-slate-500">{capturedMessage}</p>
                  {cameraActive && (
                    <video ref={videoRef} className="w-full rounded-3xl border bg-black" autoPlay playsInline muted />
                  )}
                  <canvas ref={canvasRef} className="hidden" />
                </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl shadow-sm lg:col-span-2">
            <CardHeader>
              <CardTitle>Map Placement</CardTitle>
            </CardHeader>
            <CardContent>
              <div
                ref={mapRef}
                onClick={onMapClick}
                className="relative h-[420px] overflow-hidden rounded-[28px] border-2 border-dashed border-slate-300 bg-slate-100"
                style={{ backgroundImage: heroImage ? `url(${heroImage})` : "none", backgroundSize: "cover", backgroundPosition: "center" }}
              >
                {!heroImage && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-slate-500">
                    <Compass className="mb-3 h-10 w-10" />
                    <p className="font-medium">Start your camera and capture the 2nd floor indoor space</p>
                    <p className="text-sm">Then click anywhere to place the selected point on your captured map</p>
                  </div>
                )}
                {locations.map((loc) => (
                  <button
                    key={loc.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(loc.id);
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-4 bg-white p-2 shadow ${selectedId === loc.id ? "scale-110" : ""}`}
                    style={{ left: `${loc.x}%`, top: `${loc.y}%` }}
                    title={loc.name}
                  >
                    <MapPin className="h-5 w-5 text-slate-800" />
                  </button>
                ))}
              </div>
              <p className="mt-3 text-sm text-slate-500">Tip: capture the indoor space first, then select a point and click the map to reposition it.</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="points" className="w-full">
          <TabsList className="grid w-full grid-cols-2 rounded-2xl">
            <TabsTrigger value="points">Location Points</TabsTrigger>
            <TabsTrigger value="editor">Selected Point Editor</TabsTrigger>
          </TabsList>

          <TabsContent value="points" className="mt-4">
            <Card className="rounded-3xl shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Campus Locations</span>
                  <Button onClick={addLocation} className="rounded-2xl">Add Location</Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {locations.map((loc) => (
                  <button
                    key={loc.id}
                    onClick={() => setSelectedId(loc.id)}
                    className={`rounded-3xl border bg-white p-4 text-left shadow-sm transition hover:shadow ${selectedId === loc.id ? "ring-2 ring-slate-800" : ""}`}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-lg font-semibold">{loc.name}</h3>
                      <Badge variant="secondary">{loc.category}</Badge>
                    </div>
                    <p className="text-sm text-slate-600">{loc.description}</p>
                    <div className="mt-3 text-xs text-slate-500">X: {loc.x}% | Y: {loc.y}%</div>
                  </button>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="editor" className="mt-4">
            <Card className="rounded-3xl shadow-sm">
              <CardHeader>
                <CardTitle>Selected Point Editor</CardTitle>
              </CardHeader>
              <CardContent>
                {selected ? (
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-4">
                      <div>
                        <Label>Name</Label>
                        <Input className="mt-2 rounded-2xl" value={selected.name} onChange={(e) => updateSelected("name", e.target.value)} />
                      </div>
                      <div>
                        <Label>Category</Label>
                        <Input className="mt-2 rounded-2xl" value={selected.category} onChange={(e) => updateSelected("category", e.target.value)} />
                      </div>
                      <div>
                        <Label>Description</Label>
                        <Textarea className="mt-2 rounded-2xl" value={selected.description} onChange={(e) => updateSelected("description", e.target.value)} />
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Map X (%)</Label>
                          <Input className="mt-2 rounded-2xl" type="number" value={selected.x} onChange={(e) => updateSelected("x", Number(e.target.value))} />
                        </div>
                        <div>
                          <Label>Map Y (%)</Label>
                          <Input className="mt-2 rounded-2xl" type="number" value={selected.y} onChange={(e) => updateSelected("y", Number(e.target.value))} />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Latitude</Label>
                          <Input className="mt-2 rounded-2xl" value={selected.lat} onChange={(e) => updateSelected("lat", e.target.value)} />
                        </div>
                        <div>
                          <Label>Longitude</Label>
                          <Input className="mt-2 rounded-2xl" value={selected.lng} onChange={(e) => updateSelected("lng", e.target.value)} />
                        </div>
                      </div>
                      <div className="flex gap-3 pt-2">
                        <Button variant="destructive" onClick={removeSelected} className="rounded-2xl"><Trash2 className="mr-2 h-4 w-4" />Delete Point</Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500">No location selected.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
