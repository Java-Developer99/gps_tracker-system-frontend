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

  // Load organizations available to the logged-in user.
  useEffect(() => {
    let mounted = true;

    const loadOrganizations = async () => {
      try {
        setLoading(true);
        setError("");

        const result = await getMyOrganizationFilters();

        if (!mounted) return;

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
        console.error("Dashboard organization filter error:", err);

        if (mounted) {
          setError(
            err.response?.data?.message ||
            "Unable to load organization filters."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadOrganizations();

    return () => {
      mounted = false;
    };
  }, []);

  const role = user?.organizationType || user?.role || "";

  const isWebMaster =
    role.toLowerCase() === "webmaster";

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

  // Only show organizations belonging to the selected parent.
  const filteredSubDealers = useMemo(() => {
    return organizations.subDealers.filter(
      (item) => !dealerId ||
        String(item.dealerId) === String(dealerId)
    );
  }, [organizations.subDealers, dealerId]);

  const filteredCompanies = useMemo(() => {
    return organizations.companies.filter(
      (item) => !subDealerId ||
        String(item.subDealerId) === String(subDealerId)
    );
  }, [organizations.companies, subDealerId]);

  const filteredBranches = useMemo(() => {
    return organizations.branches.filter(
      (item) => !companyId ||
        String(item.companyId) === String(companyId)
    );
  }, [organizations.branches, companyId]);

  const handleDealerChange = (value) => {
    setDealerId(value);
    setSubDealerId("");
    setCompanyId("");
    setBranchId("");
  };

  const handleSubDealerChange = (value) => {
    setSubDealerId(value);
    setCompanyId("");
    setBranchId("");
  };

  const handleCompanyChange = (value) => {
    setCompanyId(value);
    setBranchId("");
  };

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

  const handleReset = () => {
    if (!isWebMaster) return;

    setDealerId("");
    setSubDealerId("");
    setCompanyId("");
    setBranchId("");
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

        <div className="sf-filter-field">
          <label>
            <FiBriefcase />
            Dealer
          </label>

          <select
            value={dealerId}
            disabled={loading || isLocked(0)}
            onChange={(e) => handleDealerChange(e.target.value)}
          >
            <option value="">All Dealers</option>

            {organizations.dealers.map((item) => (
              <option key={item._id} value={item._id}>
                {getLabel(item)}
              </option>
            ))}
          </select>
        </div>

        <div className="sf-filter-field">
          <label>
            <FiUsers />
            SubDealer
          </label>

          <select
            value={subDealerId}
            disabled={loading || isLocked(1)}
            onChange={(e) => handleSubDealerChange(e.target.value)}
          >
            <option value="">All SubDealers</option>

            {filteredSubDealers.map((item) => (
              <option key={item._id} value={item._id}>
                {getLabel(item)}
              </option>
            ))}
          </select>
        </div>

        <div className="sf-filter-field">
          <label>
            <FiHome />
            Company
          </label>

          <select
            value={companyId}
            disabled={loading || isLocked(2)}
            onChange={(e) => handleCompanyChange(e.target.value)}
          >
            <option value="">All Companies</option>

            {filteredCompanies.map((item) => (
              <option key={item._id} value={item._id}>
                {getLabel(item)}
              </option>
            ))}
          </select>
        </div>

        <div className="sf-filter-field">
          <label>
            <FiMapPin />
            Branch
          </label>

          <select
            value={branchId}
            disabled={loading || isLocked(3)}
            onChange={(e) => setBranchId(e.target.value)}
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
