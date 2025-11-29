import { ADSBDecoder, Simulator } from './adsb_decoder.js';

console.log("App.js loaded");

// Initialize Cesium Viewer
// Initialize Cesium Viewer with OpenStreetMap and NO terrain (to avoid token issues)
let viewer;
try {
    viewer = new Cesium.Viewer('cesiumContainer', {
        imageryProvider: new Cesium.OpenStreetMapImageryProvider({
            url: 'https://a.tile.openstreetmap.org/'
        }),
        terrainProvider: undefined, // Use default ellipsoid (smooth sphere)
        baseLayerPicker: false, // Disable picker to prevent errors
        geocoder: false,
        homeButton: true,
        sceneModePicker: true,
        navigationHelpButton: true,
        animation: false,
        timeline: false,
        fullscreenButton: true,
        skyAtmosphere: new Cesium.SkyAtmosphere() // Ensure atmosphere is visible
    });

    // FIX: Force daytime so user can see the terrain
    viewer.clock.currentTime = Cesium.JulianDate.fromIso8601("2023-06-01T12:00:00Z");
    viewer.clock.shouldAnimate = false;

    // Enable lighting but set it to day
    viewer.scene.globe.enableLighting = true;
    viewer.scene.globe.show = true;

    console.log("Cesium initialized successfully");
} catch (e) {
    console.error("Cesium initialization failed:", e);
    alert("Cesium failed to load: " + e.message);
}

// Set initial view to Piraeus - VERY HIGH for Google Earth style
if (viewer) {
    viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(23.64619, 37.94203, 200000), // 200km altitude for wide view!
        orientation: {
            heading: Cesium.Math.toRadians(0),
            pitch: Cesium.Math.toRadians(-45), // Look down at 45 degrees (better than straight down)
            roll: 0.0
        }
    });

    // Make sure terrain is visible
    viewer.scene.globe.enableLighting = false; // Disable lighting for better visibility
    viewer.scene.globe.show = true;
}

// WASD Camera Controls for "flying"
document.addEventListener('keydown', (e) => {
    if (!viewer) return;
    const camera = viewer.camera;
    const moveRate = 100.0;

    switch (e.key.toLowerCase()) {
        case 'w': camera.moveForward(moveRate); break;
        case 's': camera.moveBackward(moveRate); break;
        case 'a': camera.moveLeft(moveRate); break;
        case 'd': camera.moveRight(moveRate); break;
        case 'q': camera.moveUp(moveRate); break;
        case 'e': camera.moveDown(moveRate); break;
    }
});

// Aircraft Management
const aircraftEntities = {};
let decoder = new ADSBDecoder();

function updateAircraft(data) {
    if (!viewer) return;

    const id = data.icao;
    let entity = aircraftEntities[id];

    if (!entity) {
        try {
            entity = viewer.entities.add({
                id: id,
                position: Cesium.Cartesian3.fromDegrees(data.lon, data.lat, data.alt * 0.3048),
                point: {
                    pixelSize: 15,
                    color: Cesium.Color.RED,
                    outlineColor: Cesium.Color.WHITE,
                    outlineWidth: 2
                },
                label: {
                    text: `${data.callsign || id}\n${data.alt}ft`,
                    font: '14px monospace',
                    style: Cesium.LabelStyle.FILL_AND_OUTLINE,
                    outlineWidth: 2,
                    verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
                    pixelOffset: new Cesium.Cartesian2(0, -15)
                },
                path: {
                    resolution: 1,
                    material: new Cesium.PolylineGlowMaterialProperty({
                        glowPower: 0.1,
                        color: Cesium.Color.YELLOW
                    }),
                    width: 3,
                    leadTime: 0,
                    trailTime: 60
                }
            });
            aircraftEntities[id] = entity;

            const countEl = document.getElementById('aircraft-count');
            if (countEl) countEl.innerText = `Aircraft: ${Object.keys(aircraftEntities).length}`;
        } catch (err) {
            console.error("Error adding aircraft entity:", err);
        }
    } else {
        entity.position = Cesium.Cartesian3.fromDegrees(data.lon, data.lat, data.alt * 0.3048);
        entity.label.text = `${data.callsign || id}\n${data.alt}ft`;
    }
}

