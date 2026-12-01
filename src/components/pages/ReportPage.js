
import React, { useState, useEffect } from "react";
import axios from "axios";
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
} from "react-icons/fi";

import "../../css/Report.css";
import { getDevices } from "../../services/deviceService";
import api from "../../api/axios";


function ReportPage() {
  const [imei, setImei] = useState("");
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [data, setData] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [devices, setDevices] = useState([]);
  const [devicesLoading, setDevicesLoading] = useState(false);

  const fetchReport = async (e) => {
    e?.preventDefault();

    setError("");

    if (!imei.trim()) {
      setError("Please enter an IMEI number.");
      return;
    }

    if (fromDate && toDate && fromDate > toDate) {
      setError("From date cannot be later than To date.");
      return;
    }

    try {
      setLoading(true);
      setHasGenerated(false);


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

  useEffect(() => {
    const fetchDevices = async () => {
      try {
        setDevicesLoading(true);

        const response = await getDevices();
        setDevices(Array.isArray(response) ? response : []);
      } catch (error) {
        console.error("Error fetching devices:", error);
        setError("Unable to load device IMEIs.");
      } finally {
        setDevicesLoading(false);
      }
    };

    fetchDevices();
  }, []);

  const exportToExcel = () => {
    if (!data.length) return;

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(wb, ws, "Report");

    XLSX.writeFile(
      wb,
      `Report_${imei.trim()}_${Date.now()}.xlsx`
    );
  };

  const resetFilters = () => {
    setImei("");
    setFromDate(null);
    setToDate(null);
    setData([]);
    setError("");
    setHasGenerated(false);
  };

  return (
    <div className="gr-page">
      {/* Page heading */}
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

      {/* Filter section */}
      <section className="gr-filter-card">
        <div className="gr-section-heading">
          <div>
            <h2>Report Filters</h2>
            <p>Choose a vehicle and reporting period.</p>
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

        <form className="gr-filter-form" onSubmit={fetchReport}>
          <div className="gr-field gr-field-imei">
            <label htmlFor="gr-imei">IMEI Number</label>

            <div className="gr-input-wrap">
              <FiMapPin className="gr-input-icon" />


              <select
                id="gr-imei"
                value={imei}
                onChange={(e) => setImei(e.target.value)}
                disabled={devicesLoading}
              >
                <option value="">
                  {devicesLoading ? "Loading devices..." : "Select IMEI"}
                </option>

                {devices.map((device) => (
                  <option key={device._id} value={device.imei}>
                    {device.imei} - {device.modelName}
                  </option>
                ))}
              </select>

            </div>
          </div>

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

      {/* Summary cards */}
      <section className="gr-summary-grid">
        <div className="gr-summary-card">
          <div className="gr-summary-icon gr-icon-blue">
            <FiDatabase />
          </div>
          <div>
            <span>Total Records</span>
            <h3>{hasGenerated ? data.length.toLocaleString() : "—"}</h3>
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
                ? `${fromDate ? fromDate.toLocaleDateString() : "Any"} – ${toDate ? toDate.toLocaleDateString() : "Any"
                }`
                : "—"}
            </h3>
          </div>
        </div>
      </section>

      {/* Results */}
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
            <p>Please wait while we retrieve the vehicle records.</p>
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
                    <th>Created At</th>
                  </tr>
                </thead>

                <tbody>
                  {data.map((row, index) => (
                    <tr key={row._id || index}>
                      <td className="gr-imei-cell">{row.imei}</td>
                      <td>{row.latitude}</td>
                      <td>{row.longitude}</td>
                      <td>
                        <span className="gr-speed">
                          {row.speed ?? 0} km/h
                        </span>
                      </td>
                      <td>
                        {row.createdAt
                          ? new Date(row.createdAt).toLocaleString()
                          : "—"}
                      </td>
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
                ? "No tracking records were found for the selected IMEI and date range."
                : "Enter an IMEI number and select a date range to generate your vehicle report."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

export default ReportPage;
