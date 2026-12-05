
import api from "../api/axios";

const BASE_URL = "/api/organization-filters";

export const getDealers = async () => {
  const response = await api.get(`${BASE_URL}/dealers`);
  return response.data.data;
};

export const getSubDealers = async (dealerId) => {
  const response = await api.get(`${BASE_URL}/subdealers`, {
    params: dealerId ? { dealerId } : {},
  });
  return response.data.data;
};

export const getCompanies = async (dealerId, subDealerId) => {
  const response = await api.get(`${BASE_URL}/companies`, {
    params: {
      ...(dealerId && { dealerId }),
      ...(subDealerId && { subDealerId }),
    },
  });
  return response.data.data;
};

export const getBranches = async (dealerId, subDealerId, companyId) => {
  const response = await api.get(`${BASE_URL}/branches`, {
    params: {
      ...(dealerId && { dealerId }),
      ...(subDealerId && { subDealerId }),
      ...(companyId && { companyId }),
    },
  });
  return response.data.data;
};

export const getVehicles = async (
  dealerId,
  subDealerId,
  companyId,
  branchId
) => {
  const response = await api.get(`${BASE_URL}/vehicles`, {
    params: {
      ...(dealerId && { dealerId }),
      ...(subDealerId && { subDealerId }),
      ...(companyId && { companyId }),
      ...(branchId && { branchId }),
    },
  });
  return response.data.data;
};

export const getMyOrganizationFilters = async () => {
  const response = await api.get(`${BASE_URL}/me`);
  return response.data.data;
};
