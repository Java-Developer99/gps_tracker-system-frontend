
import { useEffect, useMemo, useState } from "react";

import {
    getMyOrganizationFilters,
    getVehicles,
} from "../../services/organizationFilterApi";
import "../../css/OrganizationFilter.css";

function OrganizationFilter({
    onApply,
    buttonLabel = "Live View",
    mode = "vehicles"
}) {
    const [organizations, setOrganizations] = useState({
        dealers: [],
        subDealers: [],
        companies: [],
        branches: [],
    });

    const [user, setUser] = useState(null);

    const [dealerId, setDealerId] = useState("");
    const [subDealerId, setSubDealerId] = useState("");
    const [companyId, setCompanyId] = useState("");
    const [branchId, setBranchId] = useState("");

    const [vehicles, setVehicles] = useState([]);
    const [selectedVehicleIds, setSelectedVehicleIds] = useState([]);

    const [loading, setLoading] = useState(true);
    const [vehicleLoading, setVehicleLoading] = useState(false);
    const [error, setError] = useState("");

    const isWebMaster = user?.role === "WebMaster";

    const organizationRank = {
        Dealer: 0,
        SubDealer: 1,
        Company: 2,
        Branch: 3,
    };

    const userRank = user
        ? organizationRank[user.organizationType] ?? -1
        : -1;

    const isLocked = (level) => {
        return !isWebMaster && userRank >= level;
    };

    // Initialize the authenticated user's organization hierarchy.
    useEffect(() => {
        let cancelled = false;

        const initialize = async () => {
            try {
                setLoading(true);
                setError("");

                const result = await getMyOrganizationFilters();

                if (cancelled) return;

                setUser(result.user);
                setOrganizations(result.organizations);

                setDealerId(result.user.dealerId || "");
                setSubDealerId(result.user.subDealerId || "");
                setCompanyId(result.user.companyId || "");
                setBranchId(result.user.branchId || "");
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load organization hierarchy."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        initialize();

        return () => {
            cancelled = true;
        };
    }, []);

    // Filter descendants using their parent IDs.
    const filteredSubDealers = useMemo(
        () =>
            organizations.subDealers.filter(
                (item) =>
                    String(item.dealerId) === String(dealerId)
            ),
        [organizations.subDealers, dealerId]
    );

    const filteredCompanies = useMemo(
        () =>
            organizations.companies.filter(
                (item) =>
                    String(item.subDealerId) === String(subDealerId)
            ),
        [organizations.companies, subDealerId]
    );

    const filteredBranches = useMemo(
        () =>
            organizations.branches.filter(
                (item) =>
                    String(item.companyId) === String(companyId)
            ),
        [organizations.branches, companyId]
    );

    // Load vehicles whenever the selected organization scope changes.
    useEffect(() => {
        if (loading || !user) return;

        const hasOrganizationScope =
            Boolean(dealerId || subDealerId || companyId || branchId);

        if (!hasOrganizationScope) {
            setVehicles([]);
            setSelectedVehicleIds([]);
            setVehicleLoading(false);
            return;
        }

        let cancelled = false;

        const loadVehicles = async () => {
            try {
                setVehicleLoading(true);
                setError("");
                setVehicles([]);
                setSelectedVehicleIds([]);

                const data = await getVehicles(
                    dealerId,
                    subDealerId,
                    companyId,
                    branchId
                );

                if (cancelled) return;

                setVehicles(data);
                // All eligible vehicles are selected by default.
                setSelectedVehicleIds(
                    data.map((vehicle) => vehicle._id)
                );
            } catch (err) {
                if (!cancelled) {
                    setVehicles([]);
                    setSelectedVehicleIds([]);
                    setError(
                        err.response?.data?.message ||
                        "Unable to load eligible vehicles."
                    );
                }
            } finally {
                if (!cancelled) {
                    setVehicleLoading(false);
                }
            }
        };

        loadVehicles();

        return () => {
            cancelled = true;
        };
    }, [
        loading,
        user,
        dealerId,
        subDealerId,
        companyId,
        branchId,
    ]);

    const resetLowerSelections = () => {
        setVehicles([]);
        setSelectedVehicleIds([]);
        setError("");
    };

    const handleDealerChange = (value) => {
        setDealerId(value);
        setSubDealerId("");
        setCompanyId("");
        setBranchId("");
        resetLowerSelections();
    };

    const handleSubDealerChange = (value) => {
        setSubDealerId(value);
        setCompanyId("");
        setBranchId("");
        resetLowerSelections();
    };

    const handleCompanyChange = (value) => {
        setCompanyId(value);
        setBranchId("");
        resetLowerSelections();
    };

    const handleBranchChange = (value) => {
        setBranchId(value);
        resetLowerSelections();
    };

    // Select or deselect every eligible vehicle.
    const handleSelectAll = (checked) => {
        setSelectedVehicleIds(
            checked
                ? vehicles.map((vehicle) => vehicle._id)
                : []
        );
    };

    // Individual selection preserves the other selected vehicles.
    const toggleVehicle = (vehicleId) => {
        setSelectedVehicleIds((previous) =>
            previous.includes(vehicleId)
                ? previous.filter((id) => id !== vehicleId)
                : [...previous, vehicleId]
        );
    };

    const allVehiclesSelected =
        vehicles.length > 0 &&
        selectedVehicleIds.length === vehicles.length;

    const handleApply = () => {
        setError("");

        if (!dealerId && !subDealerId && !companyId && !branchId) {
            setError("Please select an organization first.");
            return;
        }

        // Dashboard does not require individual vehicle selection.
        if (mode === "dashboard") {
            onApply({
                dealerId,
                subDealerId,
                companyId,
                branchId,
            });
            return;
        }

        // Existing behavior for Live, Playback and Report.
        if (selectedVehicleIds.length === 0) {
            setError("Please select at least one eligible vehicle.");
            return;
        }

        onApply({
            dealerId,
            subDealerId,
            companyId,
            branchId,
            vehicleIds: selectedVehicleIds,
        });
    };

    if (loading) {
        return (
            <div className="organization-filter-page">
                <div className="organization-filter-card">
                    Loading your organization hierarchy...
                </div>
            </div>
        );
    }

    return (
        <div className="organization-filter-page">
            <div className="organization-filter-card">

                <div className="organization-filter-heading">
                    <span>FLEET MANAGEMENT</span>
                    <h2>Select your vehicles</h2>
                    <p>
                        Choose an organization and the vehicles you want to monitor.
                    </p>
                </div>

                {error && (
                    <div className="organization-filter-error">
                        {error}
                    </div>
                )}

                <div className="organization-filter-grid">

                    <label>
                        Dealer
                        <select
                            value={dealerId}
                            disabled={isLocked(0)}
                            onChange={(e) =>
                                handleDealerChange(e.target.value)
                            }
                        >
                            <option value="">Select Dealer</option>

                            {organizations.dealers.map((item) => (
                                <option key={item._id} value={item._id}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        SubDealer
                        <select
                            value={subDealerId}
                            disabled={!dealerId || isLocked(1)}
                            onChange={(e) =>
                                handleSubDealerChange(e.target.value)
                            }
                        >
                            <option value="">All SubDealers / Select SubDealer</option>

                            {filteredSubDealers.map((item) => (
                                <option key={item._id} value={item._id}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Company
                        <select
                            value={companyId}
                            disabled={!subDealerId || isLocked(2)}
                            onChange={(e) =>
                                handleCompanyChange(e.target.value)
                            }
                        >
                            <option value="">All Companies / Select Company</option>

                            {filteredCompanies.map((item) => (
                                <option key={item._id} value={item._id}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Branch
                        <select
                            value={branchId}
                            disabled={!companyId || isLocked(3)}
                            onChange={(e) =>
                                handleBranchChange(e.target.value)
                            }
                        >
                            <option value="">All Branches / Select Branch</option>

                            {filteredBranches.map((item) => (
                                <option key={item._id} value={item._id}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </label>

                </div>

                {/* Vehicles section */}
                {mode !== "dashboard" && (dealerId || subDealerId || companyId || branchId) && (
                    <div className="organization-filter-vehicles">

                        <div className="organization-filter-vehicle-heading">
                            <div>
                                <h3>Vehicles</h3>

                                <p>
                                    {vehicleLoading
                                        ? "Loading eligible vehicles..."
                                        : `${vehicles.length} eligible vehicle(s) found`}
                                </p>
                            </div>
                        </div>

                        {vehicleLoading && (
                            <p>Fetching vehicles for the selected organization...</p>
                        )}

                        {!vehicleLoading && vehicles.length > 0 && (
                            <>
                                <label className="organization-filter-all">
                                    <input
                                        type="checkbox"
                                        checked={allVehiclesSelected}
                                        onChange={(e) =>
                                            handleSelectAll(e.target.checked)
                                        }
                                    />

                                    All eligible vehicles
                                </label>

                                <div className="organization-filter-vehicle-list">

                                    {vehicles.map((vehicle) => (
                                        <label
                                            key={vehicle._id}
                                            className="organization-filter-vehicle-item"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={selectedVehicleIds.includes(
                                                    vehicle._id
                                                )}
                                                onChange={() =>
                                                    toggleVehicle(vehicle._id)
                                                }
                                            />

                                            <span>{vehicle.regNo}</span>

                                            <small>
                                                {[
                                                    vehicle.make,
                                                    vehicle.model,
                                                ]
                                                    .filter(Boolean)
                                                    .join(" ") || "Vehicle"}
                                                {vehicle.branchName
                                                    ? ` • ${vehicle.branchName}`
                                                    : ""}
                                            </small>
                                        </label>
                                    ))}

                                </div>

                                <p>
                                    {selectedVehicleIds.length} of {vehicles.length} vehicles selected
                                </p>
                            </>
                        )}

                        {!vehicleLoading && vehicles.length === 0 && (
                            <p>No eligible vehicles found in this organization.</p>
                        )}

                    </div>
                )}

                <button
                    type="button"
                    className="organization-filter-submit"
                    onClick={handleApply}
                    disabled={
                        mode === "dashboard"
                            ? loading
                            : vehicleLoading ||
                            vehicles.length === 0 ||
                            selectedVehicleIds.length === 0
                    }
                >
                    {mode === "dashboard"
                        ? buttonLabel
                        : vehicleLoading
                            ? "Loading vehicles..."
                            : buttonLabel}
                </button>

            </div>
        </div>
    );
}

export default OrganizationFilter;
