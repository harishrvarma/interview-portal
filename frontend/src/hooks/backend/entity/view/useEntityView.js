import { useState, useCallback, useRef } from 'react';
import { useCore } from '@/hooks/backend/core/useCore';
import { useFlash } from '@/context/FlashContext';
import { callApi } from '@/lib/api';
import { encryptValue } from '@/utils/crypto';

const BASE_URL = '/entity-views';
const LIST_URL = '/entity-views/list';

const BLANK_TAB = () => ({
  tab_id:         null,
  tab_code:       '',
  label:          '',
  component_name: '',
  position:     0.00,
  is_default:     0,
  is_active:      1,
});

const BLANK_FORM = {
  entity_id:   '',
  view_code:   '',
  label:       '',
  render_mode: 'page',
  position:  '0.00',
  is_active:   '1',
  tabs:        [BLANK_TAB()],
};

export function useEntityView({ defaultSortBy = 'view_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl:      LIST_URL,
    resourceUrl:  BASE_URL,
    formId:       'entity_view_form',
    routeName:    'entity_view',
    defaultSortBy,
    defaultSortDir,
  });
  const { showFlash } = useFlash();

  const [entityOptions,     setEntityOptions]     = useState([]);
  const [renderModeOptions, setRenderModeOptions] = useState([]);
  const [statusOptions,     setStatusOptions]     = useState([]);
  const [submitting,        setSubmitting]        = useState(false);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const applyOptions = (data) => {
    if (data?.entityOptions)     setEntityOptions(data.entityOptions);
    if (data?.renderModeOptions) setRenderModeOptions(data.renderModeOptions);
    if (data?.statusOptions)     setStatusOptions(data.statusOptions);
  };

  const fetchFormOptions = useCallback(async () => {
    try {
      core.setLoading(true);
      core.setFormData(BLANK_FORM);
      const res = await callApi(`${BASE_URL}/options`);
      applyOptions(res.data);
    } catch (err) {
      showFlash('error', err.message);
    } finally {
      core.setLoading(false);
    }
  }, [showFlash]);

  // ── Apply data received from a tab fetch ──────────────────────
  // Called by EntityFormTabs via onTabData(tabCode, data) each time
  // a tab mounts and fetches its own data from the API.
  const handleTabData = useCallback((tabCode, data) => {
    if (!data) return;
    const { view } = data;

    if (view) {
      core.setFormData(prev => {
        // Only populate fields that haven't been set yet (first tab to load wins for base fields)
        const alreadyLoaded = !!prev.view_code;
        return {
          entity_id:   alreadyLoaded ? prev.entity_id   : (view.entity_id   != null ? String(view.entity_id)  : ''),
          view_code:   alreadyLoaded ? prev.view_code   : (view.view_code   || ''),
          label:       alreadyLoaded ? prev.label       : (view.label       || ''),
          render_mode: alreadyLoaded ? prev.render_mode : (view.render_mode || 'page'),
          position:  alreadyLoaded ? prev.position  : (view.position  != null ? String(view.position) : '0.00'),
          is_active:   alreadyLoaded ? prev.is_active   : (view.is_active   != null ? String(view.is_active)  : '1'),
          tabs: prev.tabs?.some(t => t.tab_id) ? prev.tabs : (view.tabs || []).map(t => ({
            tab_id:         t.tab_id,
            tab_code:       t.tab_code       || '',
            label:          t.label          || '',
            component_name: t.component_name || '',
            position:       t.position       ?? 0.00,
            is_default:     t.is_default     ?? 0,
            is_active:      t.is_active      ?? 1,
          })),
        };
      });
    }

    applyOptions(data);
  }, []);

  // ── fetchEntityView kept for backward compat (not used in edit form) ──
  const fetchEntityView = useCallback(async (encryptedId) => {
    try {
      core.setError('');
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const { view, entityOptions: eOpts, renderModeOptions: rOpts, statusOptions: sOpts } = res.data;
      applyOptions({ entityOptions: eOpts, renderModeOptions: rOpts, statusOptions: sOpts });
      core.setFormData({
        entity_id:   view.entity_id   != null ? String(view.entity_id) : '',
        view_code:   view.view_code   || '',
        label:       view.label       || '',
        render_mode: view.render_mode || 'page',
        position:  view.position  != null ? String(view.position) : '0.00',
        is_active:   view.is_active   != null ? String(view.is_active)  : '1',
        tabs: (view.tabs || []).map(t => ({
          tab_id:         t.tab_id,
          tab_code:       t.tab_code       || '',
          label:          t.label          || '',
          component_name: t.component_name || '',
          position:       t.position       ?? 0.00,
          is_default:     t.is_default     ?? 0,
          is_active:      t.is_active      ?? 1,
        })),
      });
    } catch (err) {
      showFlash('error', err.message);
    } finally {
      core.setLoading(false);
    }
  }, [showFlash]);

  // ── updateIsActive for entity_view (field is is_active, not status) ────────
  const updateIsActive = useCallback(async (id, currentValue) => {
    try {
      const res = await callApi(`${BASE_URL}/${encryptValue(String(id))}`, {
        method: 'PUT',
        body: { is_active: currentValue ? 0 : 1 },
      });
      showFlash('success', res?.message || 'Status updated successfully.');
      await core.doFetch({
        page:    core.currentPage,
        perPage: core.itemsPerPage,
        sortBy:  core.orderBy,
        sortDir: core.sortOrder,
        filters: core.filterValues,
      }, true);
    } catch (err) {
      showFlash('error', err.message);
    }
  }, [showFlash]);

  const fetchInitialData = useCallback(async () => {
    return await core.fetchInitialData();
  }, [core.fetchInitialData]);

  const addTab = useCallback(() => {
    core.setFormData(prev => ({ ...prev, tabs: [...(prev.tabs || []), BLANK_TAB()] }));
  }, []);

  const removeTab = useCallback((index) => {
    core.setFormData(prev => ({ ...prev, tabs: (prev.tabs || []).filter((_, i) => i !== index) }));
    core.setFormErrors(prev => {
      const errs = { ...prev };
      delete errs[`tabs.${index}`];
      return errs;
    });
  }, []);

  const handleTabChange = useCallback((index, field, value) => {
    core.setFormData(prev => {
      const tabs = [...(prev.tabs || [])];
      // When setting is_default, clear it on all other tabs first
      if (field === 'is_default' && value) {
        tabs.forEach((t, i) => { tabs[i] = { ...t, is_default: i === index ? 1 : 0 }; });
      } else {
        tabs[index] = { ...tabs[index], [field]: value };
      }
      return { ...prev, tabs };
    });
    core.setFormErrors(prev => {
      const errs = { ...prev };
      delete errs[`tabs.${index}.${field}`];
      return errs;
    });
  }, []);

  const validateForm = useCallback((formData) => {
    const errs = {};

    if (!formData.entity_id)
      errs.entity_id = 'Entity is required.';

    if (!formData.view_code?.trim())
      errs.view_code = 'View code is required.';
    else if (!/^[a-z0-9_]+$/.test(formData.view_code.trim()))
      errs.view_code = 'View code must be lowercase letters, numbers or underscores.';

    if (!formData.label?.trim())
      errs.label = 'Label is required.';

    if (!formData.render_mode)
      errs.render_mode = 'Render mode is required.';

    const tabs = formData.tabs || [];
    if (!tabs.length)
      errs.tabs = 'At least one tab is required.';

    tabs.forEach((tab, i) => {
      if (!tab.tab_code?.trim())
        errs[`tabs.${i}.tab_code`] = 'Tab code is required.';
      else if (!/^[a-z0-9_]+$/.test(tab.tab_code.trim()))
        errs[`tabs.${i}.tab_code`] = 'Tab code must be lowercase letters, numbers or underscores.';
      if (!tab.label?.trim())
        errs[`tabs.${i}.label`] = 'Tab label is required.';
    });

    const codes = tabs.map(t => t.tab_code?.trim()).filter(Boolean);
    codes.forEach((code, i) => {
      if (codes.indexOf(code) !== i)
        errs[`tabs.${i}.tab_code`] = 'Tab code must be unique within this view.';
    });

    core.setFormErrors(errs);
    const hasErrors = Object.keys(errs).length > 0;
    if (hasErrors) {
      const errorMessages = [];
      if (errs.entity_id) errorMessages.push(errs.entity_id);
      if (errs.view_code) errorMessages.push(errs.view_code);
      if (errs.label) errorMessages.push(errs.label);
      if (errs.render_mode) errorMessages.push(errs.render_mode);
      if (errs.tabs) errorMessages.push(errs.tabs);

      let hasTabFieldsError = false;
      Object.keys(errs).forEach(k => {
        if (k.startsWith('tabs.')) hasTabFieldsError = true;
      });
      if (hasTabFieldsError) {
        errorMessages.push('Some tabs have missing or invalid required fields (Tab Code / Tab Label).');
      }

      showFlash('error', errorMessages.join(' '));
    }
    return !hasErrors;
  }, [core.setFormErrors, showFlash]);

  const createEntityView = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const res = await callApi(BASE_URL, { method: 'POST', body: _buildPayload(formData) });
      showFlash('success', res.message || 'Entity view created successfully.');
      onSuccess?.(res);
    } catch (err) {
      showFlash('error', err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash]);

  const updateEntityView = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: 'PUT', body: _buildPayload(formData) });
      showFlash('success', res.message || 'Entity view updated successfully.');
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
    fetchEntityView,
    handleTabData,
    submitting,
    entityOptions,
    renderModeOptions,
    statusOptions,
    addTab,
    removeTab,
    handleTabChange,
    createEntityView,
    updateEntityView,
    updateIsActive,
    doFetch: core.doFetch,
  };
}

function _buildPayload(formData) {
  return {
    entity_id:   parseInt(formData.entity_id),
    view_code:   formData.view_code.trim(),
    label:       formData.label.trim(),
    render_mode: formData.render_mode,
    position:  parseFloat(formData.position) || 0.00,
    is_active:   parseInt(formData.is_active),
    tabs: (formData.tabs || []).map(t => ({
      ...(t.tab_id ? { tab_id: t.tab_id } : {}),
      tab_code:       t.tab_code.trim(),
      label:          t.label.trim(),
      component_name: t.component_name || null,
      position:     parseFloat(t.position) || 0.00,
      is_default:     t.is_default ? 1 : 0,
      is_active:      t.is_active  ? 1 : 0,
    })),
  };
}
