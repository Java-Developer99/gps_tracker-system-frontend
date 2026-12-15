
import { useEffect, useMemo, useState } from "react";
import {
  FiFilter,
  FiHome,
  FiUsers,
  FiMapPin,
  FiRefreshCw,
  FiBriefcase,
} from "react-icons/fi";

import {
  getMyOrganizationFilters,
} from "../../services/organizationFilterApi";

import "../../css/Dashboard.css";

function DashboardOrganizationFilter({ onApply }) {
  const [user, setUser] = useState(null);

  const [organizations, setOrganizations] = useState({
    dealers: [],
    subDealers: [],
    companies: [],
    branches: [],
  });

  const [dealerId, setDealerId] = useState("");
  const [subDealerId, setSubDealerId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [branchId, setBranchId] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load organizations available to the authenticated user.
  useEffect(() => {
    let cancelled = false;

    const loadOrganizations = async () => {
      try {
        setLoading(true);
        setError("");

        const result = await getMyOrganizationFilters();

        if (cancelled) return;

        setUser(result.user);

        setOrganizations({
          dealers: result.organizations?.dealers || [],
          subDealers: result.organizations?.subDealers || [],
          companies: result.organizations?.companies || [],
          branches: result.organizations?.branches || [],
        });

        // Automatically select the user's own organization hierarchy.
        setDealerId(result.user?.dealerId || "");
        setSubDealerId(result.user?.subDealerId || "");
        setCompanyId(result.user?.companyId || "");
        setBranchId(result.user?.branchId || "");

      } catch (err) {
        if (!cancelled) {
          console.error("Dashboard organization filter error:", err);

          setError(
            err.response?.data?.message ||
            "Unable to load organization filters."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadOrganizations();

    return () => {
      cancelled = true;
    };
  }, []);

  // Role-based access.
  const role = user?.organizationType || user?.role || "";

  const isWebMaster =
    String(role).toLowerCase() === "webmaster";

  const roleRank = {
    Dealer: 0,
    SubDealer: 1,
    Company: 2,
    Branch: 3,
  };

  const userRank = roleRank[role] ?? -1;

  const isLocked = (level) => {
    return !isWebMaster && userRank >= level;
  };

  // Only show SubDealers belonging to selected Dealer.
  const filteredSubDealers = useMemo(() => {
    if (!dealerId) return [];

    return organizations.subDealers.filter(
      (item) =>
        String(item.dealerId?._id || item.dealerId) ===
        String(dealerId)
    );
  }, [organizations.subDealers, dealerId]);

  // Only show Companies belonging to selected SubDealer.
  const filteredCompanies = useMemo(() => {
    if (!subDealerId) return [];

    return organizations.companies.filter(
      (item) =>
        String(item.subDealerId?._id || item.subDealerId) ===
        String(subDealerId)
    );
  }, [organizations.companies, subDealerId]);

  // Only show Branches belonging to selected Company.
  const filteredBranches = useMemo(() => {
    if (!companyId) return [];

    return organizations.branches.filter(
      (item) =>
        String(item.companyId?._id || item.companyId) ===
        String(companyId)
    );
  }, [organizations.branches, companyId]);

  // Reset lower-level selections whenever parent changes.
  const handleDealerChange = (value) => {
    setDealerId(value);
    setSubDealerId("");
    setCompanyId("");
    setBranchId("");
    setError("");
  };

  const handleSubDealerChange = (value) => {
    setSubDealerId(value);
    setCompanyId("");
    setBranchId("");
    setError("");
  };

  const handleCompanyChange = (value) => {
    setCompanyId(value);
    setBranchId("");
    setError("");
  };

  const handleBranchChange = (value) => {
    setBranchId(value);
    setError("");
  };

  // Apply selected organization filters.
  const handleApply = () => {
    setError("");

    if (!dealerId && !subDealerId && !companyId && !branchId) {
      setError("Please select an organization first.");
      return;
    }

    onApply({
      dealerId,
      subDealerId,
      companyId,
      branchId,
    });
  };

  // Reset is available only to WebMaster.
  const handleReset = () => {
    if (!isWebMaster) return;

    setDealerId("");
    setSubDealerId("");
    setCompanyId("");
    setBranchId("");
    setError("");
  };

  // Support common organization name field variations.
  const getLabel = (item) =>
    item.name ||
    item.dealerName ||
    item.subDealerName ||
    item.companyName ||
    item.branchName ||
    item._id;

  return (
    <div className="sf-dashboard-filter-card">

      <div className="sf-dashboard-filter-header">
        <div className="sf-dashboard-filter-heading">
          <div className="sf-dashboard-filter-icon">
            <FiFilter />
          </div>

          <div>
            <h2>Organization Filters</h2>
            <p>
              Select an organization hierarchy to filter fleet data.
            </p>
          </div>
        </div>

        {isWebMaster && (
          <button
            type="button"
            className="sf-filter-reset"
            onClick={handleReset}
            disabled={loading}
          >
            <FiRefreshCw />
            Reset
          </button>
        )}
      </div>

      {error && (
        <div className="sf-filter-error">
          {error}
        </div>
      )}

      <div className="sf-dashboard-filter-grid">

        {/* Dealer */}
        <div className="sf-filter-field">
          <label>
            <FiBriefcase />
            Dealer
          </label>

          <select
            value={dealerId}
            disabled={loading || isLocked(0)}
            onChange={(e) =>
              handleDealerChange(e.target.value)
            }
          >
            <option value="">Select Dealer</option>

            {organizations.dealers.map((item) => (
              <option key={item._id} value={item._id}>
                {getLabel(item)}
              </option>
            ))}
          </select>
        </div>

        {/* SubDealer */}
        <div className="sf-filter-field">
          <label>
            <FiUsers />
            SubDealer
          </label>

          <select
            value={subDealerId}
            disabled={
              loading ||
              !dealerId ||
              isLocked(1)
            }
            onChange={(e) =>
              handleSubDealerChange(e.target.value)
            }
          >
            <option value="">All SubDealers</option>

            {filteredSubDealers.map((item) => (
              <option key={item._id} value={item._id}>
                {getLabel(item)}
              </option>
            ))}
          </select>
        </div>

        {/* Company */}
        <div className="sf-filter-field">
          <label>
            <FiHome />
            Company
          </label>

          <select
            value={companyId}
            disabled={
              loading ||
              !subDealerId ||
              isLocked(2)
            }
            onChange={(e) =>
              handleCompanyChange(e.target.value)
            }
          >
            <option value="">All Companies</option>

            {filteredCompanies.map((item) => (
              <option key={item._id} value={item._id}>
                {getLabel(item)}
              </option>
            ))}
          </select>
        </div>

        {/* Branch */}
        <div className="sf-filter-field">
          <label>
            <FiMapPin />
            Branch
          </label>

          <select
            value={branchId}
            disabled={
              loading ||
              !companyId ||
              isLocked(3)
            }
            onChange={(e) =>
              handleBranchChange(e.target.value)
            }
          >
            <option value="">All Branches</option>

            {filteredBranches.map((item) => (
              <option key={item._id} value={item._id}>
                {getLabel(item)}
              </option>
            ))}
          </select>
        </div>

      </div>

      <div className="sf-dashboard-filter-footer">
        <span>
          {loading
            ? "Loading organizations..."
            : "Dashboard data updates when you apply filters."}
        </span>

        <button
          type="button"
          className="sf-filter-apply"
          onClick={handleApply}
          disabled={loading}
        >
          Apply Filters
        </button>
      </div>

    </div>
  );
}

export default DashboardOrganizationFilter;
