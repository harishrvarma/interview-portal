import { useState, useCallback, useRef } from 'react';
import { useCore } from '@/hooks/backend/core/useCore';
import { useFlash } from '@/context/FlashContext';
import { callApi } from '@/lib/api';

const BASE_URL = '/massactions';
const LIST_URL = '/massactions/list';

const BLANK_FORM = {
  entity_id: '',
  action_code: '',
  label: '',
  api_endpoint: '',
  method: 'POST',
  selection_type: 'multiple',
  on_success: 'refresh_grid',
  on_success_config: null,
  position: '0.00',
  is_active: 1,
};

const BLANK_FIELD = {
  field_id: null,
  massaction_id: null,
  parent_field_id: null,
  parent_option_id: null,
  field_name: '',
  label: '',
  field_type: 'text',
  placeholder: '',
  is_required: 0,
  options_source: null,
  options_api: '',
  position: '0.00',
  options: [],
};

const BLANK_OPTION = {
  option_id: null,
  option_label: '',
  option_value: '',
  position: '0.00',
};

export function useMassaction({ defaultSortBy = 'massaction_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: 'massaction_form',
    routeName: 'massaction',
    defaultSortBy,
    defaultSortDir,
  });
  const { showFlash } = useFlash();

  const [entityOptions, setEntityOptions]                         = useState([]);
  const [methodOptions, setMethodOptions]                         = useState([]);
  const [selectionTypeOptions, setSelectionTypeOptions]           = useState([]);
  const [onSuccessOptions, setOnSuccessOptions]                   = useState([]);
  const [fieldTypeOptions, setFieldTypeOptions]                   = useState([]);
  const [optionsSourceOptions, setOptionsSourceOptions]           = useState([]);
  const [statusOptions, setStatusOptions]                         = useState([]);
  const [submitting, setSubmitting]                               = useState(false);
  const [fields, setFields]                                       = useState([]);
  const [activeTab, setActiveTab]                                 = useState('massaction_info');

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const applyOptions = (data) => {
    if (data?.entityOptions) setEntityOptions(data.entityOptions);
    if (data?.methodOptions) setMethodOptions(data.methodOptions);
    if (data?.selectionTypeOptions) setSelectionTypeOptions(data.selectionTypeOptions);
    if (data?.onSuccessOptions) setOnSuccessOptions(data.onSuccessOptions);
    if (data?.fieldTypeOptions) setFieldTypeOptions(data.fieldTypeOptions);
    if (data?.optionsSourceOptions) setOptionsSourceOptions(data.optionsSourceOptions);
    if (data?.statusOptions) setStatusOptions(data.statusOptions);
  };

  const fetchFormOptions = useCallback(async () => {
    try {
      core.setLoading(true);
      core.setFormData(BLANK_FORM);
      setFields([]);
      const res = await callApi(`${BASE_URL}/options`);
      applyOptions(res.data);
    } catch (err) {
      showFlash('error', err.message);
    } finally {
      core.setLoading(false);
    }
  }, [showFlash]);

  const fetchMassaction = useCallback(async (massactionId, tab = 'massaction_info') => {
    try {
      core.setError('');
      core.setLoading(true);
      const encryptedId = typeof massactionId === 'string' ? massactionId : String(massactionId);
      const res = await callApi(`${BASE_URL}/edit?id=${encryptedId}&tab=${tab}`);
      const { massaction, ...options } = res.data;
      applyOptions(options);
      core.setFormData({
        entity_id: massaction.entity_id != null ? String(massaction.entity_id) : '',
        action_code: massaction.action_code || '',
        label: massaction.label || '',
        api_endpoint: massaction.api_endpoint || '',
        method: massaction.method || 'POST',
        selection_type: massaction.selection_type || 'multiple',
        on_success: massaction.on_success || 'refresh_grid',
        on_success_config: massaction.on_success_config 
          ? (typeof massaction.on_success_config === 'object' 
              ? JSON.stringify(massaction.on_success_config, null, 2) 
              : massaction.on_success_config)
          : '',
        position: massaction.position != null ? String(massaction.position) : '0.00',
        is_active: massaction.is_active ?? 1,
      });
      const mappedFields = (massaction.fields || []).map(f => ({
        ...f,
        options_source: f.options_source || f.source_type || null,
        options_api: f.options_api || f.option_api || '',
        source_type: f.source_type || f.options_source || null,
        option_api: f.option_api || f.options_api || '',
      }));
      setFields(mappedFields);
      setActiveTab(tab);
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
    if (!formData.entity_id) errs.entity_id = 'Entity is required.';
    if (!formData.action_code?.trim()) errs.action_code = 'Action code is required.';
    else if (!/^[a-z0-9_]+$/.test(formData.action_code.trim()))
      errs.action_code = 'Action code must be lowercase letters, numbers or underscores.';
    if (!formData.label?.trim()) errs.label = 'Label is required.';
    if (!formData.api_endpoint?.trim()) errs.api_endpoint = 'API endpoint is required.';
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core.setFormErrors]);

  const validateFields = useCallback((fieldsList) => {
    const errs = {};
    fieldsList.forEach((field, idx) => {
      if (!field.field_name?.trim()) errs[`field_${idx}_name`] = 'Field name is required.';
      if (!field.label?.trim()) errs[`field_${idx}_label`] = 'Field label is required.';
      if (!field.field_type) errs[`field_${idx}_type`] = 'Field type is required.';
      
      if (['select', 'multiselect'].includes(field.field_type) && field.options_source === 'static') {
        if (!field.options || field.options.length === 0) {
          errs[`field_${idx}_options`] = 'At least one option is required for static select fields.';
        } else {
          const labels = new Set();
          const values = new Set();
          field.options.forEach((opt, optIdx) => {
            if (!opt.option_label?.trim()) errs[`field_${idx}_opt_${optIdx}_label`] = 'Option label is required.';
            if (!opt.option_value?.trim()) errs[`field_${idx}_opt_${optIdx}_value`] = 'Option value is required.';
            if (labels.has(opt.option_label)) errs[`field_${idx}_opt_${optIdx}_label_dup`] = 'Option label must be unique.';
            if (values.has(opt.option_value)) errs[`field_${idx}_opt_${optIdx}_value_dup`] = 'Option value must be unique.';
            labels.add(opt.option_label);
            values.add(opt.option_value);
          });
        }
      }
    });
    return errs;
  }, []);

  const createMassaction = useCallback(async (e, onSuccess) => {
    e?.preventDefault?.();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;

    const fieldErrs = validateFields(fields);
    if (Object.keys(fieldErrs).length > 0) {
      showFlash('error', 'Please fix field errors.');
      core.setFormErrors({ ...core.formErrors, ...fieldErrs });
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        ...formData,
        entity_id: parseInt(formData.entity_id),
        position: parseFloat(formData.position) || 0.00,
        is_active: parseInt(formData.is_active),
        fields: fields.map(f => ({
          ...f,
          source_type: f.options_source || f.source_type || null,
          options_source: f.options_source || f.source_type || null,
          option_api: f.options_api || f.option_api || null,
          options_api: f.options_api || f.option_api || null,
          position: parseFloat(f.position) || 0.00,
          is_required: parseInt(f.is_required) || 0,
          parent_field_id: f.parent_field_id ? parseInt(f.parent_field_id) : null,
          parent_option_id: f.parent_option_id ? parseInt(f.parent_option_id) : null,
          options: f.options?.map(o => ({
            ...o,
            position: parseFloat(o.position) || 0.00,
          })),
        })),
      };
      
      // Parse on_success_config if it's a JSON string
      if (payload.on_success_config) {
        try {
          payload.on_success_config = JSON.parse(payload.on_success_config);
        } catch {
          // Keep as string if not valid JSON
        }
      }
      
      const res = await callApi(BASE_URL, {
        method: 'POST',
        body: payload,
      });
      showFlash('success', res.message || 'Massaction created successfully.');
      onSuccess?.(res);
    } catch (err) {
      showFlash('error', err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, validateFields, fields, showFlash]);

  const updateMassaction = useCallback(async (encryptedId, e, onSuccess) => {
    e?.preventDefault?.();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;

    const fieldErrs = validateFields(fields);
    if (Object.keys(fieldErrs).length > 0) {
      showFlash('error', 'Please fix field errors.');
      core.setFormErrors({ ...core.formErrors, ...fieldErrs });
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        ...formData,
        entity_id: parseInt(formData.entity_id),
        position: parseFloat(formData.position) || 0.00,
        is_active: parseInt(formData.is_active),
        fields: fields.map(f => ({
          ...f,
          source_type: f.options_source || f.source_type || null,
          options_source: f.options_source || f.source_type || null,
          option_api: f.options_api || f.option_api || null,
          options_api: f.options_api || f.option_api || null,
          position: parseFloat(f.position) || 0.00,
          is_required: parseInt(f.is_required) || 0,
          parent_field_id: f.parent_field_id ? parseInt(f.parent_field_id) : null,
          parent_option_id: f.parent_option_id ? parseInt(f.parent_option_id) : null,
          options: f.options?.map(o => ({
            ...o,
            position: parseFloat(o.position) || 0.00,
          })),
        })),
      };
      
      // Parse on_success_config if it's a JSON string
      if (payload.on_success_config) {
        try {
          payload.on_success_config = JSON.parse(payload.on_success_config);
        } catch {
          // Keep as string if not valid JSON
        }
      }
      
      const res = await callApi(`${BASE_URL}/edit?id=${encryptedId}`, {
        method: 'PUT',
        body: payload,
      });
      showFlash('success', res.message || 'Massaction updated successfully.');
      onSuccess?.(res);
    } catch (err) {
      showFlash('error', err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, validateFields, fields, showFlash]);

  const addField = useCallback(() => {
    const newField = {
      ...BLANK_FIELD,
      position: String((fields.length + 1).toFixed(2)),
    };
    setFields([...fields, newField]);
  }, [fields]);

  const removeField = useCallback((idx) => {
    setFields(fields.filter((_, i) => i !== idx));
  }, [fields]);

  const updateField = useCallback((idx, updates) => {
    const updated = [...fields];
    updated[idx] = { ...updated[idx], ...updates };
    setFields(updated);
  }, [fields]);

  const addFieldOption = useCallback((fieldIdx) => {
    const updated = [...fields];
    if (!updated[fieldIdx].options) updated[fieldIdx].options = [];
    const newOpt = {
      ...BLANK_OPTION,
      position: String((updated[fieldIdx].options.length + 1).toFixed(2)),
    };
    updated[fieldIdx].options.push(newOpt);
    setFields(updated);
  }, [fields]);

  const removeFieldOption = useCallback((fieldIdx, optIdx) => {
    const updated = [...fields];
    updated[fieldIdx].options = updated[fieldIdx].options.filter((_, i) => i !== optIdx);
    setFields(updated);
  }, [fields]);

  const updateFieldOption = useCallback((fieldIdx, optIdx, updates) => {
    const updated = [...fields];
    updated[fieldIdx].options[optIdx] = { ...updated[fieldIdx].options[optIdx], ...updates };
    setFields(updated);
  }, [fields]);

  return {
    ...core,
    entityOptions,
    methodOptions,
    selectionTypeOptions,
    onSuccessOptions,
    fieldTypeOptions,
    optionsSourceOptions,
    statusOptions,
    submitting,
    fields,
    activeTab,
    setActiveTab,
    fetchFormOptions,
    fetchMassaction,
    fetchInitialData,
    validateForm,
    validateFields,
    createMassaction,
    updateMassaction,
    addField,
    removeField,
    updateField,
    addFieldOption,
    removeFieldOption,
    updateFieldOption,
  };
}
