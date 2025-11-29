// Real WebUSB RTL-SDR Driver
// Based on RTL2832U USB protocol

console.log("WebUSB RTL-SDR Driver Loading...");

const RTL2832U_VENDOR_ID = 0x0bda;
const RTL2832U_PRODUCT_IDS = [0x2832, 0x2838];

class RTLSDRDevice {
    constructor(usbDevice) {
        this.device = usbDevice;
        this.opened = false;
        this.frequency = 0;
        this.sampleRate = 0;
    }

    async open() {
        if (this.opened) return;

        console.log("[RTL-SDR] Opening device...");
        await this.device.open();

        // Select configuration 1
        if (this.device.configuration === null) {
            await this.device.selectConfiguration(1);
        }

        // Claim interface 0
        await this.device.claimInterface(0);

        console.log("[RTL-SDR] Device opened successfully");
        this.opened = true;

        // Initialize the RTL2832U chip
        await this.initializeChip();
    }

    async initializeChip() {
        console.log("[RTL-SDR] Initializing RTL2832U chip...");

        // Reset demod
        await this.writeDemodReg(1, 0x01, 0x14, 1);
        await this.writeDemodReg(1, 0x01, 0x10, 1);

        // Disable spectrum inversion and adjacent channel rejection
        await this.writeDemodReg(1, 0x15, 0x00, 1);
        await this.writeDemodReg(1, 0x16, 0x0000, 2);

        // Set FIR coefficients
        const fir = [
            0xca, 0xdc, 0xd7, 0xd8, 0xe0, 0xf2, 0x0e, 0x35,
            0x06, 0x50, 0x9c, 0x0d, 0x71, 0x11, 0x14, 0x71,
            0x74, 0x19, 0x41, 0xa5
        ];

        for (let i = 0; i < fir.length; i++) {
            await this.writeDemodReg(1, 0x1c + i, fir[i], 1);
        }

        console.log("[RTL-SDR] Chip initialized");
    }

    async setCenterFrequency(freq) {
        console.log(`[RTL-SDR] Setting frequency to ${freq} Hz`);
        this.frequency = freq;

        // R820T tuner frequency setting
        // This is simplified - real implementation needs full R820T driver
        const pll = Math.floor((freq * 4) / 1000000);

        // Write to tuner via I2C
        await this.writeI2C(0x34, 0x10, pll & 0xFF);
        await this.writeI2C(0x34, 0x11, (pll >> 8) & 0xFF);

        console.log("[RTL-SDR] Frequency set");
    }

    async setSampleRate(rate) {
        console.log(`[RTL-SDR] Setting sample rate to ${rate} Hz`);
        this.sampleRate = rate;

        const ratio = Math.floor(28800000 / rate);

        await this.writeDemodReg(1, 0x9f, (ratio >> 16) & 0x3f, 1);
        await this.writeDemodReg(1, 0xa1, (ratio >> 8) & 0xff, 1);
        await this.writeDemodReg(1, 0xa2, ratio & 0xff, 1);

        console.log("[RTL-SDR] Sample rate set");
    }

    async resetBuffer() {
        console.log("[RTL-SDR] Resetting buffer...");
        await this.writeReg(0x10, 0x01, 0x0a, 1);
        await this.writeReg(0x10, 0x01, 0x00, 1);
        console.log("[RTL-SDR] Buffer reset");
    }

    async readSamples(length) {
        if (!this.opened) {
            throw new Error("Device not opened");
        }

        // Read from bulk endpoint
        try {
            const result = await this.device.transferIn(1, length);
            return new Uint8Array(result.data.buffer);
        } catch (err) {
            console.error("[RTL-SDR] Read error:", err);
            throw err;
        }
    }

    async writeReg(block, reg, val, len) {
        const data = new Uint8Array(len);
        if (len === 1) data[0] = val;
        else if (len === 2) {
            data[0] = val & 0xFF;
            data[1] = (val >> 8) & 0xFF;
        }

        await this.device.controlTransferOut({
            requestType: 'vendor',
            recipient: 'device',
            request: 0,
            value: (block << 8) | 0x10,
            index: reg
        }, data);
    }

    async writeDemodReg(page, addr, val, len) {
        await this.writeReg(page, addr, val, len);
    }

    async writeI2C(addr, reg, val) {
        const data = new Uint8Array([val]);
        await this.device.controlTransferOut({
            requestType: 'vendor',
            recipient: 'device',
            request: 0,
            value: addr,
            index: reg
        }, data);
    }

    async close() {
        if (!this.opened) return;

        console.log("[RTL-SDR] Closing device...");
        await this.device.releaseInterface(0);
        await this.device.close();
        this.opened = false;
        console.log("[RTL-SDR] Device closed");
    }
}

// Expose API
window.rtljs = {
    requestDevice: async () => {
        console.log("[RTL-SDR] Requesting USB device...");

        const filters = RTL2832U_PRODUCT_IDS.map(productId => ({
            vendorId: RTL2832U_VENDOR_ID,
            productId: productId
        }));

        try {
            const device = await navigator.usb.requestDevice({ filters });
            console.log("[RTL-SDR] Device selected:", device.productName);
            return new RTLSDRDevice(device);
        } catch (err) {
            console.error("[RTL-SDR] Failed to request device:", err);
            throw err;
        }
    }
};

console.log("WebUSB RTL-SDR Driver Loaded");
