import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    FiPlus,
    FiSearch,
    FiRefreshCw,
    FiMoreVertical,
    FiEye,
    FiEdit2,
    FiTruck,
    FiLock,
    FiUnlock,
    FiFilter,
    FiRotateCcw,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { usePermission } from "../../context/PermissionContext";
import { getVehicles } from "../../services/vehicleService";
import "../../css/VehicleList.css";
import { getMyOrganizationFilters } from "../../services/organizationFilterApi";
import {
    getVehicleOrganizationFilter,
    saveVehicleOrganizationFilter,
    getOrganizationId,
} from "../common/VehicleOrganizationFilter";

const VehicleList = () => {
    const navigate = useNavigate();

    const {
        hasPermission,
        loading: permissionsLoading
    } = usePermission();

    const canViewVehicles = hasPermission("Vehicle", "canView");
    const canAddVehicles = hasPermission("Vehicle", "canAdd");
    const canEditVehicles = hasPermission("Vehicle", "canEdit");

    const [vehicles, setVehicles] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [openMenuId, setOpenMenuId] = useState(null);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [organizations, setOrganizations] = useState({
        dealers: [],
        subDealers: [],
        companies: [],
        branches: [],
    });

    const [draftOrganizationFilter, setDraftOrganizationFilter] = useState(
        getVehicleOrganizationFilter
    );

    const [appliedOrganizationFilter, setAppliedOrganizationFilter] = useState(
        getVehicleOrganizationFilter
    );

    const [loadingOrganizations, setLoadingOrganizations] = useState(true);

    const fetchVehicles = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const data = await getVehicles();

            const normalizedVehicles = Array.isArray(data)
                ? data.map((vehicle) => ({
                    id: vehicle._id,
                    branchId:
                        typeof vehicle.branchId === "object"
                            ? vehicle.branchId?._id
                            : vehicle.branchId,

                    branchName:
                        typeof vehicle.branchId === "object"
                            ? vehicle.branchId?.name || ""
                            : "",

                    vehicleTypeId:
                        typeof vehicle.vehicleTypeId === "object"
                            ? vehicle.vehicleTypeId?._id
                            : vehicle.vehicleTypeId,

                    vehicleType:
                        typeof vehicle.vehicleTypeId === "object"
                            ? vehicle.vehicleTypeId?.vehicleType || ""
                            : "",

                    regNo: vehicle.regNo || "",
                    make: vehicle.make || "",
                    model: vehicle.model || "",
                    device: vehicle.device || null,
                    sim: vehicle.sim || null,
                    year: vehicle.year ?? "",
                    odoMeter: vehicle.odoMeter ?? 0,
                    active: vehicle.active ?? true,
                    accessBlocked: vehicle.accessBlocked ?? false,
                    expiryDate: vehicle.expiryDate || null,
                    createdAt: vehicle.createdAt,
                    updatedAt: vehicle.updatedAt,
                }))
                : [];

            setVehicles(normalizedVehicles);
        } catch (err) {
            console.error("Error fetching vehicles:", err);

            setError(
                err?.response?.data?.message ||
                "Unable to load vehicles. Please try again."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        if (!permissionsLoading && canViewVehicles) {
            fetchVehicles();
        }
    }, [permissionsLoading, canViewVehicles, fetchVehicles]);

    useEffect(() => {
        const fetchOrganizations = async () => {
            try {
                setLoadingOrganizations(true);

                const result = await getMyOrganizationFilters();

                const data = result?.organizations || {};

                setOrganizations({
                    dealers: Array.isArray(data.dealers) ? data.dealers : [],
                    subDealers: Array.isArray(data.subDealers) ? data.subDealers : [],
                    companies: Array.isArray(data.companies) ? data.companies : [],
                    branches: Array.isArray(data.branches) ? data.branches : [],
                });
            } catch (err) {
                console.error("Error fetching organization filters:", err);
                setError(
                    err?.response?.data?.message ||
                    "Unable to load organization filters."
                );
            } finally {
                setLoadingOrganizations(false);
            }
        };

        if (!permissionsLoading && canViewVehicles) {
            fetchOrganizations();
        }
    }, [permissionsLoading, canViewVehicles]);

    const filteredSubDealers = useMemo(() => {
        if (!draftOrganizationFilter.dealerId) return [];

        return organizations.subDealers.filter(
            (item) =>
                getOrganizationId(item.dealerId) ===
                draftOrganizationFilter.dealerId
        );
    }, [organizations.subDealers, draftOrganizationFilter.dealerId]);


    const filteredCompanies = useMemo(() => {
        if (!draftOrganizationFilter.subDealerId) return [];

        return organizations.companies.filter(
            (item) =>
                getOrganizationId(item.subDealerId) ===
                draftOrganizationFilter.subDealerId
        );
    }, [organizations.companies, draftOrganizationFilter.subDealerId]);


    const filteredBranches = useMemo(() => {
        if (!draftOrganizationFilter.companyId) return [];

        return organizations.branches.filter(
            (item) =>
                getOrganizationId(item.companyId) ===
                draftOrganizationFilter.companyId
        );
    }, [organizations.branches, draftOrganizationFilter.companyId]);

    const filteredVehicles = useMemo(() => {
        const search = searchTerm.trim().toLowerCase();

        const hasOrganizationFilter = Object.values(
            appliedOrganizationFilter
        ).some(Boolean);

        const allowedBranchIds = organizations.branches
            .filter((branch) => {
                const company = organizations.companies.find(
                    (item) =>
                        getOrganizationId(item._id) ===
                        getOrganizationId(branch.companyId)
                );

                const subDealer = organizations.subDealers.find(
                    (item) =>
                        getOrganizationId(item._id) ===
                        getOrganizationId(company?.subDealerId)
                );

                const branchDealerId = getOrganizationId(subDealer?.dealerId);
                const branchSubDealerId = getOrganizationId(company?.subDealerId);
                const branchCompanyId = getOrganizationId(branch.companyId);

                if (
                    appliedOrganizationFilter.dealerId &&
                    branchDealerId !== appliedOrganizationFilter.dealerId
                ) return false;

                if (
                    appliedOrganizationFilter.subDealerId &&
                    branchSubDealerId !== appliedOrganizationFilter.subDealerId
                ) return false;

                if (
                    appliedOrganizationFilter.companyId &&
                    branchCompanyId !== appliedOrganizationFilter.companyId
                ) return false;

                if (
                    appliedOrganizationFilter.branchId &&
                    getOrganizationId(branch._id) !== appliedOrganizationFilter.branchId
                ) return false;

                return true;
            })
            .map((branch) => getOrganizationId(branch._id));

        return vehicles.filter((vehicle) => {
            const matchesOrganization =
                !hasOrganizationFilter ||
                allowedBranchIds.includes(getOrganizationId(vehicle.branchId));

            const matchesSearch =
                !search ||
                vehicle.regNo.toLowerCase().includes(search) ||
                vehicle.vehicleType.toLowerCase().includes(search) ||
                vehicle.branchName.toLowerCase().includes(search) ||
                vehicle.make.toLowerCase().includes(search) ||
                vehicle.model.toLowerCase().includes(search);

            const matchesStatus =
                statusFilter === "all" ||
                (statusFilter === "active" && vehicle.active) ||
                (statusFilter === "inactive" && !vehicle.active);

            return matchesOrganization && matchesSearch && matchesStatus;
        });
    }, [
        vehicles,
        searchTerm,
        statusFilter,
        appliedOrganizationFilter,
        organizations.branches,
        organizations.companies,
        organizations.subDealers,
    ]);

    const handleOrganizationChange = (name, value) => {
        setDraftOrganizationFilter((prev) => {
            const next = {
                ...prev,
                [name]: value,
            };

            if (name === "dealerId") {
                next.subDealerId = "";
                next.companyId = "";
                next.branchId = "";
            }

            if (name === "subDealerId") {
                next.companyId = "";
                next.branchId = "";
            }

            if (name === "companyId") {
                next.branchId = "";
            }

            return next;
        });
    };

    const handleApplyFilters = () => {
        setAppliedOrganizationFilter({
            ...draftOrganizationFilter,
        });

        saveVehicleOrganizationFilter(draftOrganizationFilter);
    };

    const handleResetFilters = () => {
        const emptyFilter = {
            dealerId: "",
            subDealerId: "",
            companyId: "",
            branchId: "",
        };

        setDraftOrganizationFilter(emptyFilter);
        setAppliedOrganizationFilter(emptyFilter);

        saveVehicleOrganizationFilter(emptyFilter);
    };

    const handleRefresh = async () => {
        setSearchTerm("");
        setStatusFilter("all");
        setOpenMenuId(null);

        await fetchVehicles(true);
    };

    const handleView = (id) => {
        setOpenMenuId(null);
        navigate(`/vehicle/${id}`);
    };

    const handleEdit = (id) => {
        setOpenMenuId(null);
        navigate(`/vehicle/edit/${id}`);
    };

    const formatOdometer = (value) => {
        const number = Number(value);

        if (Number.isNaN(number)) {
            return "0 km";
        }

        return `${number.toLocaleString("en-IN")} km`;
    };

    if (permissionsLoading) {
        return (
            <div className="sf-vehicle-list-page">
                <div className="sf-vehicle-loading">
                    <div className="sf-vehicle-spinner"></div>
                    <p>Checking permissions...</p>
                </div>
            </div>
        );
    }

    if (!canViewVehicles) {
        return (
            <div className="sf-access-denied-page">
                <div className="sf-access-denied-card">
                    <div className="sf-access-denied-icon">
                        <FiTruck />
                    </div>

                    <div className="sf-access-denied-label">
                        ACCESS RESTRICTED
                    </div>

                    <h1>Access Denied</h1>

                    <p>
                        You don't have permission to view vehicles.
                        <br />
                        Please contact your administrator if you believe you
                        should have access to this feature.
                    </p>

                    <div className="sf-access-denied-divider"></div>

                    <span className="sf-access-denied-footer">
                        SyncFleet · Access Control
                    </span>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="sf-vehicle-list-page">
                <div className="sf-vehicle-loading">
                    <div className="sf-vehicle-spinner"></div>
                    <p>Loading vehicles...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="sf-vehicle-list-page">
            {/* PAGE HEADER */}
            <div className="sf-vehicle-page-header">
                <div>
                    <h1>Vehicles</h1>
                    <p>
                        Manage vehicles and their branch assignments.
                    </p>
                </div>

                {canAddVehicles && (
                    <button
                        className="sf-vehicle-add-button"
                        onClick={() => navigate("/vehicle/add")}
                    >
                        <FiPlus size={17} />
                        Add Vehicle
                    </button>
                )}
            </div>

            {/* ERROR */}
            {error && (
                <div className="sf-vehicle-error">
                    {error}
                </div>
            )}

            {/* ORGANIZATION FILTERS */}
            <div className="sf-vehicle-organization-filters">
                <div className="sf-vehicle-filter-group">
                    <label>Dealer</label>
                    <select
                        value={draftOrganizationFilter.dealerId}
                        onChange={(e) =>
                            handleOrganizationChange("dealerId", e.target.value)
                        }
                        disabled={loadingOrganizations}
                    >
                        <option value="">All Dealers</option>
                        {organizations.dealers.map((dealer) => (
                            <option key={dealer._id} value={dealer._id}>
                                {dealer.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="sf-vehicle-filter-group">
                    <label>SubDealer</label>
                    <select
                        value={draftOrganizationFilter.subDealerId}
                        onChange={(e) =>
                            handleOrganizationChange("subDealerId", e.target.value)
                        }
                        disabled={!draftOrganizationFilter.dealerId || loadingOrganizations}
                    >
                        <option value="">All SubDealers</option>
                        {filteredSubDealers.map((item) => (
                            <option key={item._id} value={item._id}>
                                {item.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="sf-vehicle-filter-group">
                    <label>Company</label>
                    <select
                        value={draftOrganizationFilter.companyId}
                        onChange={(e) =>
                            handleOrganizationChange("companyId", e.target.value)
                        }
                        disabled={!draftOrganizationFilter.subDealerId || loadingOrganizations}
                    >
                        <option value="">All Companies</option>
                        {filteredCompanies.map((item) => (
                            <option key={item._id} value={item._id}>
                                {item.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="sf-vehicle-filter-group">
                    <label>Branch</label>
                    <select
                        value={draftOrganizationFilter.branchId}
                        onChange={(e) =>
                            handleOrganizationChange("branchId", e.target.value)
                        }
                        disabled={!draftOrganizationFilter.companyId || loadingOrganizations}
                    >
                        <option value="">All Branches</option>
                        {filteredBranches.map((item) => (
                            <option key={item._id} value={item._id}>
                                {item.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="sf-vehicle-filter-actions">
                    <button
                        type="button"
                        className="sf-vehicle-apply-button"
                        onClick={handleApplyFilters}
                        disabled={loadingOrganizations}
                    >
                        <FiFilter size={15} />
                        Apply Filters
                    </button>

                    <button
                        type="button"
                        className="sf-vehicle-reset-button"
                        onClick={handleResetFilters}
                        disabled={loadingOrganizations}
                    >
                        <FiRotateCcw size={15} />
                        Reset
                    </button>
                </div>
            </div>

            {/* TOOLBAR */}
            <div className="sf-vehicle-toolbar">
                <div className="sf-vehicle-search">
                    <FiSearch size={17} />

                    <input
                        type="text"
                        placeholder="Search vehicles..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="sf-vehicle-toolbar-right">
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="sf-vehicle-status-filter"
                    >
                        <option value="all">All Status</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>

                    <button
                        className="sf-vehicle-refresh-button"
                        onClick={handleRefresh}
                        disabled={refreshing}
                        title="Refresh"
                    >
                        <FiRefreshCw
                            size={16}
                            className={
                                refreshing
                                    ? "sf-vehicle-refresh-spin"
                                    : ""
                            }
                        />
                    </button>
                </div>
            </div>

            {/* CARD */}
            <div className="sf-vehicle-table-card">
                <div className="sf-vehicle-card-header">
                    <div>
                        <h2>All Vehicles</h2>
                        <span>
                            {filteredVehicles.length} vehicle
                            {filteredVehicles.length !== 1 ? "s" : ""}
                        </span>
                    </div>
                </div>

                {filteredVehicles.length === 0 ? (
                    <div className="sf-vehicle-empty">
                        <div className="sf-vehicle-empty-icon">
                            <FiTruck size={28} />
                        </div>

                        <h3>No vehicles found</h3>

                        <p>
                            Try changing your search or filter.
                        </p>
                    </div>
                ) : (
                    <div className="sf-vehicle-table-wrapper">
                        <table className="sf-vehicle-table">
                            <thead>
                                <tr>
                                    <th>Vehicle</th>
                                    <th>Registration</th>
                                    <th>Branch</th>
                                    <th>Vehicle Type</th>
                                    <th>Odometer</th>
                                    <th>Device Mapping</th>
                                    <th>SIM Mapping</th>
                                    <th>Status</th>
                                    <th>Access</th>
                                    <th></th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredVehicles.map(
                                    (vehicle, index) => (
                                        <tr
                                            key={vehicle.id}
                                            className={
                                                openMenuId ===
                                                    vehicle.id &&
                                                    index >=
                                                    filteredVehicles.length -
                                                    2
                                                    ? "sf-vehicle-menu-up"
                                                    : ""
                                            }
                                        >
                                            {/* VEHICLE */}
                                            <td>
                                                <div className="sf-vehicle-identity">
                                                    <div className="sf-vehicle-avatar">
                                                        <FiTruck size={18} />
                                                    </div>

                                                    <div>
                                                        <strong>
                                                            {vehicle.make ||
                                                                vehicle.model
                                                                ? `${vehicle.make} ${vehicle.model
                                                                    }`.trim()
                                                                : "Vehicle"}
                                                        </strong>

                                                        <span>
                                                            {vehicle.year ||
                                                                "Year not specified"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* REGISTRATION */}
                                            <td>
                                                <span className="sf-vehicle-reg-no">
                                                    {vehicle.regNo || "—"}
                                                </span>
                                            </td>

                                            {/* BRANCH */}
                                            <td>
                                                <span className="sf-vehicle-branch">
                                                    {vehicle.branchName ||
                                                        "—"}
                                                </span>
                                            </td>

                                            {/* TYPE */}
                                            <td>
                                                <span className="sf-vehicle-type">
                                                    {vehicle.vehicleType ||
                                                        "—"}
                                                </span>
                                            </td>

                                            {/* ODOMETER */}
                                            <td>
                                                <span className="sf-vehicle-odometer">
                                                    {formatOdometer(
                                                        vehicle.odoMeter
                                                    )}
                                                </span>
                                            </td>

                                            {/* DEVICE MAPPING */}
                                            <td>
                                                <span
                                                    className={`sf-vehicle-mapping-status ${vehicle.device ? "associated" : "unassociated"
                                                        }`}
                                                >
                                                    <span className="sf-vehicle-mapping-status-dot"></span>
                                                    {vehicle.device ? "Associated" : "Unassociated"}
                                                </span>
                                            </td>

                                            {/* SIM MAPPING */}
                                            <td>
                                                <span
                                                    className={`sf-vehicle-mapping-status ${vehicle.sim ? "associated" : "unassociated"
                                                        }`}
                                                >
                                                    <span className="sf-vehicle-mapping-status-dot"></span>
                                                    {vehicle.sim ? "Associated" : "Unassociated"}
                                                </span>
                                            </td>

                                            {/* STATUS */}
                                            <td>
                                                <span
                                                    className={`sf-vehicle-status-badge ${vehicle.active
                                                        ? "active"
                                                        : "inactive"
                                                        }`}
                                                >
                                                    <span></span>
                                                    {vehicle.active
                                                        ? "Active"
                                                        : "Inactive"}
                                                </span>
                                            </td>

                                            {/* ACCESS */}
                                            <td>
                                                <span
                                                    className={`sf-vehicle-access-badge ${vehicle.accessBlocked
                                                        ? "blocked"
                                                        : "allowed"
                                                        }`}
                                                >
                                                    {vehicle.accessBlocked ? (
                                                        <>
                                                            <FiLock
                                                                size={13}
                                                            />
                                                            Blocked
                                                        </>
                                                    ) : (
                                                        <>
                                                            <FiUnlock
                                                                size={13}
                                                            />
                                                            Allowed
                                                        </>
                                                    )}
                                                </span>
                                            </td>

                                            {/* ACTIONS */}
                                            <td className="sf-vehicle-actions-cell">
                                                <button
                                                    className="sf-vehicle-menu-button"
                                                    onClick={() =>
                                                        setOpenMenuId(
                                                            openMenuId ===
                                                                vehicle.id
                                                                ? null
                                                                : vehicle.id
                                                        )
                                                    }
                                                >
                                                    <FiMoreVertical
                                                        size={18}
                                                    />
                                                </button>

                                                {openMenuId ===
                                                    vehicle.id && (
                                                        <div className="sf-vehicle-action-menu">
                                                            {canViewVehicles && (

                                                                <button
                                                                    onClick={() =>
                                                                        handleView(
                                                                            vehicle.id
                                                                        )
                                                                    }
                                                                >
                                                                    <FiEye
                                                                        size={15}
                                                                    />
                                                                    View
                                                                </button>
                                                            )}

                                                            {canEditVehicles && (
                                                                <button
                                                                    onClick={() => handleEdit(vehicle.id)}
                                                                >
                                                                    <FiEdit2 size={15} />
                                                                    Edit
                                                                </button>
                                                            )}
                                                        </div>
                                                    )}
                                            </td>
                                        </tr>
                                    )
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default VehicleList;