import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";
import { encryptValue } from "@/utils/crypto";

const BASE_URL = "/admin-resources";
const LIST_URL = "/admin-resources/list";

export function useAdminResource({ defaultSortBy = 'path_ids', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({ baseUrl: LIST_URL, resourceUrl: BASE_URL, formId: "admin_resource_form", routeName: "admin-resources", defaultSortBy, defaultSortDir });
  const { showFlash } = useFlash();
  const [resourceDetail, setResourceDetail] = useState(null);
  const [parentOptions, setParentOptions] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [currentResource, setCurrentResource] = useState(null);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async (defaultParentId) => {
    try {
      const res = await callApi(`${BASE_URL}/options`);
      if (res.data?.parentOptions) setParentOptions(res.data.parentOptions);
      if (res.data?.statusOptions) setStatusOptions(res.data.statusOptions);
      setCurrentResource(null);

      core.setFormData({
        parent_resource_id: defaultParentId ? String(defaultParentId) : "",
        name: "",
        method: "",
        route: "",
        position: "0.00",
        is_active: "1",
      });
    } catch (err) {
      showFlash("error", err.message);
    }
  }, [showFlash]);

  const fetchAdminResource = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const resource = res.data;
      setResourceDetail(resource);
      setCurrentResource(resource);

      const optRes = await callApi(`${BASE_URL}/options`);
      setParentOptions(optRes.data?.parentOptions || []);
      setStatusOptions(optRes.data?.statusOptions || []);

      core.setFormData({
        parent_resource_id:  resource.parent_resource_id != null ? String(resource.parent_resource_id) : "",
        name:                resource.name || "",
        method:              resource.method || "",
        route:               resource.route || "",
        position:            resource.position != null ? String(resource.position) : "0.00",
        is_active:           resource.is_active != null ? String(resource.is_active) : "1",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [showFlash]);

  const fetchInitialData = useCallback(async () => {
    const res = await core.fetchInitialData();
    if (res?.data?.parentOptions) setParentOptions(res.data.parentOptions);
    if (res?.data?.statusOptions) setStatusOptions(res.data.statusOptions);
  }, [core.fetchInitialData]);

  const validateForm = useCallback((formData) => {
    const errs = {};

    if (!formData.name?.trim()) {
      errs.name = "Name is required.";
    }

    if (formData.is_active === "" || formData.is_active == null) {
      errs.is_active = "Status is required.";
    }

    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core.setFormErrors]);

  const createAdminResource = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        ...formData,
        position: formData.position ? parseFloat(formData.position) : 0,
        method: formData.method || '',
        route: formData.route || '',
      };
      const res = await callApi(BASE_URL, { method: "POST", body });
      showFlash("success", res.message || "Resource created successfully.");
      onSuccess?.(res);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash]);

  const updateAdminResource = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        ...formData,
        position: formData.position ? parseFloat(formData.position) : 0,
        method: formData.method || '',
        route: formData.route || '',
      };
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body });
      showFlash("success", res.message || "Resource updated successfully.");
      onSuccess?.(res);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash]);

  const updateStatus = useCallback(async (id, currentStatus) => {
    try {
      core.setLoading(true);
      const newActive = currentStatus === 1 ? 0 : 1;
      const res = await callApi(`${BASE_URL}/${encryptValue(String(id))}`, {
        method: "PUT",
        body: { is_active: newActive }
      });
      showFlash("success", res.message || "Status updated successfully.");
      await core.doFetch({
        page: core.currentPage,
        perPage: core.itemsPerPage,
        sortBy: core.orderBy,
        sortDir: core.sortOrder,
        filters: core.filterValues
      }, true);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const syncResources = useCallback(async (onSuccess) => {
    try {
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/sync`, { method: "POST" });
      showFlash("success", res.message || "Resources synchronized successfully.");
      onSuccess?.();
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  return {
    ...core,
    fetchInitialData,
    fetchFormOptions,
    submitting,
    resourceDetail,
    parentOptions,
    statusOptions,
    currentResource,
    fetchAdminResource,
    validateForm,
    createAdminResource,
    updateAdminResource,
    updateStatus,
    syncResources,
  };
}
