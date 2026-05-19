# Power Meter Auto-Calibrator (GPX/FIT Compare)

A modern, fast, and interactive web application built with **React**, **TypeScript**, and **Vite** designed to analyze, compare, and calibrate power meter data from your `.gpx` and `.fit` activity files.

## 🚀 Features

- **Multi-Format Support:** Seamlessly upload and parse `.gpx` and `.fit` files.
- **Interactive Data Visualization:** Compare power and cadence metrics side-by-side using responsive charts (powered by Recharts).
- **Time Synchronization:** Automatically align activities by GPS time, with manual offset adjustment for perfect calibration.
- **Detailed Statistics:** View comprehensive activity stats including min, max, and average power/cadence.
- **Activity History:** Locally saves your uploaded files and parsing history for quick access (using LocalForage).
- **Export Capabilities:** Capture and download high-resolution PNG snapshots of your data dashboards.

## 🛠 Tech Stack

- **Framework:** React 19 + TypeScript
- **Bundler:** Vite
- **Styling:** CSS Modules + Tailwind Merge
- **Charting:** Recharts
- **Parsing:** `@garmin/fitsdk` & Custom GPX parsing logic
- **Icons:** Lucide React

## 🏃‍♂️ Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed on your machine.

### Installation

1. Clone the repository:
   ```bash
   git clone git@github.com:kubakunc/gpx-compare.git
   ```
2. Navigate into the project directory:
   ```bash
   cd gpx-compare
   ```
3. Install dependencies:
   ```bash
   npm install
   ```

### Development Server
Run the local development server:
```bash
npm run dev
```
Open your browser and visit `http://localhost:5173/` to see the app in action.

## 📦 Build for Production

To build the application for production, run:
```bash
npm run build
```
This command compiles the TypeScript files and bundles the React application using Vite.

## 📜 License
This project is open-source and available for personal or educational use.
