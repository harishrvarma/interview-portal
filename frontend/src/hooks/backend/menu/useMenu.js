import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";
import { encryptValue } from "@/utils/crypto";

const BASE_URL = "/menus";
const LIST_URL = "/menus/list";

export function useMenu({ defaultSortBy = 'path_ids', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({ baseUrl: LIST_URL, resourceUrl: BASE_URL, formId: "menu_form", routeName: "menus", defaultSortBy, defaultSortDir });
  const { showFlash } = useFlash();
  const [menuDetail, setMenuDetail] = useState(null);
  const [parentOptions, setParentOptions] = useState([]);
  const [typeOptions, setTypeOptions] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [currentMenu, setCurrentMenu] = useState(null);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async (defaultParentId) => {
    try {
      const res = await callApi(`${BASE_URL}/options`);
      if (res.data?.parentOptions) setParentOptions(res.data.parentOptions);
      if (res.data?.typeOptions)   setTypeOptions(res.data.typeOptions);
      if (res.data?.statusOptions) setStatusOptions(res.data.statusOptions);
      setCurrentMenu(null);

      core.setFormData({
        parent_id: defaultParentId ? String(defaultParentId) : "",
        title: "",
        menu_type: "LINK",
        route_path: "",
        icon_class: "",
        position: "0.00",
        is_active: "1",
      });
    } catch (err) {
      showFlash("error", err.message);
    }
  }, [showFlash]);

  const fetchMenu = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const menu = res.data;
      setMenuDetail(menu);
      setCurrentMenu(menu);

      const optRes = await callApi(`${BASE_URL}/options`);
      setParentOptions(optRes.data?.parentOptions || []);
      setTypeOptions(optRes.data?.typeOptions || []);
      setStatusOptions(optRes.data?.statusOptions || []);

      core.setFormData({
        parent_id:  menu.parent_id != null ? String(menu.parent_id) : "",
        title:      menu.title || "",
        menu_type:  menu.menu_type || "LINK",
        route_path: menu.route_path || "",
        icon_class: (menu.icon_class === "0" || menu.icon_class === 0 || menu.icon_class === "0.00" || !menu.icon_class) ? "" : String(menu.icon_class),
        position:   menu.position != null ? String(menu.position) : "0.00",
        is_active:  menu.is_active != null ? String(menu.is_active) : "1",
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
    if (res?.data?.typeOptions)   setTypeOptions(res.data.typeOptions);
    if (res?.data?.statusOptions) setStatusOptions(res.data.statusOptions);
  }, [core.fetchInitialData]);

  const validateForm = useCallback((formData) => {
    const errs = {};

    if (!formData.title?.trim()) {
      errs.title = "Title is required.";
    }

    if (!formData.menu_type) {
      errs.menu_type = "Menu type is required.";
    }

    if (formData.menu_type === 'LINK' && !formData.route_path?.trim()) {
      errs.route_path = "Route path is required for LINK menus.";
    }

    if (formData.is_active === "" || formData.is_active == null) {
      errs.is_active = "Status is required.";
    }

    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core.setFormErrors]);

  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    if (name === "menu_type" && String(value).toUpperCase() === "FOLDER") {
      core.setFormData((prev) => ({
        ...prev,
        menu_type: value,
        route_path: "",
      }));
      core.setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.route_path;
        return copy;
      });
    } else {
      core.handleInputChange(e);
    }
  }, [core]);

  const createMenu = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    const isFolder = String(formData.menu_type).toUpperCase() === "FOLDER";
    const finalFormData = isFolder ? { ...formData, route_path: "" } : formData;
    if (!validateForm(finalFormData)) return;
    try {
      setSubmitting(true);
      const body = {
        ...finalFormData,
        position: finalFormData.position ? parseFloat(finalFormData.position) : 0,
        route_path: isFolder ? "" : (finalFormData.route_path || ""),
      };
      const res = await callApi(BASE_URL, { method: "POST", body });
      showFlash("success", res.message || "Menu created successfully.");
      onSuccess?.(res);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash]);

  const updateMenu = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    const isFolder = String(formData.menu_type).toUpperCase() === "FOLDER";
    const finalFormData = isFolder ? { ...formData, route_path: "" } : formData;
    if (!validateForm(finalFormData)) return;
    try {
      setSubmitting(true);
      const body = {
        ...finalFormData,
        position: finalFormData.position ? parseFloat(finalFormData.position) : 0,
        route_path: isFolder ? "" : (finalFormData.route_path || ""),
      };
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body });
      showFlash("success", res.message || "Menu updated successfully.");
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

  return {
    ...core,
    fetchInitialData,
    fetchFormOptions,
    submitting,
    menuDetail,
    parentOptions,
    typeOptions,
    statusOptions,
    currentMenu,
    fetchMenu,
    validateForm,
    createMenu,
    updateMenu,
    updateStatus,
  };
}
