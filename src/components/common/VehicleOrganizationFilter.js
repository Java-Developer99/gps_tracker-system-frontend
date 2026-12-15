
const STORAGE_KEY = "syncfleet_vehicle_organization_filter";

export const EMPTY_ORGANIZATION_FILTER = {
    dealerId: "",
    subDealerId: "",
    companyId: "",
    branchId: "",
};

export const getVehicleOrganizationFilter = () => {
    try {
        const saved = sessionStorage.getItem(STORAGE_KEY);

        if (!saved) {
            return { ...EMPTY_ORGANIZATION_FILTER };
        }

        const parsed = JSON.parse(saved);

        return {
            dealerId: parsed.dealerId || "",
            subDealerId: parsed.subDealerId || "",
            companyId: parsed.companyId || "",
            branchId: parsed.branchId || "",
        };
    } catch (error) {
        console.error("Unable to restore vehicle organization filter:", error);
        return { ...EMPTY_ORGANIZATION_FILTER };
    }
};

export const saveVehicleOrganizationFilter = (filter) => {
    try {
        sessionStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                dealerId: filter.dealerId || "",
                subDealerId: filter.subDealerId || "",
                companyId: filter.companyId || "",
                branchId: filter.branchId || "",
            })
        );
    } catch (error) {
        console.error("Unable to save vehicle organization filter:", error);
    }
};

export const getOrganizationId = (value) => {
    if (!value) return "";

    return String(
        typeof value === "object" ? value._id || "" : value
    );
};
