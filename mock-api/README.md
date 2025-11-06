# Mock API Server

Simple Express server to serve mock data for dashboard development.

## Installation

```bash
npm install
```

## Usage

Start the server:

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

The server will run on `http://localhost:3001`

## Available Endpoints

- `GET /api/runway-usage` - Returns runway usage statistics (time periods and flight counts)
- `GET /api/runway-status` - Returns runway status (online, offline, fault counts)
- `GET /api/maintenance-data` - Returns maintenance data (equipment and days remaining)
- `GET /health` - Health check endpoint

## Data Files

The server serves JSON files from the same directory:
- `runway-usage.json`
- `runway-status.json`
- `maintenance-data.json`

You can edit these JSON files to change the mock data. The server will automatically serve the updated data.

## Features

- CORS enabled for cross-origin requests
- Small random variations added to simulate real-time data updates
- Simple file-based data storage


