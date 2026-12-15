
import React, { useState, useEffect, useMemo } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import * as XLSX from "xlsx";

import {
  FiFileText,
  FiDownload,
  FiSearch,
  FiMapPin,
  FiDatabase,
  FiCalendar,
  FiRefreshCw,
  FiClock,
  FiBriefcase,
  FiUsers,
  FiHome,
  FiGitBranch,
  FiTruck,
} from "react-icons/fi";

import "../../css/Report.css";
import api from "../../api/axios";

function ReportPage() {
  // ==========================================
  // ORGANIZATION DROPDOWN DATA
  // ==========================================

  const [dealers, setDealers] = useState([]);
  const [subDealers, setSubDealers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [branches, setBranches] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  // ==========================================
  // SELECTED ORGANIZATION IDs
  // ==========================================

  const [dealerId, setDealerId] = useState("");
  const [subDealerId, setSubDealerId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [vehicleId, setVehicleId] = useState("");

  // ==========================================
  // LOADING STATES
  // ==========================================

  const [loadingOrganizations, setLoadingOrganizations] = useState(true);
  const [loadingSubDealers, setLoadingSubDealers] = useState(false);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [loadingBranches, setLoadingBranches] = useState(false);
  const [loadingVehicles, setLoadingVehicles] = useState(false);

  // ==========================================
  // REPORT STATES
  // ==========================================

  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);

  const [data, setData] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);

  // ==========================================
  // SELECTED VEHICLE AND IMEI
  // ==========================================

  const selectedVehicle = useMemo(
    () => vehicles.find(
      (vehicle) => String(vehicle._id) === vehicleId
    ),
    [vehicles, vehicleId]
  );

  // IMEI is automatically resolved from selected vehicle
  const imei = selectedVehicle?.imei || "";

  // ==========================================
  // HELPER FUNCTIONS
  // ==========================================

  const getId = (value) => {
    if (!value) return "";
    return String(value._id || value);
  };

  const clearReport = () => {
    setData([]);
    setError("");
    setHasGenerated(false);
  };

  // ==========================================
  // LOAD INITIAL ORGANIZATION SCOPE
  // ==========================================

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

        setDealers(dealerResponse.data?.data || []);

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

  // ==========================================
  // LOAD SUBDEALERS
  // ==========================================

  useEffect(() => {
    let mounted = true;

    async function loadSubDealers() {
      if (!dealerId) {
        setSubDealers([]);
        setLoadingSubDealers(false);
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
          setSubDealers([]);
          setError(
            err.response?.data?.message ||
            "Could not load SubDealers."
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

  // ==========================================
  // LOAD COMPANIES
  // ==========================================

  useEffect(() => {
    let mounted = true;

    async function loadCompanies() {
      if (!dealerId || !subDealerId) {
        setCompanies([]);
        setLoadingCompanies(false);
        return;
      }

      setLoadingCompanies(true);

      try {
        const response = await api.get(
          "/api/organization-filters/companies",
          {
            params: {
              dealerId,
              subDealerId,
            },
          }
        );

        if (mounted) {
          setCompanies(response.data?.data || []);
        }
      } catch (err) {
        if (mounted) {
          setCompanies([]);
          setError(
            err.response?.data?.message ||
            "Could not load Companies."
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

  // ==========================================
  // LOAD BRANCHES
  // ==========================================

  useEffect(() => {
    let mounted = true;

    async function loadBranches() {
      if (!dealerId || !subDealerId || !companyId) {
        setBranches([]);
        setLoadingBranches(false);
        return;
      }

      setLoadingBranches(true);

      try {
        const response = await api.get(
          "/api/organization-filters/branches",
          {
            params: {
              dealerId,
              subDealerId,
              companyId,
            },
          }
        );

        if (mounted) {
          setBranches(response.data?.data || []);
        }
      } catch (err) {
        if (mounted) {
          setBranches([]);
          setError(
            err.response?.data?.message ||
            "Could not load Branches."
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

  // ==========================================
  // LOAD VEHICLES
  // ==========================================

  useEffect(() => {
    let mounted = true;

    async function loadVehicles() {
      if (!branchId) {
        setVehicles([]);
        setLoadingVehicles(false);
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
          setVehicles([]);
          setError(
            err.response?.data?.message ||
            "Could not load Vehicles."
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

  // ==========================================
  // CASCADING DROPDOWN CHANGE HANDLERS
  // ==========================================

  const handleDealerChange = (e) => {
    setDealerId(e.target.value);

    setSubDealerId("");
    setCompanyId("");
    setBranchId("");
    setVehicleId("");

    clearReport();
  };

  const handleSubDealerChange = (e) => {
    setSubDealerId(e.target.value);

    setCompanyId("");
    setBranchId("");
    setVehicleId("");

    clearReport();
  };

  const handleCompanyChange = (e) => {
    setCompanyId(e.target.value);

    setBranchId("");
    setVehicleId("");

    clearReport();
  };

  const handleBranchChange = (e) => {
    setBranchId(e.target.value);

    setVehicleId("");

    clearReport();
  };

  const handleVehicleChange = (e) => {
    setVehicleId(e.target.value);

    clearReport();
  };

  // ==========================================
  // GENERATE REPORT
  // ==========================================

  const fetchReport = async (e) => {
    e?.preventDefault();

    setError("");

    if (!vehicleId || !imei) {
      setError("Please select a vehicle.");
      return;
    }

    if (!fromDate || !toDate) {
      setError("Please select both From Date and To Date.");
      return;
    }

    if (fromDate > toDate) {
      setError("From date cannot be later than To date.");
      return;
    }

    try {
      setLoading(true);
      setHasGenerated(false);
      setData([]);

      const res = await api.get("/api/report", {
        params: {
          imei,
          from: fromDate.toISOString(),
          to: toDate.toISOString(),
        },
      });

      setData(Array.isArray(res.data) ? res.data : []);
      setHasGenerated(true);
    } catch (err) {
      setData([]);

      setError(
        err.response?.data?.message ||
        "Failed to fetch report. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // EXPORT TO EXCEL
  // ==========================================

  const exportToExcel = () => {
    if (!data.length) return;

    const excelData = data.map((row) => ({
      ...row,

      gpsDateTime: row.gpsDateTime
        ? new Date(row.gpsDateTime).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour12: true
        })
        : "",

      serverReceivedAt: row.serverReceivedAt
        ? new Date(row.serverReceivedAt).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour12: true
        })
        : ""
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const wb = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(wb, worksheet, "Report");

    XLSX.writeFile(
      wb,
      `Report_${imei}_${Date.now()}.xlsx`
    );
  };

  // ==========================================
  // RESET FILTERS
  // ==========================================

  const resetFilters = () => {
    // Keep organization scope selected
    setVehicleId("");
    setFromDate(null);
    setToDate(null);
    setData([]);
    setError("");
    setHasGenerated(false);
    setDealerId("");
    setSubDealerId("");
    setCompanyId("");
    setBranchId("");
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="gr-page">

      {/* PAGE HEADING */}

      <div className="gr-heading">
        <div className="gr-heading-left">
          <div className="gr-heading-icon">
            <FiFileText />
          </div>

          <div>
            <div className="gr-breadcrumb">
              Dashboard <span>/</span> Reports
            </div>

            <h1 className="gr-title">Report Generator</h1>

            <p className="gr-subtitle">
              Generate, review and export detailed vehicle tracking reports.
            </p>
          </div>
        </div>
      </div>

      {/* FILTER SECTION */}

      <section className="gr-filter-card">

        <div className="gr-section-heading">
          <div>
            <h2>Report Filters</h2>
            <p>Select organization, vehicle and reporting period.</p>
          </div>

          <button
            type="button"
            className="gr-reset-btn"
            onClick={resetFilters}
          >
            <FiRefreshCw />
            Reset
          </button>
        </div>

        <form
          className="gr-filter-form"
          onSubmit={fetchReport}
        >

          {/* DEALER */}

          <div className="gr-field">
            <label htmlFor="gr-dealer">Dealer</label>

            <div className="gr-input-wrap">
              <FiBriefcase className="gr-input-icon" />

              <select
                id="gr-dealer"
                value={dealerId}
                onChange={handleDealerChange}
                disabled={loadingOrganizations}
                className="gr-select"
              >
                <option value="">
                  {loadingOrganizations
                    ? "Loading dealers..."
                    : "Select Dealer"}
                </option>

                {dealers.map((dealer) => (
                  <option
                    key={dealer._id}
                    value={dealer._id}
                  >
                    {dealer.name ||
                      dealer.dealerName ||
                      dealer.businessName ||
                      dealer._id}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* SUBDEALER */}

          <div className="gr-field">
            <label htmlFor="gr-subdealer">SubDealer</label>

            <div className="gr-input-wrap">
              <FiGitBranch className="gr-input-icon" />

              <select className="gr-select"
                id="gr-subdealer"
                value={subDealerId}
                onChange={handleSubDealerChange}
                disabled={!dealerId || loadingSubDealers}
              >
                <option value="">
                  {loadingSubDealers
                    ? "Loading SubDealers..."
                    : "Select SubDealer"}
                </option>

                {subDealers.map((subDealer) => (
                  <option
                    key={subDealer._id}
                    value={subDealer._id}
                  >
                    {subDealer.name ||
                      subDealer.subDealerName ||
                      subDealer.businessName ||
                      subDealer._id}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* COMPANY */}

          <div className="gr-field">
            <label htmlFor="gr-company">Company</label>

            <div className="gr-input-wrap">
              <FiHome className="gr-input-icon" />

              <select className="gr-select"
                id="gr-company"
                value={companyId}
                onChange={handleCompanyChange}
                disabled={!subDealerId || loadingCompanies}
              >
                <option value="">
                  {loadingCompanies
                    ? "Loading Companies..."
                    : "Select Company"}
                </option>

                {companies.map((company) => (
                  <option
                    key={company._id}
                    value={company._id}
                  >
                    {company.companyName ||
                      company.name ||
                      company._id}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* BRANCH */}

          <div className="gr-field">
            <label htmlFor="gr-branch">Branch</label>

            <div className="gr-input-wrap">
              <FiMapPin className="gr-input-icon" />

              <select className="gr-select"
                id="gr-branch"
                value={branchId}
                onChange={handleBranchChange}
                disabled={!companyId || loadingBranches}
              >
                <option value="">
                  {loadingBranches
                    ? "Loading Branches..."
                    : "Select Branch"}
                </option>

                {branches.map((branch) => (
                  <option
                    key={branch._id}
                    value={branch._id}
                  >
                    {branch.branchName ||
                      branch.name ||
                      branch._id}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* VEHICLE */}

          <div className="gr-field gr-field-imei">
            <label htmlFor="gr-vehicle">Vehicle</label>

            <div className="gr-input-wrap">
              <FiTruck className="gr-input-icon" />

              <select className="gr-select"
                id="gr-vehicle"
                value={vehicleId}
                onChange={handleVehicleChange}
                disabled={!branchId || loadingVehicles}
              >
                <option value="">
                  {loadingVehicles
                    ? "Loading Vehicles..."
                    : "Select Vehicle"}
                </option>

                {vehicles.map((vehicle) => (
                  <option
                    key={vehicle._id}
                    value={vehicle._id}
                  >
                    {vehicle.regNo ||
                      vehicle.vehicleNumber ||
                      vehicle.registrationNumber ||
                      "Vehicle"}
                    {vehicle.imei ? ` - ${vehicle.imei}` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* FROM DATE */}

          <div className="gr-field">
            <label>From Date & Time</label>

            <div className="gr-datepicker-wrap">
              <FiCalendar className="gr-input-icon" />

              <DatePicker
                selected={fromDate}
                onChange={setFromDate}
                placeholderText="Select start date"
                showTimeSelect
                dateFormat="dd MMM yyyy, HH:mm"
                maxDate={toDate || undefined}
                isClearable
              />
            </div>
          </div>

          {/* TO DATE */}

          <div className="gr-field">
            <label>To Date & Time</label>

            <div className="gr-datepicker-wrap">
              <FiCalendar className="gr-input-icon" />

              <DatePicker
                selected={toDate}
                onChange={setToDate}
                placeholderText="Select end date"
                showTimeSelect
                dateFormat="dd MMM yyyy, HH:mm"
                minDate={fromDate || undefined}
                isClearable
              />
            </div>
          </div>

          {/* GENERATE BUTTON */}

          <div className="gr-filter-actions">
            <button
              type="submit"
              className="gr-generate-btn"
              disabled={loading}
            >
              {loading ? (
                <>
                  <FiRefreshCw className="gr-spinning" />
                  Generating...
                </>
              ) : (
                <>
                  <FiSearch />
                  Generate Report
                </>
              )}
            </button>
          </div>

        </form>

        {error && (
          <div className="gr-error">
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* SUMMARY CARDS */}

      <section className="gr-summary-grid">

        <div className="gr-summary-card">
          <div className="gr-summary-icon gr-icon-blue">
            <FiDatabase />
          </div>

          <div>
            <span>Total Records</span>
            <h3>
              {hasGenerated
                ? data.length.toLocaleString()
                : "—"}
            </h3>
          </div>
        </div>

        <div className="gr-summary-card">
          <div className="gr-summary-icon gr-icon-teal">
            <FiMapPin />
          </div>

          <div>
            <span>Selected IMEI</span>

            <h3 className="gr-summary-imei">
              {hasGenerated ? imei : "—"}
            </h3>
          </div>
        </div>

        <div className="gr-summary-card">
          <div className="gr-summary-icon gr-icon-amber">
            <FiClock />
          </div>

          <div>
            <span>Report Period</span>

            <h3 className="gr-summary-period">
              {hasGenerated
                ? `${fromDate.toLocaleDateString()} – ${toDate.toLocaleDateString()}`
                : "—"}
            </h3>
          </div>
        </div>

      </section>

      {/* REPORT RESULTS */}

      <section className="gr-results-card">

        <div className="gr-results-header">
          <div>
            <h2>Report Results</h2>
            <p>Vehicle location and movement records</p>
          </div>

          <button
            type="button"
            className="gr-export-btn"
            onClick={exportToExcel}
            disabled={!data.length}
          >
            <FiDownload />
            Export Excel
          </button>
        </div>

        {loading ? (
          <div className="gr-state">
            <FiRefreshCw className="gr-state-spinner" />

            <h3>Generating your report</h3>

            <p>
              Please wait while we retrieve the vehicle records.
            </p>
          </div>
        ) : data.length > 0 ? (
          <div className="gr-table-container">

            <div className="gr-table-scroll">
              <table className="gr-table">

                <thead>
                  <tr>
                    <th>IMEI Number</th>
                    <th>Latitude</th>
                    <th>Longitude</th>
                    <th>Speed</th>
                    <th>GPS Date & Time</th>
                    <th>Server Received At</th>
                    <th>Address</th>
                  </tr>
                </thead>

                <tbody>
                  {data.map((row, index) => (
                    <tr key={row._id || index}>
                      <td className="gr-imei-cell">{row.imei}</td>
                      <td>{row.latitude}</td>
                      <td>{row.longitude}</td>
                      <td className="gr-speed">{row.speed}</td>
                      <td>
                        {row.gpsDateTime
                          ? new Date(row.gpsDateTime).toLocaleString("en-IN")
                          : "—"}
                      </td>
                      <td>
                        {row.serverReceivedAt
                          ? new Date(row.serverReceivedAt).toLocaleString("en-IN")
                          : "—"}
                      </td>
                      <td>{row.address || "Address unavailable"}</td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>

            <div className="gr-table-footer">
              Showing {data.length.toLocaleString()} records
            </div>

          </div>
        ) : (
          <div className="gr-state">

            <div className="gr-empty-icon">
              <FiFileText />
            </div>

            <h3>
              {hasGenerated
                ? "No records found"
                : "No report generated yet"}
            </h3>

            <p>
              {hasGenerated
                ? "No tracking records were found for the selected vehicle and date range."
                : "Select your organization, vehicle and date range to generate a report."}
            </p>

          </div>
        )}

      </section>

    </div>
  );
}

export default ReportPage;
