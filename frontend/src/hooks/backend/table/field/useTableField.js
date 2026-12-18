import { useState, useCallback, useRef } from 'react';
import { useCore } from '@/hooks/backend/core/useCore';
import { useFlash } from '@/context/FlashContext';
import { callApi } from '@/lib/api';

const BASE_URL = '/table-fields';
const LIST_URL = '/table-fields/list';

const BLANK_FORM = {
  table_name:      '',
  field_name:      '',
  field_label:     '',
  data_type:       'STRING',
  is_configurable: 1,
  is_active:       1,
  options:         [],
  ref_code:        '',
};

export function useTableField({ defaultSortBy = 'field_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl:      LIST_URL,
    resourceUrl:  BASE_URL,
    formId:       'table_field_form',
    routeName:    'table_field',
    defaultSortBy,
    defaultSortDir,
  });
  const { showFlash } = useFlash();

  const [tableOptions, setTableOptions] = useState([]);
  const [columnOptions, setColumnOptions] = useState([]);
  const [columnsLoading, setColumnsLoading] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [submitting,    setSubmitting]    = useState(false);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const applyOptions = (data) => {
    if (data?.tableOptions) setTableOptions(data.tableOptions);
  };

  const fetchColumns = useCallback(async (tableName) => {
    if (!tableName) {
      setColumnOptions([]);
      return;
    }
    try {
      setColumnsLoading(true);
      const res = await callApi(`${BASE_URL}/columns?table_name=${tableName}`);
      if (res.data?.columnOptions) {
        setColumnOptions(res.data.columnOptions);
      }
    } catch (err) {
      showFlash('error', err.message || 'Failed to fetch columns.');
    } finally {
      setColumnsLoading(false);
    }
  }, [showFlash]);

  const fetchFormOptions = useCallback(async () => {
    try {
      core.setLoading(true);
      core.setFormData(BLANK_FORM);
      setColumnOptions([]);
      const res = await callApi(`${BASE_URL}/options`);
      applyOptions(res.data);
    } catch (err) {
      showFlash('error', err.message);
    } finally {
      core.setLoading(false);
    }
  }, [showFlash]);

  const fetchTableField = useCallback(async (encryptedFieldId) => {
    try {
      core.setError('');
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/edit?fid=${encryptedFieldId}&tab=field_info`);
      const { field, tableOptions: tOpts } = res.data;
      applyOptions({ tableOptions: tOpts });

      core.setFormData({
        table_name:      field.table_name      || '',
        field_name:      field.field_name      || '',
        field_label:     field.field_label     || '',
        data_type:       field.data_type       || 'STRING',
        is_configurable: field.is_configurable ?? 1,
        is_active:       field.is_active       ?? 1,
        options:         null,
        ref_code:        field.ref_code        || '',
      });

      if (field.table_name) {
        await fetchColumns(field.table_name);
      }
    } catch (err) {
      showFlash('error', err.message || 'Something went wrong.');
    } finally {
      core.setLoading(false);
    }
  }, [showFlash, fetchColumns]);

  const fetchTableFieldOptions = useCallback(async (encryptedFieldId) => {
    if (!encryptedFieldId) return;
    try {
      setOptionsLoading(true);
      const res = await callApi(`${BASE_URL}/edit?fid=${encryptedFieldId}&tab=field_options`);
      const { options = [] } = res.data;

      const formattedOptions = options.map(opt => ({
        ...opt,
        metadata_json: opt.metadata_json ? JSON.stringify(opt.metadata_json) : '',
      }));

      core.setFormData(prev => ({
        ...prev,
        options: formattedOptions,
      }));
    } catch (err) {
      showFlash('error', err.message || 'Failed to fetch options.');
    } finally {
      setOptionsLoading(false);
    }
  }, [showFlash, core.setFormData]);

  const fetchInitialData = useCallback(async () => {
    return await core.fetchInitialData();
  }, [core.fetchInitialData]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (formData.field_name?.trim()) {
      if (!/^[a-z0-9_]+$/.test(formData.field_name.trim())) {
        errs.field_name = 'Field name must be lowercase letters, numbers or underscores.';
      }
    }
    if (!formData.ref_code?.trim()) {
      errs.ref_code = 'Reference code is required.';
    } else if (!/^[a-z0-9_]+$/.test(formData.ref_code.trim())) {
      errs.ref_code = 'Reference code must contain only lowercase letters, numbers or underscores.';
    }
    if (!formData.field_label?.trim())
      errs.field_label = 'Field label is required.';
    if (!formData.data_type)
      errs.data_type = 'Data type is required.';

    // Validate options if configurable and options have been loaded/initialized
    if (formData.is_configurable === 1 && formData.options !== null) {
      const opts = formData.options || [];
      if (opts.length === 0) {
        errs.options = 'At least one option is required when configurable is enabled.';
      } else {
        const hasDuplicateVal = opts.some((opt, idx) =>
          opts.some((other, oIdx) => oIdx !== idx && other.option_value?.trim() === opt.option_value?.trim())
        );
        if (hasDuplicateVal) {
          errs.options = 'Option values must be unique.';
        }

        const missingFields = opts.some(opt => !opt.option_label?.trim() || !opt.option_value?.trim());
        if (missingFields) {
          errs.options = 'All options must have both a label and a value.';
        }

        const defaultsCount = opts.filter(opt => parseInt(opt.is_default) === 1).length;
        if (defaultsCount > 1) {
          errs.options = 'Only one option can be marked as default.';
        }

        // Validate metadata JSON format
        const badJson = opts.some(opt => {
          if (!opt.metadata_json?.trim()) return false;
          try {
            JSON.parse(opt.metadata_json);
            return false;
          } catch (e) {
            return true;
          }
        });
        if (badJson) {
          errs.options = 'One or more options has an invalid JSON format in metadata.';
        }
      }
    }

    core.setFormErrors(errs);
    const hasErrors = Object.keys(errs).length > 0;
    if (hasErrors) {
      const errorMessages = [];
      if (errs.field_name) errorMessages.push(errs.field_name);
      if (errs.ref_code) errorMessages.push(errs.ref_code);
      if (errs.field_label) errorMessages.push(errs.field_label);
      if (errs.data_type) errorMessages.push(errs.data_type);
      if (errs.options) errorMessages.push(errs.options);

      showFlash('error', errorMessages.join(' '));
    }
    return !hasErrors;
  }, [core.setFormErrors, showFlash]);

  const createTableField = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const payload = {
        table_name:      formData.table_name || null,
        field_name:      formData.field_name?.trim() || null,
        field_label:     formData.field_label.trim(),
        data_type:       formData.data_type,
        is_configurable: formData.is_configurable,
        is_active:       formData.is_active,
        ref_code:        formData.ref_code?.trim() || null,
      };
      if (formData.is_configurable === 1) {
        if (formData.options !== null) {
          payload.options = formData.options;
        }
      } else {
        payload.options = [];
      }
      const res = await callApi(BASE_URL, { method: 'POST', body: payload });
      showFlash('success', res.message || 'Table Field created successfully.');
      onSuccess?.(res);
    } catch (err) {
      showFlash('error', err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash]);

  const updateTableField = useCallback(async (e, encryptedFieldId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const payload = {
        table_name:      formData.table_name || null,
        field_name:      formData.field_name?.trim() || null,
        field_label:     formData.field_label.trim(),
        data_type:       formData.data_type,
        is_configurable: formData.is_configurable,
        is_active:       formData.is_active,
        ref_code:        formData.ref_code?.trim() || null,
      };
      if (formData.is_configurable === 1) {
        if (formData.options !== null) {
          payload.options = formData.options;
        }
      } else {
        payload.options = [];
      }
      const res = await callApi(`${BASE_URL}/edit?fid=${encryptedFieldId}`, { method: 'PUT', body: payload });
      showFlash('success', res.message || 'Table Field updated successfully.');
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
    fetchTableField,
    fetchTableFieldOptions,
    fetchColumns,
    submitting,
    tableOptions,
    columnOptions,
    columnsLoading,
    optionsLoading,
    createTableField,
    updateTableField,
  };
}
