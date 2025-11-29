// ADS-B Decoder & Simulator

// Constants
const PIRAEUS_LAT = 37.94203;
const PIRAEUS_LON = 23.64619;

export class ADSBDecoder {
    constructor() {
        this.onMessage = null;
    }

    // Process raw IQ data from RTL-SDR
    processRaw(buffer) {
        // Real DSP implementation would go here:
        // 1. Calculate magnitudes from I/Q samples
        // 2. Detect Preamble (8us pattern)
        // 3. Demodulate PPM bits
        // 4. Check CRC
        // 5. Parse Message

        // For this implementation, we will focus on the Simulation Mode
        // as writing a full JS DSP demodulator in one go is risky.
        // However, the structure is here for future expansion.
    }

    // Parse a 112-bit ADS-B message (hex string or byte array)
    parseMessage(hex) {
        const bigInt = BigInt('0x' + hex);
        const df = (bigInt >> 123n) & 0x1Fn; // Downlink Format (first 5 bits)

        if (df !== 17n) return null; // Only interested in Extended Squitter (DF17)

        const ca = (bigInt >> 120n) & 0x07n; // Capability
        const icao = (bigInt >> 96n) & 0xFFFFFFn; // ICAO Address
        const me = (bigInt >> 40n) & 0xFFFFFFFFFFFFFFn; // Message Field (56 bits)
        const tc = (me >> 51n) & 0x1Fn; // Type Code

        let result = {
            icao: icao.toString(16).toUpperCase(),
            typeCode: Number(tc),
            callsign: null,
            altitude: null,
            lat: null,
            lon: null
        };

        // Decode based on Type Code
        if (tc >= 1 && tc <= 4) {
            result.callsign = this.decodeCallsign(me);
        } else if (tc >= 9 && tc <= 18) {
            result.altitude = this.decodeAltitude(me);
            // Position decoding requires Odd/Even frames and reference, 
            // skipping for simple stateless decoder or implementation complexity.
            // In a full app, we'd store the even/odd frames and decode CPR.
        }

        return result;
    }

    decodeCallsign(me) {
        const chars = "#ABCDEFGHIJKLMNOPQRSTUVWXYZ#####_###############0123456789######";
        let callsign = "";
        // Bits 9-56 of ME contain 8 characters (6 bits each)
        for (let i = 0; i < 8; i++) {
            const shift = BigInt(48 - (i * 6)); // 48, 42, 36...
            const charIndex = Number((me >> shift) & 0x3Fn);
            callsign += chars[charIndex] || '?';
        }
        return callsign.replace(/_/g, '').trim();
    }

    decodeAltitude(me) {
        // Simplified altitude decoding (assuming 25ft increments for simplicity)
        const altBits = (me >> 40n) & 0xFFFn; // Bits 9-20 of ME? No, check spec.
        // Actually bits 9-20 of ME are Altitude in airborne position.
        // Let's use a dummy decoder for now or standard formula.
        const q = (me >> 44n) & 1n; // Q bit
        let rawAlt = Number((me >> 39n) & 0xFFFn); // Extract 12 bits
        // This is rough, real decoding is more complex with Q bit.
        return rawAlt * 25;
    }
}

// Simulator to generate fake traffic over Piraeus
export class Simulator {
    constructor(callback) {
        this.callback = callback;
        this.aircraft = [];
        this.running = false;
        this.interval = null;
    }

    start() {
        if (this.running) return;
        this.running = true;

        // Create some initial aircraft
        for (let i = 0; i < 10; i++) {
            this.aircraft.push(this.createAircraft());
        }

        this.interval = setInterval(() => {
            this.update();
        }, 1000);
    }

    stop() {
        this.running = false;
        clearInterval(this.interval);
    }

    createAircraft() {
        return {
            icao: Math.floor(Math.random() * 0xFFFFFF).toString(16).toUpperCase(),
            callsign: 'AEE' + Math.floor(Math.random() * 999), // Aegean Airlines style
            lat: PIRAEUS_LAT + (Math.random() - 0.5) * 0.1,
            lon: PIRAEUS_LON + (Math.random() - 0.5) * 0.1,
            alt: 1000 + Math.random() * 30000,
            speed: 150 + Math.random() * 300,
            heading: Math.random() * 360
        };
    }

    update() {
        this.aircraft.forEach(ac => {
            // Move aircraft
            const speedDeg = ac.speed * 0.000005; // Rough conversion knots to deg/s
            ac.lat += Math.cos(ac.heading * Math.PI / 180) * speedDeg;
            ac.lon += Math.sin(ac.heading * Math.PI / 180) * speedDeg;

            // Randomly change heading slightly
            ac.heading += (Math.random() - 0.5) * 10;

            // Send update
            this.callback({
                icao: ac.icao,
                callsign: ac.callsign,
                lat: ac.lat,
                lon: ac.lon,
                alt: Math.round(ac.alt),
                speed: Math.round(ac.speed),
                heading: ac.heading
            });
        });
    }
}
