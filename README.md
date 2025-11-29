# 3D ADS-B Tracker (Piraeus)

A real-time 3D aircraft visualization tool using **CesiumJS** and **RTL-SDR**.

This project visualizes ADS-B data received from a local RTL-SDR dongle on a 3D globe. It uses `dump1090` to decode the radio signals and serves them to a web interface.

## 🚀 Features
- **Real-time 3D Tracking**: View aircraft in 3D space with trails.
- **RTL-SDR Integration**: Connects directly to your USB SDR dongle.
- **CesiumJS**: High-performance 3D globe visualization.
- **OpenStreetMap**: Uses OSM for map imagery (no API key required).

## 🛠️ Credits & Dependencies
This project relies on the excellent Windows port of **dump1090**:
*   **[Dump1090 for Windows](https://github.com/gvanem/Dump1090)** by [Gisle Vanem](https://github.com/gvanem).
    *   *We use this tool to interface with the RTL-SDR hardware and decode 1090MHz ADS-B signals.*

## 📋 Prerequisites
1.  **RTL-SDR Dongle** (e.g., RTL-SDR Blog V3/V4).
2.  **Drivers**: Ensure you have installed the WinUSB drivers for your dongle using Zadig.
3.  **Python 3**: To serve the web application.

## 🏃‍♂️ How to Run

1.  **Start the Decoder**:
    Open a terminal in the `Dump1090-main` folder and run:
    ```powershell
    .\dump1090.exe --net --interactive
    ```
    *This starts the decoding process and serves JSON data at `http://localhost:8080`.*

2.  **Start the Web App**:
    Open a new terminal in the main project folder and run:
    ```powershell
    python -m http.server 8000
    ```

3.  **View**:
    Open your browser at `http://localhost:8000` and click **"Connect to dump1090"**.

---

# 🇬🇷 3D ADS-B Tracker (Πειραιάς)

Εργαλείο τρισδιάστατης απεικόνισης αεροσκαφών σε πραγματικό χρόνο χρησιμοποιώντας **CesiumJS** και **RTL-SDR**.

Αυτό το έργο απεικονίζει δεδομένα ADS-B που λαμβάνονται από ένα τοπικό RTL-SDR dongle σε μια 3D υδρόγειο. Χρησιμοποιεί το `dump1090` για την αποκωδικοποίηση των ραδιοσημάτων.

## 🚀 Δυνατότητες
- **3D Παρακολούθηση**: Προβολή αεροσκαφών σε 3D χώρο με ίχνη πτήσης.
- **Σύνδεση RTL-SDR**: Συνδέεται απευθείας στο USB SDR dongle σας.
- **CesiumJS**: Υψηλής απόδοσης 3D απεικόνιση.
- **OpenStreetMap**: Χρήση χαρτών OSM (χωρίς ανάγκη για API key).

## 🛠️ Αναφορές & Εξαρτήσεις
Αυτό το έργο βασίζεται στο εξαιρετικό port του **dump1090** για Windows:
*   **[Dump1090 for Windows](https://github.com/gvanem/Dump1090)** από τον [Gisle Vanem](https://github.com/gvanem).
    *   *Χρησιμοποιούμε αυτό το εργαλείο για την επικοινωνία με το RTL-SDR και την αποκωδικοποίηση των σημάτων στα 1090MHz.*

## 📋 Απαιτήσεις
1.  **RTL-SDR Dongle** (π.χ. RTL-SDR Blog V3/V4).
2.  **Drivers**: Βεβαιωθείτε ότι έχετε εγκαταστήσει τους drivers WinUSB με το Zadig.
3.  **Python 3**: Για την εκτέλεση της web εφαρμογής.

## 🏃‍♂️ Οδηγίες Εκτέλεσης

1.  **Εκκίνηση Αποκωδικοποιητή**:
    Ανοίξτε τερματικό στον φάκελο `Dump1090-main` και τρέξτε:
    ```powershell
    .\dump1090.exe --net --interactive
    ```
    *Αυτό ξεκινά τη λήψη και σερβίρει τα δεδομένα στο `http://localhost:8080`.*

2.  **Εκκίνηση Εφαρμογής**:
    Ανοίξτε νέο τερματικό στον κεντρικό φάκελο και τρέξτε:
    ```powershell
    python -m http.server 8000
    ```

3.  **Προβολή**:
    Ανοίξτε τον browser στο `http://localhost:8000` και πατήστε **"Connect to dump1090"**.
