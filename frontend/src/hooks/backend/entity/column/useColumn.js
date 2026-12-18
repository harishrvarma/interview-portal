import { useState, useCallback, useRef } from 'react';
import { useCore } from '@/hooks/backend/core/useCore';
import { useFlash } from '@/context/FlashContext';
import { callApi } from '@/lib/api';
import { encryptValue } from '@/utils/crypto';

const BASE_URL = '/columns';
const LIST_URL = '/columns/list';

const BLANK_FORM = {
  code: '',
  name: '',
  description: '',
  group_id: '',
  filter_component: '',
  entity_id: '',
  is_default_checked: 1,
  is_enabled: 1,
  is_static: 1,
  is_sortable: 1,
  is_filtrable: 1,
  position: '0.00',
  alignment: 'Left',
  ref_code: '',
};

export function useColumn({ defaultSortBy = 'column_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: 'column_form',
    routeName: 'column',
    defaultSortBy,
    defaultSortDir,
  });
  const { showFlash } = useFlash();

  const [groupOptions, setGroupOptions] = useState([]);
  const [entityOptions, setEntityOptions] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const applyOptions = (data) => {
    if (data?.groupOptions) setGroupOptions(data.groupOptions);
    if (data?.entityOptions) setEntityOptions(data.entityOptions);
  };

  const fetchFormOptions = useCallback(async (entityId = null) => {
    try {
      core.setLoading(true);
      core.setFormData({
        ...BLANK_FORM,
        entity_id: entityId ? String(entityId) : '',
      });
      const eid = entityId ? `?eid=${encryptValue(String(entityId))}` : '';
      const res = await callApi(`${BASE_URL}/options${eid}`);
      applyOptions(res.data);
    } catch (err) {
      showFlash('error', err.message);
    } finally {
      core.setLoading(false);
    }
  }, [showFlash]);

  // Re-fetch only groups when entity selection changes in the form
  const fetchGroupOptions = useCallback(async (entityId) => {
    if (!entityId) return;
    try {
      const res = await callApi(`${BASE_URL}/options?eid=${encryptValue(String(entityId))}`);
      if (res.data?.groupOptions) setGroupOptions(res.data.groupOptions);
    } catch (err) {
      showFlash('error', err.message);
    }
  }, [showFlash]);

  const fetchColumn = useCallback(async (encryptedColumnId) => {
    try {
      core.setError('');
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/edit?cid=${encryptedColumnId}`);
      const { column, groupOptions: gOpts, entityOptions: eOpts } = res.data;
      applyOptions({ groupOptions: gOpts, entityOptions: eOpts });
      core.setFormData({
        code: column.code || '',
        name: column.name || '',
        description: column.description || '',
        group_id: column.group_id != null ? String(column.group_id) : '',
        filter_component: column.filter_component || '',
        entity_id: column.entity_id != null ? String(column.entity_id) : '',
        is_default_checked: column.is_default_checked ?? 1,
        is_enabled: column.is_enabled ?? 1,
        is_static: column.is_static ?? 1,
        is_sortable: column.is_sortable ?? 1,
        is_filtrable: column.is_filtrable ?? 1,
        position: column.position != null ? String(column.position) : '0.00',
        alignment: column.alignment || 'Left',
        ref_code: column.ref_code || '',
      });
    } catch (err) {
      showFlash('error', err.message || 'Something went wrong.');
    } finally {
      core.setLoading(false);
    }
  }, [showFlash]);

  const fetchInitialData = useCallback(async () => {
    return await core.fetchInitialData();
  }, [core.fetchInitialData]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.code?.trim())
      errs.code = 'Column code is required.';
    else if (!/^[a-z0-9_]+$/.test(formData.code.trim()))
      errs.code = 'Column code must be lowercase letters, numbers or underscores.';
    if (!formData.name?.trim())
      errs.name = 'Column name is required.';
    if (!formData.group_id)
      errs.group_id = 'Group is required.';
    if (!formData.entity_id)
      errs.entity_id = 'Entity is required.';
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core.setFormErrors]);

  const createColumn = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const payload = {
        entity_id: parseInt(formData.entity_id),
        code: formData.code.trim(),
        name: formData.name.trim(),
        description: formData.description || null,
        group_id: formData.group_id,
        filter_component: formData.filter_component || null,
        is_default_checked: (formData.is_default_checked === true || formData.is_default_checked === 1) ? 1 : 0,
        is_enabled: (formData.is_enabled === true || formData.is_enabled === 1) ? 1 : 0,
        is_static: (formData.is_static === true || formData.is_static === 1) ? 1 : 0,
        is_sortable: (formData.is_sortable === true || formData.is_sortable === 1) ? 1 : 0,
        is_filtrable: (formData.is_filtrable === true || formData.is_filtrable === 1) ? 1 : 0,
        position: formData.position,
        alignment: formData.alignment || 'Left',
        ref_code: formData.ref_code || null,
      };
      const res = await callApi(BASE_URL, { method: 'POST', body: payload });
      showFlash('success', res.message || 'Column created successfully.');
      onSuccess?.(res);
    } catch (err) {
      showFlash('error', err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash]);

  const updateColumn = useCallback(async (e, encryptedColumnId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const payload = {
        entity_id: parseInt(formData.entity_id),
        code: formData.code.trim(),
        name: formData.name.trim(),
        description: formData.description || null,
        group_id: formData.group_id,
        filter_component: formData.filter_component || null,
        is_default_checked: (formData.is_default_checked === true || formData.is_default_checked === 1) ? 1 : 0,
        is_enabled: (formData.is_enabled === true || formData.is_enabled === 1) ? 1 : 0,
        is_static: (formData.is_static === true || formData.is_static === 1) ? 1 : 0,
        is_sortable: (formData.is_sortable === true || formData.is_sortable === 1) ? 1 : 0,
        is_filtrable: (formData.is_filtrable === true || formData.is_filtrable === 1) ? 1 : 0,
        position: formData.position,
        alignment: formData.alignment || 'Left',
      };
      const res = await callApi(`${BASE_URL}/edit?cid=${encryptedColumnId}`, { method: 'PUT', body: payload });
      showFlash('success', res.message || 'Column updated successfully.');
      onSuccess?.(res);
    } catch (err) {
      showFlash('error', err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash]);

  return {
    ...core,
    fetchInitialData,
    fetchFormOptions,
    fetchColumn,
    submitting,
    groupOptions,
    entityOptions,
    fetchGroupOptions,
    createColumn,
    updateColumn,
  };
}