const simulator = new Simulator(updateAircraft);

// UI Controls
const connectBtn = document.getElementById('connectBtn');
const simBtn = document.getElementById('simBtn');
const statusDiv = document.getElementById('status');

if (simBtn) {
    simBtn.addEventListener('click', () => {
        console.log("Simulation button clicked");
        if (simulator.running) {
            simulator.stop();
            simBtn.innerText = '✈️ Simulation Mode';
            statusDiv.innerText = 'Status: Stopped';
        } else {
            simulator.start();
            simBtn.innerText = '⏹ Stop Simulation';
            statusDiv.innerText = 'Status: Simulating Traffic over Piraeus';
        }
    });
}

if (connectBtn) {
    let dataInterval = null;

    connectBtn.addEventListener('click', async () => {
        console.log("Connect button clicked");

        // If already connected, disconnect
        if (dataInterval) {
            clearInterval(dataInterval);
            dataInterval = null;
            connectBtn.innerText = '📡 Connect to dump1090';
            statusDiv.innerText = 'Status: Disconnected';
            return;
        }

        // STOP SIMULATOR FIRST
        if (simulator.running) {
            simulator.stop();
            simBtn.innerText = '✈️ Simulation Mode';
        }

        // CLEAR ALL SIMULATED AIRCRAFT
        Object.keys(aircraftEntities).forEach(id => {
            viewer.entities.remove(aircraftEntities[id]);
            delete aircraftEntities[id];
        });
        const countEl = document.getElementById('aircraft-count');
        if (countEl) countEl.innerText = 'Aircraft: 0';

        statusDiv.innerText = 'Status: Connecting to dump1090...';

        try {
            // dump1090 endpoint
            const dataUrl = 'http://localhost:8080';

            // Test connection
            const testResponse = await fetch(`${dataUrl}/data/aircraft.json`);
            if (!testResponse.ok) {
                throw new Error('dump1090 not responding. Run: dump1090.exe --net --interactive');
            }

            statusDiv.innerText = 'Status: Connected to dump1090 - Receiving ADS-B';
            connectBtn.innerText = '⏹ Disconnect';
            console.log("Connected to dump1090 successfully");

            // Poll for aircraft data every 1 second
            dataInterval = setInterval(async () => {
                try {
                    const response = await fetch(`${dataUrl}/data/aircraft.json`);

                    if (response.ok) {
                        const data = await response.json();

                        if (data.aircraft && data.aircraft.length > 0) {
                            statusDiv.innerText = `Status: Connected to dump1090 - ${data.aircraft.length} aircraft`;

                            // Update each aircraft on the map
                            data.aircraft.forEach(plane => {
                                if (plane.lat && plane.lon && plane.altitude) {
                                    updateAircraft({
                                        icao: plane.hex,
                                        callsign: plane.flight ? plane.flight.trim() : plane.hex,
                                        lat: plane.lat,
                                        lon: plane.lon,
                                        alt: plane.altitude,
                                        heading: plane.track || 0,
                                        speed: plane.speed || 0
                                    });
                                }
                            });

                            console.log(`Updated ${data.aircraft.length} real aircraft from dump1090`);
                        } else {
                            statusDiv.innerText = 'Status: Connected - No aircraft detected';
                        }
                    }
                } catch (err) {
                    console.error("Error fetching data:", err);
                }
            }, 1000);

        } catch (err) {
            console.error("Connection error:", err);
            statusDiv.innerText = 'Error: ' + err.message;
            alert(`Αποτυχία σύνδεσης με dump1090!\n\n${err.message}\n\nΤρέξε:\ndump1090.exe --net --interactive --lat 37.94203 --lon 23.64619`);
        }
    });
}
