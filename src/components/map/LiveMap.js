
import "leaflet/dist/leaflet.css";

import { useEffect, useMemo, useRef, useState } from "react";
import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    useMap,
} from "react-leaflet";

import L from "leaflet";
import ReactDOMServer from "react-dom/server";
import { FaBus } from "react-icons/fa";

// Create different marker colors for live and last-known vehicles.
const createBusIcon = (color) => {
    return L.divIcon({
        html: ReactDOMServer.renderToString(
            <FaBus
                style={{
                    color,
                    fontSize: "24px",
                }}
            />
        ),
        className: "",
        iconSize: [32, 32],
        iconAnchor: [16, 16],
    });
};

function getVehicleStatus(vehicle) {
    if (
        Number.isFinite(vehicle.lat) &&
        Number.isFinite(vehicle.lng)
    ) {
        if (vehicle.locationType === "LIVE") {
            return {
                label: "Live",
                color: "#059669",
                background: "#ecfdf5",
                markerColor: "#059669",
            };
        }

        if (vehicle.locationType === "LAST_KNOWN") {
            return {
                label: "Last Known",
                color: "#d97706",
                background: "#fffbeb",
                markerColor: "#d97706",
            };
        }
    }

    if (vehicle.locationType === "WAITING") {
        return {
            label: "Loading location",
            color: "#64748b",
            background: "#f1f5f9",
            markerColor: "#64748b",
        };
    }

    return {
        label: "No GPS History",
        color: "#dc2626",
        background: "#fef2f2",
        markerColor: "#dc2626",
    };
}

function formatTimestamp(timestamp) {
    if (!timestamp) return "No GPS update available";

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        return "Invalid timestamp";
    }

    return date.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "medium",
    });
}

function MapController({
    vehicles,
    focusedVehicleId,
    fitRequest,
}) {
    const map = useMap();

    const initialFitDone = useRef(false);
    const lastFitRequest = useRef(0);

    const validVehicles = vehicles.filter(
        (vehicle) =>
            Number.isFinite(vehicle.lat) &&
            Number.isFinite(vehicle.lng)
    );

    const focusedVehicle = vehicles.find(
        (vehicle) =>
            vehicle.vehicleId === focusedVehicleId &&
            Number.isFinite(vehicle.lat) &&
            Number.isFinite(vehicle.lng)
    );

    // Automatically position the map when the first locations arrive.
    useEffect(() => {
        if (validVehicles.length === 0 || initialFitDone.current) {
            return;
        }

        if (validVehicles.length === 1) {
            map.setView(
                [validVehicles[0].lat, validVehicles[0].lng],
                15
            );
        } else {
            const bounds = L.latLngBounds(
                validVehicles.map((vehicle) => [
                    vehicle.lat,
                    vehicle.lng,
                ])
            );

            map.fitBounds(bounds, {
                padding: [50, 50],
                maxZoom: 15,
            });
        }

        initialFitDone.current = true;
    }, [vehicles, map]);

    // Center on a vehicle selected in the sidebar.
    useEffect(() => {
        if (!focusedVehicle) return;

        map.flyTo(
            [focusedVehicle.lat, focusedVehicle.lng],
            15,
            { duration: 1 }
        );
    }, [
        focusedVehicleId,
        focusedVehicle?.lat,
        focusedVehicle?.lng,
        map,
    ]);

    // Manually fit all available vehicles.
    useEffect(() => {
        if (
            fitRequest === 0 ||
            fitRequest === lastFitRequest.current
        ) {
            return;
        }

        if (validVehicles.length === 0) return;

        lastFitRequest.current = fitRequest;

        if (validVehicles.length === 1) {
            map.setView(
                [validVehicles[0].lat, validVehicles[0].lng],
                15
            );
            return;
        }

        const bounds = L.latLngBounds(
            validVehicles.map((vehicle) => [
                vehicle.lat,
                vehicle.lng,
            ])
        );

        map.fitBounds(bounds, {
            padding: [50, 50],
            maxZoom: 15,
        });
    }, [fitRequest, vehicles, map]);

    return null;
}

