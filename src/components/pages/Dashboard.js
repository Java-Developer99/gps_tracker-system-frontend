import {
  FiActivity,
  FiAlertTriangle,
  FiClock,
  FiMap,
  FiPlay,
  FiFileText,
  FiTruck,
} from "react-icons/fi";

import "leaflet/dist/leaflet.css";

import L from "leaflet";
import ReactDOMServer from "react-dom/server";
import { FaBus } from "react-icons/fa";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";

import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../../api/axios";
import "../../css/Dashboard.css";
import { usePermission } from "../../context/PermissionContext";
import DashboardOrganizationFilter from "../common/DashboardOrganizationFilter";

function StatCard({ title, value, icon: Icon, type }) {
  return (
    <div className="sf-stat-card">
      <div className={`sf-stat-icon ${type}`}>
        <Icon />
      </div>

      <div className="sf-stat-content">
        <span>{title}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}


// Create a stationary vehicle marker.
function createDashboardBusIcon(status) {
  const colors = {
    Active: "#059669",
    Idle: "#d97706",
    Offline: "#dc2626",
  };

  const color = colors[status] || "#64748b";

  return L.divIcon({
    html: ReactDOMServer.renderToString(
      <FaBus
        style={{
          color,
          fontSize: "25px",
        }}
      />
    ),
    className: "",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

// Automatically zoom to the available vehicle coordinates.
function DashboardMapController({ locations }) {
  const map = useMap();

  useEffect(() => {
    if (!locations.length) return;

    const coordinates = locations.map((vehicle) => [
      vehicle.lat,
      vehicle.lng,
    ]);

    if (coordinates.length === 1) {
      map.setView(coordinates[0], 15, {
        animate: false,
      });
    } else {
      const bounds = L.latLngBounds(coordinates);

      map.fitBounds(bounds, {
        padding: [35, 35],
        maxZoom: 15,
        animate: false,
      });
    }
  }, [locations, map]);

  return null;
}

// Dashboard's stationary fleet map.
function DashboardFleetMap({ locations = [] }) {
  const validLocations = locations.filter(
    (vehicle) =>
      Number.isFinite(Number(vehicle.lat)) &&
      Number.isFinite(Number(vehicle.lng)) &&
      vehicle.lat !== null &&
      vehicle.lng !== null &&
      Number(vehicle.lat) >= -90 &&
      Number(vehicle.lat) <= 90 &&
      Number(vehicle.lng) >= -180 &&
      Number(vehicle.lng) <= 180
  );

  const initialCenter =
    validLocations.length > 0
      ? [
        Number(validLocations[0].lat),
        Number(validLocations[0].lng),
      ]
      : [19.076, 72.8777];

  return (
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

      <DashboardMapController
        locations={validLocations}
      />

      {validLocations.map((vehicle) => (
        <Marker
          key={vehicle.vehicleId}
          position={[
            Number(vehicle.lat),
            Number(vehicle.lng),
          ]}
          icon={createDashboardBusIcon(vehicle.status)}
        >
          <Popup>
            <strong>{vehicle.regNo}</strong>

            <br />

            <span>
              Status: {vehicle.status}
            </span>

            <br />

            Speed: {vehicle.speed ?? 0} km/h

            <br />

            Coordinates:

            <br />

            {Number(vehicle.lat).toFixed(6)},{" "}
            {Number(vehicle.lng).toFixed(6)}

            <br />

            Last GPS update:

            <br />

            {vehicle.gpsTimestamp
              ? new Date(vehicle.gpsTimestamp).toLocaleString(
                "en-IN",
                { timeZone: "Asia/Kolkata" }
              )
              : "Unavailable"}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}


function Dashboard() {
  const navigate = useNavigate();

  const {
    hasPermission,
    loading: permissionsLoading,
  } = usePermission();

  const canViewLive =
    !permissionsLoading && hasPermission("Live", "canView");

  const canViewPlayback =
    !permissionsLoading && hasPermission("Playback", "canView");

  const canViewReport =
    !permissionsLoading && hasPermission("Report", "canView");

  const [dashboardData, setDashboardData] = useState({
    stats: {
      total: 0,
      active: 0,
      idle: 0,
      offline: 0,
    },
    vehicles: [],
    locations: [],
    alerts: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [appliedFilters, setAppliedFilters] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/api/dashboard/summary", {
          params: appliedFilters || {},
        });

        if (isMounted && response.data.success) {
          setDashboardData(response.data.data);
        }
      } catch (err) {
        console.error("Dashboard fetch error:", err);

        if (isMounted) {
          setError(
            err.response?.data?.message ||
            "Unable to load dashboard data."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      isMounted = false;
    };
  }, [appliedFilters]);

  const stats = {
    vehicles: dashboardData.stats.total,
    active: dashboardData.stats.active,
    idle: dashboardData.stats.idle,
    offline: dashboardData.stats.offline,
  };

  const vehicles = dashboardData.vehicles;
  const locations = dashboardData.locations;
  const alerts = dashboardData.alerts;

  return (
    <div className="sf-dashboard">

      {/* PAGE HEADER */}

      <div className="sf-dashboard-header">
        <div>
          <h1>Dashboard</h1>

          <p>
            Monitor your fleet activity and vehicle
            status from one place.
          </p>
        </div>

        <div className="sf-dashboard-actions">
          <button
            className="sf-outline-button"
            disabled={!canViewLive}
            onClick={() => {
              if (canViewLive) navigate("/live");
            }}
            title={!canViewLive ? "You don't have permission to view Live Tracking" : ""}
          >
            <FiActivity />
            Live
          </button>

          <button
            className="sf-primary-button"
            disabled={!canViewPlayback}
            onClick={() => {
              if (canViewPlayback) navigate("/playback");
            }}
            title={!canViewPlayback ? "You don't have permission to view Playback" : ""}
          >
            <FiPlay />
            Playback
          </button>
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="sf-dashboard-error">
          {error}
        </div>
      )}

      <section>
        <DashboardOrganizationFilter
          onApply={setAppliedFilters}
        />
      </section>

      {/* STAT CARDS */}

      <section className="sf-stats-grid">
        <StatCard
          title="Vehicles"
          value={loading ? "..." : stats.vehicles}
          icon={FiTruck}
          type="blue"
        />

        <StatCard
          title="Active"
          value={loading ? "..." : stats.active}
          icon={FiActivity}
          type="green"
        />

        <StatCard
          title="Idle"
          value={loading ? "..." : stats.idle}
          icon={FiClock}
          type="orange"
        />

        <StatCard
          title="Offline"
          value={loading ? "..." : stats.offline}
          icon={FiAlertTriangle}
          type="red"
        />
      </section>

      {/* MAP + VEHICLES */}

      <section className="sf-dashboard-grid">

        <div className="sf-dashboard-card sf-map-card">
          <div className="sf-card-header">
            <div>
              <h2>Fleet Map</h2>
              <span>
                Current vehicle overview
              </span>
            </div>

            <button
              className="sf-card-action"
              onClick={() => navigate("/live")}
            >
              View Live Map
            </button>
          </div>

          <div
            className="sf-dashboard-map"
            style={{
              height: "380px",
              width: "100%",
              borderRadius: "10px",
              overflow: "hidden",
            }}
          >
            {loading ? (
              <p style={{ padding: "20px" }}>
                Loading vehicle locations...
              </p>
            ) : (
              <DashboardFleetMap locations={locations} />
            )}
          </div>
        </div>

        <div className="sf-dashboard-card">
          <div className="sf-card-header">
            <div>
              <h2>Vehicle Status</h2>
              <span>Latest fleet activity</span>
            </div>

            <button
              className="sf-card-action"
              onClick={() => navigate("/vehicles")}
            >
              View All
            </button>
          </div>

          <div className="sf-vehicle-list">
            {loading ? (
              <p>Loading vehicles...</p>
            ) : vehicles.length === 0 ? (
              <p>No vehicles available.</p>
            ) : (
              vehicles.map((vehicle) => (
                <div
                  className="sf-vehicle-row"
                  key={vehicle.vehicleId}
                >
                  <div className="sf-vehicle-icon">
                    <FiTruck />
                  </div>

                  <div className="sf-vehicle-info">
                    <strong>{vehicle.regNo}</strong>

                    <span>
                      {[vehicle.make, vehicle.model]
                        .filter(Boolean)
                        .join(" ") || "Vehicle"}
                    </span>
                  </div>

                  <span
                    className={`sf-status sf-status-${vehicle.status.toLowerCase()}`}
                  >
                    <i />
                    {vehicle.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* BOTTOM */}

      <section className="sf-dashboard-grid">

        <div className="sf-dashboard-card">
          <div className="sf-card-header">
            <div>
              <h2>Recent Alerts</h2>
              <span>Latest fleet notifications</span>
            </div>

            <button
              className="sf-card-action"
              onClick={() => navigate("/alerts")}
            >
              View All
            </button>
          </div>

          <div className="sf-alert-list">
            {alerts.length === 0 ? (
              <p>
                No recent alerts available.
              </p>
            ) : (
              alerts.map((alert, index) => (
                <div
                  className="sf-alert-row"
                  key={alert._id || index}
                >
                  <div
                    className={`sf-alert-icon ${alert.type}`}
                  >
                    {alert.type === "danger" && (
                      <FiAlertTriangle />
                    )}

                    {alert.type === "warning" && (
                      <FiClock />
                    )}

                    {alert.type === "success" && (
                      <FiActivity />
                    )}
                  </div>

                  <div className="sf-alert-info">
                    <strong>{alert.title}</strong>
                    <span>{alert.vehicle}</span>
                  </div>

                  <time>{alert.time}</time>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="sf-dashboard-card">
          <div className="sf-card-header">
            <div>
              <h2>Quick Actions</h2>
              <span>Frequently used tools</span>
            </div>
          </div>

          <div className="sf-quick-actions">
            <button
              disabled={!canViewLive}
              onClick={() => {
                if (canViewLive) navigate("/live");
              }}
              title={!canViewLive ? "You don't have permission to view Live Tracking" : ""}
            >
              <FiMap />

              <span>
                <strong>Live Tracking</strong>
                <small>Monitor vehicles in real time</small>
              </span>
            </button>

            <button
              disabled={!canViewPlayback}
              onClick={() => {
                if (canViewPlayback) navigate("/playback");
              }}
              title={!canViewPlayback ? "You don't have permission to view Playback" : ""}
            >
              <FiPlay />

              <span>
                <strong>Playback</strong>
                <small>Review historical journeys</small>
              </span>
            </button>

            <button
              disabled={!canViewReport}
              onClick={() => {
                if (canViewReport) navigate("/report");
              }}
              title={!canViewReport ? "You don't have permission to view Reports" : ""}
            >
              <FiFileText />

              <span>
                <strong>Reports</strong>
                <small>Generate fleet reports</small>
              </span>
            </button>
          </div>
        </div>

      </section>
    </div>
  );
}

export default Dashboard;
