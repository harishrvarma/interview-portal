import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";
import { encryptValue } from "@/utils/crypto";

const BASE_URL = "/admin";
const LIST_URL = "/admin/list";

export function useAdmin({ defaultSortBy = 'id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({ baseUrl: LIST_URL, resourceUrl: BASE_URL, formId: "admin_form", routeName: "admin", defaultSortBy, defaultSortDir });
  const { showFlash } = useFlash();
  const [adminDetail, setAdminDetail] = useState(null);
  const [roles, setRoles]             = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // ref always points to latest formData — avoids stale closure in callbacks
  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  // ── Fetch form options (create mode) ───────────────────
  const fetchFormOptions = useCallback(async () => {
    try {
      const res = await callApi(`${BASE_URL}/options`);
      if (res.data?.roleOptions)   setRoles(res.data.roleOptions);
      if (res.data?.statusOptions) setStatusOptions(res.data.statusOptions);
    } catch (err) {
      showFlash("error", err.message);
    }
  }, [showFlash]);

  // ── Fetch single admin (edit mode) ───────────────────────
  const fetchAdmin = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      console.log("response from fetchAdmin:", res.data);
      const { admin, roleOptions, statusOptions } = res.data;
      setAdminDetail(admin);
      setRoles(roleOptions || []);
      setStatusOptions(statusOptions || []);
      core.setFormData({
        first_name: admin.first_name || "",
        last_name:  admin.last_name  || "",
        email:      admin.email      || "",
        role_id:    admin.role_id    != null ? String(admin.role_id) : "",
        status:     admin.status     != null ? String(admin.status)  : "1",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [showFlash]);

  // ── Override fetchInitialData to also capture roleOptions ─
  const fetchInitialData = useCallback(async () => {
    const res = await core.fetchInitialData();
    if (res?.data?.roleOptions)    setRoles(res.data.roleOptions);
    if (res?.data?.statusOptions)  setStatusOptions(res.data.statusOptions);
  }, [core.fetchInitialData]);

  // ── Validation ────────────────────────────────────────────
  const validateForm = useCallback((formData, isCreate = true) => {
    const errs = {};

    if (!formData.first_name?.trim())
      errs.first_name = "First name is required.";
    else if (!/^[A-Za-z]+$/.test(formData.first_name.trim()))
      errs.first_name = "First name must contain only letters.";
    else if (formData.first_name.trim().length < 2)
      errs.first_name = "First name must be at least 2 characters.";

    if (!formData.last_name?.trim())
      errs.last_name = "Last name is required.";
    else if (!/^[A-Za-z]+$/.test(formData.last_name.trim()))
      errs.last_name = "Last name must contain only letters.";
    else if (formData.last_name.trim().length < 2)
      errs.last_name = "Last name must be at least 2 characters.";

    if (!formData.email?.trim())
      errs.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim()))
      errs.email = "Enter a valid email address.";

    if (formData.status === "" || formData.status == null)
      errs.status = "Status is required.";

    if (isCreate) {
      if (!formData.password)
        errs.password = "Password is required.";
      else if (formData.password.length < 8)
        errs.password = "Password must be at least 8 characters.";
      else if (!/[A-Z]/.test(formData.password))
        errs.password = "Password must contain at least one uppercase letter.";
      else if (!/[a-z]/.test(formData.password))
        errs.password = "Password must contain at least one lowercase letter.";
      else if (!/[0-9]/.test(formData.password))
        errs.password = "Password must contain at least one number.";
      else if (!/[^a-zA-Z0-9]/.test(formData.password))
        errs.password = "Password must contain at least one special character.";

      if (!formData.confirm_password)
        errs.confirm_password = "Please confirm your password.";
      else if (formData.password !== formData.confirm_password)
        errs.confirm_password = "Passwords do not match.";
    }

    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core.setFormErrors]);

  // ── Create ────────────────────────────────────────────────
  const createAdmin = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData, true)) return;
    try {
      setSubmitting(true);
      const { confirm_password, ...rest } = formData;
      const body = { ...rest, password: encryptValue(rest.password) };
      const res = await callApi(BASE_URL, { method: "POST", body });
      showFlash("success", res.message || "Admin created successfully.");
      onSuccess?.(res);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash]);

  // ── Update ────────────────────────────────────────────────
  const updateAdmin = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData, false)) return;
    try {
      setSubmitting(true);
      const body = { ...formData };
      if (body.password) body.password = encryptValue(body.password);
      delete body.confirm_password;
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body });
      showFlash("success", res.message || "Admin updated successfully.");
      onSuccess?.(res);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash]);

  return {
    ...core,
    fetchInitialData,
    fetchFormOptions,
    submitting,
    adminDetail,
    roles,
    statusOptions,
    fetchAdmin,
    validateForm,
    createAdmin,
    updateAdmin,
  };
}
