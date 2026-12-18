import { useState, useCallback, useRef } from 'react';
import { useCore } from '@/hooks/backend/core/useCore';
import { useFlash } from '@/context/FlashContext';
import { callApi } from '@/lib/api';

const BASE_URL = '/entities';
const LIST_URL = '/entities/list';

export function useEntity({ defaultSortBy = 'entity_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({ baseUrl: LIST_URL, resourceUrl: BASE_URL, formId: 'entity_form', routeName: 'entity', defaultSortBy, defaultSortDir });
  const { showFlash } = useFlash();

  const [entityDetail, setEntityDetail]   = useState(null);
  const [statusOptions, setStatusOptions] = useState([]);
  const [submitting, setSubmitting]       = useState(false);

  // ref always points to latest formData — avoids stale closure in callbacks
  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  // ── Fetch form options (create mode) ────────────────────
  const fetchFormOptions = useCallback(async () => {
    try {
      const res = await callApi(`${BASE_URL}/options`);
      if (res.data?.statusOptions) setStatusOptions(res.data.statusOptions);
    } catch (err) {
      showFlash("error", err.message);
    }
  }, [showFlash]);

  // ── Fetch single entity (edit) ────────────────────────────
  const fetchEntity = useCallback(async (encryptedId) => {
    try {
      core.setError('');
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const { entity, statusOptions } = res.data;
      setEntityDetail(entity);
      setStatusOptions(statusOptions || []);
      core.setFormData({
        entity_code:            entity.entity_code            || '',
        entity_name:            entity.entity_name            || '',
        default_sort_field:     entity.default_sort_field     || '',
        default_sort_direction: entity.default_sort_direction || 'DESC',
        status:                 entity.status != null ? String(entity.status) : '1',
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [showFlash]);

  // ── Override fetchInitialData ─────────────────────────────
  const fetchInitialData = useCallback(async () => {
    const res = await core.fetchInitialData();
    if (res?.data?.statusOptions) setStatusOptions(res.data.statusOptions);
  }, [core.fetchInitialData]);

  // ── Validation ────────────────────────────────────────────
  const validateForm = useCallback((formData) => {
    const errs = {};

    if (!formData.entity_code?.trim())
      errs.entity_code = 'Entity code is required.';
    else if (!/^[a-z0-9_]+$/.test(formData.entity_code.trim()))
      errs.entity_code = 'Entity code must be lowercase letters, numbers or underscores.';

    if (!formData.entity_name?.trim())
      errs.entity_name = 'Entity name is required.';

    if (!formData.default_sort_field?.trim())
      errs.default_sort_field = 'Default sort field is required.';

    if (!formData.default_sort_direction)
      errs.default_sort_direction = 'Default sort direction is required.';

    if (formData.status === '' || formData.status == null)
      errs.status = 'Status is required.';

    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core.setFormErrors]);

  // ── Create ────────────────────────────────────────────────
  const createEntity = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const res = await callApi(BASE_URL, { method: 'POST', body: formData });
      showFlash("success", res.message || 'Entity created successfully.');
      onSuccess?.(res);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash]);

  // ── Update ────────────────────────────────────────────────
  const updateEntity = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: 'PUT', body: formData });
      showFlash("success", res.message || 'Entity updated successfully.');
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
    entityDetail,
    statusOptions,
    fetchEntity,
    validateForm,
    createEntity,
    updateEntity,
  };
}