function LiveMap({ vehicles = [] }) {
    const [focusedVehicleId, setFocusedVehicleId] = useState("");
    const [fitRequest, setFitRequest] = useState(0);

    const liveIcon = useMemo(
        () => createBusIcon("#059669"),
        []
    );

    const lastKnownIcon = useMemo(
        () => createBusIcon("#d97706"),
        []
    );

    const validVehicles = vehicles.filter(
        (vehicle) =>
            Number.isFinite(vehicle.lat) &&
            Number.isFinite(vehicle.lng)
    );

    const liveVehicles = vehicles.filter(
        (vehicle) => vehicle.locationType === "LIVE"
    );

    const lastKnownVehicles = vehicles.filter(
        (vehicle) => vehicle.locationType === "LAST_KNOWN"
    );

    const noHistoryVehicles = vehicles.filter(
        (vehicle) =>
            !Number.isFinite(vehicle.lat) ||
            !Number.isFinite(vehicle.lng)
    );

    const initialCenter =
        validVehicles.length > 0
            ? [validVehicles[0].lat, validVehicles[0].lng]
            : [19.076, 72.8777];

    return (
        <div
            style={{
                height: "100vh",
                width: "100%",
                display: "flex",
                background: "#f8fafc",
            }}
        >
            {/* Vehicle sidebar */}
            <aside
                style={{
                    width: "320px",
                    minWidth: "280px",
                    height: "100%",
                    background: "#fff",
                    borderRight: "1px solid #e2e8f0",
                    display: "flex",
                    flexDirection: "column",
                    zIndex: 500,
                }}
            >
                <div
                    style={{
                        padding: "20px",
                        borderBottom: "1px solid #e2e8f0",
                    }}
                >
                    <h3 style={{ margin: 0, fontSize: 18 }}>
                        Live Tracking
                    </h3>

                    <p
                        style={{
                            margin: "7px 0 14px",
                            color: "#64748b",
                            fontSize: 13,
                        }}
                    >
                        Monitor your selected vehicles
                    </p>

                    {/* Vehicle status summary */}
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: 8,
                        }}
                    >
                        {[
                            {
                                label: "Selected",
                                count: vehicles.length,
                                background: "#eff6ff",
                                color: "#1d4ed8",
                            },
                            {
                                label: "Live",
                                count: liveVehicles.length,
                                background: "#ecfdf5",
                                color: "#059669",
                            },
                            {
                                label: "Last Known",
                                count: lastKnownVehicles.length,
                                background: "#fffbeb",
                                color: "#d97706",
                            },
                            {
                                label: "No GPS History",
                                count: noHistoryVehicles.length,
                                background: "#fef2f2",
                                color: "#dc2626",
                            },
                        ].map((item) => (
                            <div
                                key={item.label}
                                style={{
                                    padding: 10,
                                    background: item.background,
                                    borderRadius: 8,
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: 20,
                                        fontWeight: 700,
                                        color: item.color,
                                    }}
                                >
                                    {item.count}
                                </div>

                                <div
                                    style={{
                                        fontSize: 11,
                                        color: "#64748b",
                                    }}
                                >
                                    {item.label}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div
                    style={{
                        padding: "14px 16px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                    }}
                >
                    <strong style={{ fontSize: 13 }}>
                        Vehicles ({vehicles.length})
                    </strong>

                    <button
                        onClick={() => setFitRequest((prev) => prev + 1)}
                        style={{
                            border: "1px solid #cbd5e1",
                            background: "#fff",
                            borderRadius: 6,
                            padding: "7px 10px",
                            cursor: "pointer",
                            fontSize: 11,
                            fontWeight: 600,
                        }}
                    >
                        Fit all
                    </button>
                </div>

                <div style={{ overflowY: "auto", flex: 1 }}>
                    {vehicles.map((vehicle) => {
                        const hasGps =
                            Number.isFinite(vehicle.lat) &&
                            Number.isFinite(vehicle.lng);

                        const status = getVehicleStatus(vehicle);

                        const selected =
                            focusedVehicleId === vehicle.vehicleId;

                        return (
                            <div
                                key={vehicle.vehicleId}
                                onClick={() =>
                                    setFocusedVehicleId(vehicle.vehicleId)
                                }
                                style={{
                                    padding: "14px 16px",
                                    borderTop: "1px solid #f1f5f9",
                                    borderLeft: selected
                                        ? "3px solid #2563eb"
                                        : "3px solid transparent",
                                    background: selected ? "#eff6ff" : "#fff",
                                    cursor: "pointer",
                                }}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        gap: 8,
                                    }}
                                >
                                    <strong style={{ fontSize: 13 }}>
                                        {vehicle.regNo ||
                                            `Vehicle ${vehicle.vehicleId.slice(-6)}`}
                                    </strong>

                                    <span
                                        style={{
                                            fontSize: 10,
                                            fontWeight: 600,
                                            color: status.color,
                                            background: status.background,
                                            borderRadius: 20,
                                            padding: "4px 7px",
                                            whiteSpace: "nowrap",
                                        }}
                                    >
                                        {status.label}
                                    </span>
                                </div>

                                <div
                                    style={{
                                        marginTop: 8,
                                        fontSize: 12,
                                        color: "#64748b",
                                    }}
                                >
                                    IMEI: {vehicle.imei || "N/A"}
                                </div>

                                {hasGps && (
                                    <>
                                        <div
                                            style={{
                                                display: "flex",
                                                gap: 18,
                                                marginTop: 8,
                                                fontSize: 12,
                                            }}
                                        >
                                            <span>
                                                Speed:{" "}
                                                <strong>
                                                    {vehicle.speed ?? 0} km/h
                                                </strong>
                                            </span>

                                            <span>
                                                Mileage:{" "}
                                                <strong>
                                                    {vehicle.mileage ?? 0} km
                                                </strong>
                                            </span>
                                        </div>

                                        <div
                                            style={{
                                                marginTop: 7,
                                                color: "#94a3b8",
                                                fontSize: 11,
                                            }}
                                        >
                                            Last GPS update:
                                            <br />
                                            {formatTimestamp(vehicle.timestamp)}
                                        </div>

                                        <div
                                            style={{
                                                marginTop: 6,
                                                fontSize: 11,
                                                color: "#64748b",
                                            }}
                                        >
                                            Location:{" "}
                                            {vehicle.lat.toFixed(6)},{" "}
                                            {vehicle.lng.toFixed(6)}
                                        </div>
                                    </>
                                )}

                                {!hasGps && (
                                    <div
                                        style={{
                                            marginTop: 8,
                                            fontSize: 11,
                                            color: "#94a3b8",
                                        }}
                                    >
                                        No saved GPS coordinates available.
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {vehicles.length === 0 && (
                        <p
                            style={{
                                padding: 16,
                                color: "#64748b",
                                fontSize: 13,
                            }}
                        >
                            No selected vehicles.
                        </p>
                    )}
                </div>
            </aside>

            {/* Main map */}
            <main
                style={{
                    flex: 1,
                    height: "100%",
                    minWidth: 0,
                }}
            >
                <MapContainer
                    center={initialCenter}
                    zoom={6}
                    style={{
                        height: "100%",
                        width: "100%",
                    }}
                >
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution="&copy; OpenStreetMap contributors"
                    />

                    <MapController
                        vehicles={vehicles}
                        focusedVehicleId={focusedVehicleId}
                        fitRequest={fitRequest}
                    />

                    {validVehicles.map((vehicle) => {
                        const isLive =
                            vehicle.locationType === "LIVE";

                        const markerIcon = isLive
                            ? liveIcon
                            : lastKnownIcon;

                        const status = getVehicleStatus(vehicle);

                        return (
                            <Marker
                                key={vehicle.vehicleId}
                                position={[vehicle.lat, vehicle.lng]}
                                icon={markerIcon}
                                eventHandlers={{
                                    click: () =>
                                        setFocusedVehicleId(vehicle.vehicleId),
                                }}
                            >
                                <Popup>
                                    <strong>
                                        {vehicle.regNo ||
                                            `Vehicle ${vehicle.vehicleId.slice(-6)}`}
                                    </strong>

                                    <br />

                                    <span
                                        style={{
                                            color: status.color,
                                            fontWeight: 600,
                                        }}
                                    >
                                        {status.label}
                                    </span>

                                    <br />
                                    IMEI: {vehicle.imei || "N/A"}
                                    <br />
                                    Speed: {vehicle.speed ?? 0} km/h
                                    <br />
                                    Mileage: {vehicle.mileage ?? 0} km
                                    <br />
                                    Last GPS update:
                                    <br />
                                    {formatTimestamp(vehicle.timestamp)}
                                    <br />
                                    Coordinates:
                                    <br />
                                    {vehicle.lat.toFixed(6)},{" "}
                                    {vehicle.lng.toFixed(6)}
                                </Popup>
                            </Marker>
                        );
                    })}
                </MapContainer>
            </main>
        </div>
    );
}

export default LiveMap;
