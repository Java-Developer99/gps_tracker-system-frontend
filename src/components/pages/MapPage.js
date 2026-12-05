
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import api from "../../api/axios";

import socket, {
  connectSocket,
  disconnectSocket,
} from "../../services/socket";

import LiveMap from "../map/LiveMap";

function MapPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const selectedVehicleIds = useMemo(() => {
    const ids = location.state?.filters?.vehicleIds || [];
    return [...new Set(ids.map(String))];
  }, [location.state]);

  const [gpsVehicles, setGpsVehicles] = useState({});

  const authorizedVehicleIdsRef = useRef(new Set());
  const positionsRef = useRef(new Map());
  const animationTimersRef = useRef(new Map());

  // Tracks vehicles that have received a live socket update.
  // Prevents an older API response from replacing live coordinates.
  const liveVehicleIdsRef = useRef(new Set());

  useEffect(() => {
    if (selectedVehicleIds.length === 0) {
      navigate("/live", { replace: true });
    }
  }, [selectedVehicleIds, navigate]);

  useEffect(() => {
    if (selectedVehicleIds.length === 0) return;

    const selectedIds = new Set(selectedVehicleIds);

    const handleSocketConnect = () => {
      console.log("Live Tracking socket connected:", socket.id);
    };

    const handleConnectError = (error) => {
      console.error("Live Tracking connection failed:", error.message);
    };

    // Fetch last-known locations from the backend.
    const fetchLastKnownLocations = async (vehicleIds) => {
      try {
        const response = await api.post(
          "/api/organization-filters/last-known-locations",
          {
            vehicleIds,
          }
        );

        const locations = response.data.data || {};
        const updates = {};

        locations.forEach((item) => {
          const vehicleId = String(item.vehicleId);

          // Ignore vehicles that are no longer authorized or selected.
          if (!selectedIds.has(vehicleId)) return;

          if (!authorizedVehicleIdsRef.current.has(vehicleId)) return;

          // A live socket update is more recent than this API response.
          if (liveVehicleIdsRef.current.has(vehicleId)) return;

          const lat = Number(item.lat);
          const lng = Number(item.lng);

          const hasValidCoordinates =
            item.lat !== null &&
            item.lng !== null &&
            Number.isFinite(lat) &&
            Number.isFinite(lng);

          updates[vehicleId] = {
            vehicleId,
            regNo: item.regNo || "",
            imei: item.imei,
            lat: hasValidCoordinates ? lat : null,
            lng: hasValidCoordinates ? lng : null,
            speed: item.speed ?? 0,
            mileage: item.mileage ?? 0,
            timestamp: item.timestamp,
            locationType: item.locationType,
          };

          if (hasValidCoordinates) {
            positionsRef.current.set(vehicleId, { lat, lng });
          }
        });

        setGpsVehicles((previous) => {
          const updated = { ...previous };

          Object.entries(updates).forEach(([vehicleId, item]) => {
            // Check again because a live update may have arrived
            // between the API response and this state update.
            if (liveVehicleIdsRef.current.has(vehicleId)) return;

            updated[vehicleId] = {
              ...updated[vehicleId],
              ...item,
            };
          });

          return updated;
        });

        console.log("Last-known GPS locations loaded:", locations);
      } catch (error) {
        console.error(
          "Failed to fetch last-known GPS locations:",
          error.response?.data || error.message
        );
      }
    };

    // Receive vehicles authorized by the backend.
    const handleAuthorizedVehicles = (vehicles) => {
      console.log("Authorized vehicles:", vehicles);

      const allowedVehicles = vehicles.filter((vehicle) =>
        selectedIds.has(String(vehicle.vehicleId))
      );

      authorizedVehicleIdsRef.current = new Set(
        allowedVehicles.map((vehicle) => String(vehicle.vehicleId))
      );

      console.log("Selected and authorized vehicles:", allowedVehicles);

      setGpsVehicles((previous) => {
        const updated = {};

        allowedVehicles.forEach((vehicle) => {
          const vehicleId = String(vehicle.vehicleId);

          updated[vehicleId] = previous[vehicleId] || {
            vehicleId,
            imei: vehicle.imei,
            lat: null,
            lng: null,
            speed: 0,
            mileage: 0,
            timestamp: null,
            locationType: "WAITING",
          };
        });

        return updated;
      });

      // Subscribe to authorized selected vehicles.
      allowedVehicles.forEach((vehicle) => {
        socket.emit("subscribe-vehicle", vehicle.vehicleId);
      });

      const unauthorizedIds = selectedVehicleIds.filter(
        (id) => !authorizedVehicleIdsRef.current.has(id)
      );

      if (unauthorizedIds.length > 0) {
        console.warn("Selected vehicles not authorized:", unauthorizedIds);
      }

      // Load each selected vehicle's last-known GPS location.
      const authorizedIds = allowedVehicles.map((vehicle) =>
        String(vehicle.vehicleId)
      );

      if (authorizedIds.length > 0) {
        fetchLastKnownLocations(authorizedIds);
      }
    };

    // Receive real-time GPS updates.
    const handleGpsData = (data) => {
      console.log("GPS DATA RECEIVED:", data);

      const vehicleId = String(data.vehicleId);

      if (!selectedIds.has(vehicleId)) return;
      if (!authorizedVehicleIdsRef.current.has(vehicleId)) return;

      const next = {
        lat: Number(data.lat),
        lng: Number(data.long),
      };

      if (
        !Number.isFinite(next.lat) ||
        !Number.isFinite(next.lng)
      ) {
        console.warn("Invalid GPS coordinates:", data);
        return;
      }

      // Mark this vehicle as live before updating state.
      liveVehicleIdsRef.current.add(vehicleId);

      setGpsVehicles((previous) => ({
        ...previous,
        [vehicleId]: {
          ...previous[vehicleId],
          vehicleId,
          imei: data.imei,
          speed: data.speed ?? 0,
          mileage: data.mileage ?? 0,
          timestamp: data.timestamp,
          locationType: "LIVE",
        },
      }));

      const previousPosition = positionsRef.current.get(vehicleId);

      // First GPS update: place marker immediately.
      if (!previousPosition) {
        positionsRef.current.set(vehicleId, next);

        setGpsVehicles((previous) => ({
          ...previous,
          [vehicleId]: {
            ...previous[vehicleId],
            ...next,
            locationType: "LIVE",
          },
        }));

        return;
      }

      // Stop the previous animation for this vehicle.
      const existingTimer = animationTimersRef.current.get(vehicleId);

      if (existingTimer) {
        clearInterval(existingTimer);
      }

      // Animate independently from the previous position.
      let step = 0;
      const steps = 20;

      const start = { ...previousPosition };

      const interval = setInterval(() => {
        step++;

        const progress = step / steps;

        const current = {
          lat: start.lat + (next.lat - start.lat) * progress,
          lng: start.lng + (next.lng - start.lng) * progress,
        };

        positionsRef.current.set(vehicleId, current);

        setGpsVehicles((previous) => ({
          ...previous,
          [vehicleId]: {
            ...previous[vehicleId],
            ...current,
            locationType: "LIVE",
          },
        }));

        if (step >= steps) {
          clearInterval(interval);
          animationTimersRef.current.delete(vehicleId);
          positionsRef.current.set(vehicleId, next);
        }
      }, 50);

      animationTimersRef.current.set(vehicleId, interval);
    };

    const handleVehicleSubscribed = (data) => {
      console.log("Successfully subscribed to vehicle:", data.vehicleId);
    };

    const handleSubscriptionError = (error) => {
      console.error("Vehicle subscription failed:", error.message);
    };

    // Register listeners before connecting.
    socket.on("connect", handleSocketConnect);
    socket.on("connect_error", handleConnectError);
    socket.on("authorized-vehicles", handleAuthorizedVehicles);
    socket.on("gps-data", handleGpsData);
    socket.on("vehicle-subscribed", handleVehicleSubscribed);
    socket.on("vehicle-subscription-error", handleSubscriptionError);

    connectSocket();

    return () => {
      socket.off("connect", handleSocketConnect);
      socket.off("connect_error", handleConnectError);
      socket.off("authorized-vehicles", handleAuthorizedVehicles);
      socket.off("gps-data", handleGpsData);
      socket.off("vehicle-subscribed", handleVehicleSubscribed);
      socket.off("vehicle-subscription-error", handleSubscriptionError);

      animationTimersRef.current.forEach((timer) => {
        clearInterval(timer);
      });

      animationTimersRef.current.clear();
      positionsRef.current.clear();
      authorizedVehicleIdsRef.current.clear();
      liveVehicleIdsRef.current.clear();

      disconnectSocket();
    };
  }, [selectedVehicleIds]);

  return (
    <div style={{ height: "100vh", width: "100%", position: "relative" }}>
      <div
        style={{
          position: "fixed",
          zIndex: 900,
          top: 85,
          right: 20,
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: 6,
          borderRadius: 10,
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          boxShadow: "0 3px 12px rgba(15,23,42,.12)",
        }}
      >
        <span
          style={{
            padding: "8px 11px",
            color: "#fff",
            borderRadius: 6,
            background: "#39394a",
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          Live
        </span>

        <Link
          to="/playback"
          style={{
            padding: "8px 11px",
            color: "#d8c8ff",
            borderRadius: 6,
            textDecoration: "none",
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          Playback
        </Link>

        <Link
          to="/live"
          style={{
            padding: "8px 11px",
            color: "#d8c8ff",
            borderRadius: 6,
            textDecoration: "none",
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          Change Filters
        </Link>
      </div>

      <LiveMap vehicles={Object.values(gpsVehicles)} />
    </div>
  );
}

export default MapPage;
