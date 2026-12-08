# Mega City Cab Web

A React and TypeScript frontend for booking a ride, following the assigned driver on a map, and downloading the final invoice. The project retains the original university site's visual theme and adds end-to-end customer, driver, and admin workflows.

[![Frontend CI](https://github.com/dhane1210/cab-service/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/dhane1210/cab-service/actions/workflows/frontend-ci.yml)

[Spring Boot backend and Docker setup](https://github.com/dhane1210/Cab_Service) · [Development checklist](TASKS.md)

![Mega City Cab route preview showing pickup and drop-off pins, driving distance, time, and fare estimate](docs/images/route-preview.png)

## What you can try

| Role | Workflow |
| --- | --- |
| Customer | Register, select a driver and route, review the fare estimate, follow the driver, and download the invoice after finalizing. |
| Admin | Accept pending bookings, register cars and drivers, assign vehicles, and configure pricing. |
| Driver | View the assigned trip, verify the customer, and explicitly start or stop location sharing. |

Pickup and drop-off suggestions come from a bundled Sri Lanka place index. Search by a town, suburb, or landmark, or click the map to set a pin. The route preview shows driving distance, estimated travel time, and a server-calculated fare. **Reset route** clears the selection. Use manual distance entry if routing is unavailable.

## Run locally

Start the [backend Compose stack](https://github.com/dhane1210/Cab_Service#run-locally) first. To use map-based quotes, prepare OSRM data once in the backend checkout and enable its `maps` profile. OpenStreetMap background tiles require internet access.

With Node.js 22, run this from the frontend checkout:

```bash
npm ci
npm run dev
```

Open [localhost:5176](http://localhost:5176). The Vite proxy connects to the backend on port 8080. If the backend uses another port, copy `.env.example` to `.env.local` and set `BACKEND_URL` to the matching address.

### Walk through a ride

1. Register as a customer. Choose a driver and select pickup and drop-off in **Select the Destination**. Try `Colom` or `Bambal` to see partial-name suggestions.
2. In a separate browser profile, sign in as `demo-admin` and accept the request under **Booking Requests**.
3. In another profile, sign in as `demo-driver`. Open **Assigned Trip**, verify the customer, and start sharing location. The browser requests location permission.
4. In the customer profile, open **Check My Rides** and select **Track**. Finalize the verified trip, then download the invoice from the same dialog.

Use the values of `DEMO_ADMIN_PASSWORD` and `DEMO_DRIVER_PASSWORD` in the backend's local `.env` for the two demo logins. Public registration creates a customer account.

## Stack and verification

- **React 18, TypeScript, Vite, and Chakra UI** for the responsive frontend.
- **React Router and Axios** for role-aware navigation and API calls.
- **Leaflet and OpenStreetMap** for pickup, drop-off, and driver maps.
- **jsPDF** for invoice downloads using the finalized bill returned by the API.

GitHub Actions runs `npm ci` and `npm run build`. The local browser walkthrough was checked against the Dockerized backend with real OSRM route data.

## Map data

The [local place index](public/places-lk.json) contains [OpenStreetMap data](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), extracted from [Geofabrik Sri Lanka](https://download.geofabrik.de/asia/sri-lanka.html). To regenerate it:

```bash
uv run --with osmium scripts/build_places.py /path/to/sri-lanka.osm.pbf public/places-lk.json
```
