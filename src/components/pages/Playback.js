
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link } from "react-router-dom";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import PlaybackMap from "../map/PlaybackMap";
import "../../css/Playback.css";
import api from "../../api/axios";

const MAX_RANGE_MS = 24 * 60 * 60 * 1000;
const SPEEDS = [1, 2, 5, 10, 20, 50];

const getId = (value) => {
  if (!value) return "";
  return String(value._id || value);
};

function formatPlaybackTime(date) {
  if (!date) return "--";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return "0m";

  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours) return `${hours}h ${minutes}m ${seconds}s`;
  if (minutes) return `${minutes}m ${seconds}s`;

  return `${seconds}s`;
}

function Playback() {
  // Organization dropdown data
  const [dealers, setDealers] = useState([]);
  const [subDealers, setSubDealers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [branches, setBranches] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  // Selected organization IDs
  const [dealerId, setDealerId] = useState("");
  const [subDealerId, setSubDealerId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [vehicleId, setVehicleId] = useState("");

  // Loading states
  const [loadingOrganizations, setLoadingOrganizations] = useState(true);
  const [loadingSubDealers, setLoadingSubDealers] = useState(false);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [loadingBranches, setLoadingBranches] = useState(false);
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [loadingPlayback, setLoadingPlayback] = useState(false);

  // Playback states
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [points, setPoints] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(10);

  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  // Resolve selected vehicle and its IMEI automatically.
  const selectedVehicle = useMemo(
    () => vehicles.find((vehicle) => getId(vehicle) === vehicleId),
    [vehicles, vehicleId]
  );

  const imei = selectedVehicle?.imei || "";

  // Load initial organization scope and available dealers.
  useEffect(() => {
    let mounted = true;

    async function loadOrganizations() {
      setLoadingOrganizations(true);

      try {
        const [meResponse, dealerResponse] = await Promise.all([
          api.get("/api/organization-filters/me"),
          api.get("/api/organization-filters/dealers"),
        ]);

        if (!mounted) return;

        const user = meResponse.data?.data?.user || {};
        const availableDealers = dealerResponse.data?.data || [];

        setDealers(availableDealers);

        // Preselect organization IDs for users with an existing scope.
        const organizationType = user.organizationType;
        const organizationId = getId(user.organizationId);

        setDealerId(
          getId(user.dealerId) ||
          (organizationType === "Dealer" ? organizationId : "")
        );

        setSubDealerId(
          getId(user.subDealerId) ||
          (organizationType === "SubDealer" ? organizationId : "")
        );

        setCompanyId(
          getId(user.companyId) ||
          (organizationType === "Company" ? organizationId : "")
        );

        setBranchId(
          getId(user.branchId) ||
          (organizationType === "Branch" ? organizationId : "")
        );
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message ||
            "Could not load organization filters."
          );
        }
      } finally {
        if (mounted) setLoadingOrganizations(false);
      }
    }

    loadOrganizations();

    return () => {
      mounted = false;
    };
  }, []);

  // Load SubDealers when Dealer changes.
  useEffect(() => {
    let mounted = true;

    async function loadSubDealers() {
      if (!dealerId) {
        setSubDealers([]);
        return;
      }

      setLoadingSubDealers(true);

      try {
        const response = await api.get(
          "/api/organization-filters/subdealers",
          { params: { dealerId } }
        );

        if (mounted) {
          setSubDealers(response.data?.data || []);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message || "Could not load SubDealers."
          );
        }
      } finally {
        if (mounted) setLoadingSubDealers(false);
      }
    }

    loadSubDealers();

    return () => {
      mounted = false;
    };
  }, [dealerId]);

  // Load Companies when SubDealer changes.
  useEffect(() => {
    let mounted = true;

    async function loadCompanies() {
      if (!dealerId || !subDealerId) {
        setCompanies([]);
        return;
      }

      setLoadingCompanies(true);

      try {
        const response = await api.get(
          "/api/organization-filters/companies",
          {
            params: { dealerId, subDealerId },
          }
        );

        if (mounted) {
          setCompanies(response.data?.data || []);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message || "Could not load Companies."
          );
        }
      } finally {
        if (mounted) setLoadingCompanies(false);
      }
    }

    loadCompanies();

    return () => {
      mounted = false;
    };
  }, [dealerId, subDealerId]);

  // Load Branches when Company changes.
  useEffect(() => {
    let mounted = true;

    async function loadBranches() {
      if (!dealerId || !subDealerId || !companyId) {
        setBranches([]);
        return;
      }

      setLoadingBranches(true);

      try {
        const response = await api.get(
          "/api/organization-filters/branches",
          {
            params: { dealerId, subDealerId, companyId },
          }
        );

        if (mounted) {
          setBranches(response.data?.data || []);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message || "Could not load Branches."
          );
        }
      } finally {
        if (mounted) setLoadingBranches(false);
      }
    }

    loadBranches();

    return () => {
      mounted = false;
    };
  }, [dealerId, subDealerId, companyId]);

  // Load eligible Vehicles when Branch changes.
  useEffect(() => {
    let mounted = true;

    async function loadVehicles() {
      if (!branchId) {
        setVehicles([]);
        return;
      }

      setLoadingVehicles(true);

      try {
        const response = await api.get(
          "/api/organization-filters/vehicles",
          {
            params: {
              dealerId,
              subDealerId,
              companyId,
              branchId,
            },
          }
        );

        if (mounted) {
          setVehicles(response.data?.data || []);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message || "Could not load Vehicles."
          );
        }
      } finally {
        if (mounted) setLoadingVehicles(false);
      }
    }

    loadVehicles();

    return () => {
      mounted = false;
    };
  }, [dealerId, subDealerId, companyId, branchId]);

  const clearPlayback = () => {
    setPoints([]);
    setCurrentIndex(0);
    setIsPlaying(false);
    setInfo("");
  };

  // Organization selection handlers
  const handleDealerChange = (event) => {
    setDealerId(event.target.value);
    setSubDealerId("");
    setCompanyId("");
    setBranchId("");
    setVehicleId("");

    setSubDealers([]);
    setCompanies([]);
    setBranches([]);
    setVehicles([]);

    clearPlayback();
    setError("");
  };

  const handleSubDealerChange = (event) => {
    setSubDealerId(event.target.value);
    setCompanyId("");
    setBranchId("");
    setVehicleId("");

    setCompanies([]);
    setBranches([]);
    setVehicles([]);

    clearPlayback();
    setError("");
  };

  const handleCompanyChange = (event) => {
    setCompanyId(event.target.value);
    setBranchId("");
    setVehicleId("");

    setBranches([]);
    setVehicles([]);

    clearPlayback();
    setError("");
  };

  const handleBranchChange = (event) => {
    setBranchId(event.target.value);
    setVehicleId("");
    setVehicles([]);

    clearPlayback();
    setError("");
  };

  const handleVehicleChange = (event) => {
    setVehicleId(event.target.value);
    clearPlayback();
    setError("");
  };

  // Date range handling
  const maxEndDate = useMemo(
    () => (fromDate ? new Date(fromDate.getTime() + MAX_RANGE_MS) : null),
    [fromDate]
  );

  const handleFromChange = (date) => {
    setError("");
    setInfo("");
    setFromDate(date);

    if (!date) {
      setToDate(null);
      return;
    }

    const maximum = new Date(date.getTime() + MAX_RANGE_MS);

    if (toDate && toDate > maximum) {
      setToDate(null);
      setInfo("The previous end time was outside the new 24-hour window.");
    }
  };

  const handleToChange = (date) => {
    setError("");
    setInfo("");

    if (!date || !fromDate) {
      setToDate(date);
      return;
    }

    const maximum = new Date(fromDate.getTime() + MAX_RANGE_MS);

    if (date < fromDate) {
      setToDate(fromDate);
      setError("End time cannot be earlier than start time.");
      return;
    }

    if (date > maximum) {
      setToDate(maximum);
      setError("Playback is limited to a maximum of 24 hours.");
      return;
    }

    setToDate(date);
  };

  // Existing GPS history API remains unchanged.
  const fetchPlayback = async () => {
    setError("");
    setInfo("");

    if (!vehicleId || !imei) {
      setError("Please select a vehicle with an assigned active device.");
      return;
    }

    if (!fromDate || !toDate) {
      setError("Please select both From and To date/time.");
      return;
    }

    const range = toDate.getTime() - fromDate.getTime();

    if (range <= 0) {
      setError("To date/time must be after From date/time.");
      return;
    }

    if (range > MAX_RANGE_MS) {
      setError("Playback range cannot exceed 24 hours.");
      return;
    }

    setLoadingPlayback(true);
    setIsPlaying(false);
    setPoints([]);
    setCurrentIndex(0);

    try {
      const response = await api.get("/api/playback", {
        params: {
          imei: imei.trim(),
          from: fromDate.toISOString(),
          to: toDate.toISOString(),
        },
      });

      const receivedPoints = response.data?.points || [];

      setPoints(receivedPoints);
      setCurrentIndex(0);

      if (!receivedPoints.length) {
        setInfo(
          "No GPS coordinates were found for this vehicle and time range."
        );
      } else if (response.data?.truncated) {
        setInfo(
          "The result contains the maximum 20,000 points. The route is still plotted in chronological order."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to fetch playback data from the server."
      );
    } finally {
      setLoadingPlayback(false);
    }
  };

  const restart = () => {
    setIsPlaying(false);
    setCurrentIndex(0);
  };

  const togglePlayback = () => {
    if (!points.length) return;

    if (currentIndex >= points.length - 1) {
      setCurrentIndex(0);
      setIsPlaying(true);
      return;
    }

    setIsPlaying((value) => !value);
  };

  const handleFinish = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex(points.length ? points.length - 1 : 0);
  }, [points.length]);

  const currentPoint = points[currentIndex] || points[0];

  const historyDuration = useMemo(() => {
    if (points.length < 2) return 0;

    return (
      new Date(points[points.length - 1].timestamp).getTime() -
      new Date(points[0].timestamp).getTime()
    );
  }, [points]);

  return (
    <div className="sf-playback-page">
      <aside className="sf-playback-sidebar">
        <div className="sf-playback-brand">
          <div>
            <div className="sf-playback-kicker">SyncFleet</div>
            <h1>Map Playback</h1>
          </div>

          <div className="sf-mode-switch">
            <Link to="/live">Live</Link>
            <span className="active">Playback</span>
          </div>
        </div>

        <section className="sf-filter-section">
          <div className="sf-filter-title">Vehicle Selection</div>

          <label className="sf-field">
            <span>Dealer</span>
            <select
              value={dealerId}
              onChange={handleDealerChange}
              disabled={loadingOrganizations}
            >
              <option value="">
                {loadingOrganizations ? "Loading..." : "Select Dealer"}
              </option>
              {dealers.map((dealer) => (
                <option key={dealer._id} value={dealer._id}>
                  {dealer.name}
                </option>
              ))}
            </select>
          </label>

          <label className="sf-field">
            <span>SubDealer</span>
            <select
              value={subDealerId}
              onChange={handleSubDealerChange}
              disabled={!dealerId || loadingSubDealers}
            >
              <option value="">
                {loadingSubDealers ? "Loading..." : "Select SubDealer"}
              </option>
              {subDealers.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label className="sf-field">
            <span>Company</span>
            <select
              value={companyId}
              onChange={handleCompanyChange}
              disabled={!subDealerId || loadingCompanies}
            >
              <option value="">
                {loadingCompanies ? "Loading..." : "Select Company"}
              </option>
              {companies.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label className="sf-field">
            <span>Branch</span>
            <select
              value={branchId}
              onChange={handleBranchChange}
              disabled={!companyId || loadingBranches}
            >
              <option value="">
                {loadingBranches ? "Loading..." : "Select Branch"}
              </option>
              {branches.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label className="sf-field">
            <span>Vehicle</span>
            <select
              value={vehicleId}
              onChange={handleVehicleChange}
              disabled={!branchId || loadingVehicles}
            >
              <option value="">
                {loadingVehicles ? "Loading vehicles..." : "Select Vehicle"}
              </option>
              {vehicles.map((vehicle) => (
                <option key={vehicle._id} value={vehicle._id}>
                  {vehicle.regNo}
                  {vehicle.make ? ` — ${vehicle.make}` : ""}
                  {vehicle.model ? ` ${vehicle.model}` : ""}
                </option>
              ))}
            </select>
          </label>

          {selectedVehicle && (
            <div className="sf-info">
              <strong>Selected Vehicle:</strong> {selectedVehicle.regNo}
              <br />
              <strong>Device:</strong> Connected
            </div>
          )}

          <div className="sf-filter-title">History Date & Time</div>

          <label className="sf-field">
            <span>From</span>
            <DatePicker
              selected={fromDate}
              onChange={handleFromChange}
              showTimeSelect
              timeIntervals={5}
              dateFormat="dd/MM/yyyy h:mm aa"
              placeholderText="Select start date/time"
              maxDate={new Date()}
              isClearable
            />
          </label>

          <label className="sf-field">
            <span>To</span>
            <DatePicker
              selected={toDate}
              onChange={handleToChange}
              showTimeSelect
              timeIntervals={5}
              dateFormat="dd/MM/yyyy h:mm aa"
              placeholderText="Select end date/time"
              minDate={fromDate || undefined}
              maxDate={maxEndDate || undefined}
              disabled={!fromDate}
              isClearable
            />
          </label>

          <div className="sf-range-rule">
            <strong>Maximum playback window: 24 hours</strong>
            <span>
              Example: 15/09/2026 12:00 PM → 16/09/2026 12:00 PM is valid.
            </span>
          </div>

          <button
            className="sf-fetch-button"
            onClick={fetchPlayback}
            disabled={loadingPlayback || !vehicleId || !imei}
          >
            {loadingPlayback ? "Loading GPS history..." : "Load Playback"}
          </button>
        </section>

        {error && <div className="sf-error">{error}</div>}
        {info && <div className="sf-info">{info}</div>}

        {points.length > 0 && (
          <section className="sf-playback-controls">
            <div className="sf-section-heading">
              <span>Playback Controls</span>
              <span>{currentIndex + 1} / {points.length}</span>
            </div>

            <div className="sf-current-time">
              {formatPlaybackTime(
                currentPoint ? new Date(currentPoint.timestamp) : null
              )}
            </div>

            <input
              className="sf-timeline"
              type="range"
              min="0"
              max={points.length - 1}
              value={currentIndex}
              onChange={(event) => {
                setIsPlaying(false);
                setCurrentIndex(Number(event.target.value));
              }}
            />

            <div className="sf-timeline-labels">
              <span>{formatPlaybackTime(new Date(points[0].timestamp))}</span>
              <span>
                {formatPlaybackTime(
                  new Date(points[points.length - 1].timestamp)
                )}
              </span>
            </div>

            <div className="sf-control-row">
              <button onClick={restart}>↺ Restart</button>
              <button className="sf-play-button" onClick={togglePlayback}>
                {isPlaying ? "Ⅱ Pause" : "▶ Play"}
              </button>
            </div>

            <div className="sf-speed-row">
              <span>Speed</span>
              {SPEEDS.map((speed) => (
                <button
                  key={speed}
                  className={playbackSpeed === speed ? "selected" : ""}
                  onClick={() => setPlaybackSpeed(speed)}
                >
                  {speed}x
                </button>
              ))}
            </div>

            <div className="sf-stats">
              <div>
                <span>Coordinates</span>
                <strong>{points.length.toLocaleString()}</strong>
              </div>
              <div>
                <span>Recorded duration</span>
                <strong>{formatDuration(historyDuration)}</strong>
              </div>
              <div>
                <span>Current speed</span>
                <strong>{currentPoint?.speed ?? 0} km/h</strong>
              </div>
            </div>
          </section>
        )}
      </aside>

      <main className="sf-playback-content">
        {points.length ? (
          <PlaybackMap
            points={points}
            isPlaying={isPlaying}
            currentIndex={currentIndex}
            setCurrentIndex={setCurrentIndex}
            playbackSpeed={playbackSpeed}
            onFinish={handleFinish}
          />
        ) : (
          <div className="sf-empty-map">
            <div className="sf-empty-icon">⌖</div>
            <h2>Playback map</h2>
            <p>
              Select a Dealer, SubDealer, Company, Branch and Vehicle.
              Then choose a maximum 24-hour time window to load and replay
              GPS history.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

export default Playback;
