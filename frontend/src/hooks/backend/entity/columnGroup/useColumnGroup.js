import { useState, useCallback, useRef } from 'react';
import { useCore } from '@/hooks/backend/core/useCore';
import { useFlash } from '@/context/FlashContext';
import { callApi } from '@/lib/api';

const BASE_URL = '/column-groups';
const LIST_URL = '/column-groups/list';

const BLANK_FORM = {
  entity_id: '',
  group_name: '',
  group_code: '',
  position: '0.00',
  border_color: '',
  bg_color: '',
};

export function useColumnGroup({ defaultSortBy = 'group_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: 'column_group_form',
    routeName: 'column_group',
    defaultSortBy,
    defaultSortDir,
  });
  const { showFlash } = useFlash();

  const [entityOptions, setEntityOptions] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async (entityId = null) => {
    try {
      core.setLoading(true);
      core.setFormData({
        ...BLANK_FORM,
        entity_id: entityId ? String(entityId) : '',
      });
      const res = await callApi(`${BASE_URL}/options`);
      if (res.data?.entityOptions) setEntityOptions(res.data.entityOptions);
    } catch (err) {
      showFlash('error', err.message);
    } finally {
      core.setLoading(false);
    }
  }, [showFlash]);

  const fetchGroup = useCallback(async (encryptedGroupId) => {
    try {
      core.setError('');
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/edit?gid=${encryptedGroupId}`);
      const { group, entityOptions: eOpts } = res.data;
      if (eOpts) setEntityOptions(eOpts);
      core.setFormData({
        entity_id: group.entity_id != null ? String(group.entity_id) : '',
        group_name: group.group_name || '',
        group_code: group.group_code || '',
        position: group.position != null ? String(group.position) : '0.00',
        border_color: group.border_color || '',
        bg_color: group.bg_color || '',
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
    if (!formData.entity_id)
      errs.entity_id = 'Entity is required.';
    if (!formData.group_name?.trim())
      errs.group_name = 'Group name is required.';
    if (!formData.group_code?.trim())
      errs.group_code = 'Group code is required.';
    else if (!/^[a-z0-9_]+$/.test(formData.group_code.trim()))
      errs.group_code = 'Group code must contain only lowercase letters, numbers or underscores.';
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core.setFormErrors]);

  const createGroup = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const payload = {
        entity_id: parseInt(formData.entity_id),
        group_code: formData.group_code.trim(),
        group_name: formData.group_name.trim(),
        position: parseFloat(formData.position) || 0.00,
        border_color: formData.border_color?.trim() || null,
        bg_color: formData.bg_color?.trim() || null,
      };
      const res = await callApi(BASE_URL, { method: 'POST', body: payload });
      showFlash('success', res.message || 'Column group created successfully.');
      onSuccess?.(res);
    } catch (err) {
      showFlash('error', err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash]);

  const updateGroup = useCallback(async (e, encryptedGroupId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const payload = {
        entity_id: parseInt(formData.entity_id),
        group_code: formData.group_code.trim(),
        group_name: formData.group_name.trim(),
        position: parseFloat(formData.position) || 0.00,
        border_color: formData.border_color?.trim() || null,
        bg_color: formData.bg_color?.trim() || null,
      };
      const res = await callApi(`${BASE_URL}/edit?gid=${encryptedGroupId}`, { method: 'PUT', body: payload });
      showFlash('success', res.message || 'Column group updated successfully.');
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
    fetchGroup,
    submitting,
    entityOptions,
    createGroup,
    updateGroup,
  };
}
