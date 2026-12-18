import { useState, useCallback, useMemo, useEffect } from "react";
import { callApi } from "@/lib/api";
import { useFlash } from "@/context/FlashContext";
import { encryptValue } from "@/utils/crypto";

export function useConfig() {
  const { showFlash: globalShowFlash } = useFlash();
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showActionIconsState, setShowActionIconsState] = useState(true);
  
  // Selection states
  const [selectedFolderId, setSelectedFolderId] = useState(null);
  const [selectedLinkId, setSelectedLinkId] = useState(null);
  const [selectedSectionId, setSelectedSectionId] = useState(null);
  const [selectedFieldId, setSelectedFieldId] = useState(null);
  
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [expandedSections, setExpandedSections] = useState(new Set());

  // Workspace Field values state
  const [fieldValues, setFieldValues] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});

  // Config Form Drawer state (Create & Edit)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editConfigId, setEditConfigId] = useState(null);
  const [formData, setFormData] = useState({
    config_key: "",
    label: "",
    config_type: "FOLDER",
    icon: "",
    parent_id: "",
    description: "",
    position: "1.0"
  });
  const [formErrors, setFormErrors] = useState({});

  // Field Drawer state
  const [fieldDrawerOpen, setFieldDrawerOpen] = useState(false);
  const [isFieldEditMode, setIsFieldEditMode] = useState(false);
  const [editFieldId, setEditFieldId] = useState(null);
  const [fieldFormData, setFieldFormData] = useState({
    config_key: "",
    label: "",
    description: "",
    input_type: "TEXT",
    is_required: 0,
    position: "1.0",
    default_value: "",
    options: []
  });
  const [fieldFormErrors, setFieldFormErrors] = useState({});

  // Fetch configs (initially loads folders and links only)
  const fetchConfigs = useCallback(async (activeLinkId = null) => {
    try {
      setLoading(true);
      const res = await callApi("/configs");
      const baseTree = res.data?.tree || (Array.isArray(res.data) ? res.data : []);
      if (res.data?.showActionIcons !== undefined) {
        setShowActionIconsState(Boolean(res.data.showActionIcons));
      }

      const targetLinkId = activeLinkId || selectedLinkId;
      if (targetLinkId) {
        const encryptedLinkId = encryptValue(String(targetLinkId));
        const secRes = await callApi(`/configs/${encryptedLinkId}/sections`);
        const sections = secRes.data || [];

        if (sections && sections.length > 0) {
          setExpandedSections(new Set([sections[0].config_id]));
        }

        const updatedTree = baseTree.map(folder => {
          if (folder.children) {
            return {
              ...folder,
              children: folder.children.map(link => {
                if (link.config_id === targetLinkId) {
                  return { ...link, children: sections };
                }
                return link;
              })
            };
          }
          return folder;
        });
        setConfigs(updatedTree);
      } else {
        setConfigs(baseTree);
      }
    } catch (err) {
      globalShowFlash("error", err.message || "Failed to load configurations.");
    } finally {
      setLoading(false);
    }
  }, [selectedLinkId, globalShowFlash, setExpandedSections]);

  // Expand / collapse folder
  const toggleFolder = useCallback((folderId) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  }, []);

  // Expand / collapse section
  const toggleSection = useCallback((sectionId) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  }, []);

  // Select folder
  const selectFolder = useCallback((folderId) => {
    setSelectedFolderId(folderId);
    setSelectedLinkId(null);
    setSelectedSectionId(null);
    setSelectedFieldId(null);
  }, []);

  // Select link (lazy loads sections and fields if not loaded yet)
  const selectLink = useCallback(async (linkId, parentFolderId) => {
    setSelectedLinkId(linkId);
    setSelectedFolderId(parentFolderId);
    setSelectedSectionId(null);
    setSelectedFieldId(null);

    // Locate the link inside configs state
    let isLoaded = false;
    let targetLink = null;
    
    for (const folder of configs) {
      if (folder.children) {
        const link = folder.children.find(c => c.config_id === linkId);
        if (link) {
          targetLink = link;
          if (link.children && link.children.length > 0) {
            isLoaded = true;
          }
          break;
        }
      }
    }

    if (isLoaded && targetLink && targetLink.children && targetLink.children.length > 0) {
      setExpandedSections(new Set([targetLink.children[0].config_id]));
    }

    if (!isLoaded && targetLink) {
      try {
        setLoading(true);
        const encryptedLinkId = encryptValue(String(linkId));
        const res = await callApi(`/configs/${encryptedLinkId}/sections`);
        const sections = res.data || [];

        if (sections && sections.length > 0) {
          setExpandedSections(new Set([sections[0].config_id]));
        }

        // Attach sections to the target link inside configs state tree
        setConfigs(prevConfigs => {
          return prevConfigs.map(folder => {
            if (folder.children) {
              return {
                ...folder,
                children: folder.children.map(link => {
                  if (link.config_id === linkId) {
                    return {
                      ...link,
                      children: sections
                    };
                  }
                  return link;
                })
              };
            }
            return folder;
          });
        });
      } catch (err) {
        globalShowFlash("error", err.message || "Failed to load sections.");
      } finally {
        setLoading(false);
      }
    }
  }, [configs, globalShowFlash, setExpandedSections]);

  const selectSection = useCallback((sectionId) => {
    setSelectedSectionId(sectionId);
    setSelectedFieldId(null);
  }, []);

  const selectField = useCallback((fieldId) => {
    setSelectedFieldId(fieldId);
  }, []);

  // Reset selections
  const resetSelections = useCallback(() => {
    setSelectedFolderId(null);
    setSelectedLinkId(null);
    setSelectedSectionId(null);
    setSelectedFieldId(null);
  }, []);

  // Active configuration based on selection hierarchy
  const activeConfig = useMemo(() => {
    if (selectedSectionId) {
      // Find within selectedLinkData children
      if (selectedLinkId) {
        for (const folder of configs) {
          if (folder.children) {
            const link = folder.children.find(child => child.config_id === selectedLinkId);
            if (link && link.children) {
              const sec = link.children.find(child => child.config_id === selectedSectionId);
              if (sec) return sec;
            }
          }
        }
      }
    }
    if (selectedLinkId) {
      for (const folder of configs) {
        if (folder.children) {
          const link = folder.children.find(child => child.config_id === selectedLinkId);
          if (link) return link;
        }
      }
    }
    if (selectedFolderId) {
      return configs.find(folder => folder.config_id === selectedFolderId);
    }
    return null;
  }, [configs, selectedFolderId, selectedLinkId, selectedSectionId]);

  // Derived selected link details
  const selectedLinkData = useMemo(() => {
    if (!selectedLinkId) return null;
    for (const folder of configs) {
      if (folder.children) {
        const link = folder.children.find(child => child.config_id === selectedLinkId);
        if (link) return link;
      }
    }
    return null;
  }, [configs, selectedLinkId]);

  // Active selected field
  const activeField = useMemo(() => {
    if (!selectedFieldId || !selectedLinkData) return null;
    for (const sec of (selectedLinkData.children || [])) {
      if (sec.fields) {
        const f = sec.fields.find(field => field.config_field_id === selectedFieldId);
        if (f) return f;
      }
    }
    return null;
  }, [selectedFieldId, selectedLinkData]);

  // Initialize add config form based on active selection
  const openAddConfigDrawer = useCallback((type, parentId) => {
    let initialType = type || "FOLDER";
    let initialParent = parentId ? String(parentId) : "";

    if (!type && !parentId) {
      if (selectedLinkId) {
        initialType = "SECTION";
        initialParent = String(selectedLinkId);
      } else if (selectedFolderId) {
        initialType = "LINK";
        initialParent = String(selectedFolderId);
      }
    }

    setFormData({
      config_key: "",
      label: "",
      config_type: initialType,
      icon: "",
      parent_id: initialParent,
      description: "",
      position: "1.0"
    });
    setIsEditMode(false);
    setEditConfigId(null);
    setFormErrors({});
    setDrawerOpen(true);
  }, [selectedFolderId, selectedLinkId]);

  // Initialize edit config form
  const openEditConfigDrawer = useCallback((targetConfig) => {
    const configToEdit = targetConfig || activeConfig;
    if (!configToEdit) return;
    setFormData({
      config_key: configToEdit.config_key,
      label: configToEdit.label,
      config_type: configToEdit.config_type,
      icon: configToEdit.icon || "",
      parent_id: configToEdit.parent_id ? String(configToEdit.parent_id) : "",
      description: configToEdit.description || "",
      position: String(configToEdit.position || "1.0")
    });
    setIsEditMode(true);
    setEditConfigId(configToEdit.config_id);
    setFormErrors({});
    setDrawerOpen(true);
  }, [activeConfig]);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  // Form input changes
  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  }, []);

  // Validation function for config drawer
  const validateForm = useCallback((data) => {
    const errors = {};
    if (!data.config_key?.trim()) {
      errors.config_key = "Config key is required.";
    } else if (!/^[a-zA-Z0-9_]+$/.test(data.config_key)) {
      errors.config_key = "Only letters, numbers, and underscores are allowed.";
    }

    if (!data.label?.trim()) {
      errors.label = "Label is required.";
    }

    if (data.config_type !== "FOLDER" && !data.parent_id) {
      errors.parent_id = "Parent is required for LINK and SECTION types.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, []);

  // Create or Update config
  const saveConfig = useCallback(async (e, customShowFlash) => {
    const flash = customShowFlash || globalShowFlash;
    if (e) e.preventDefault();
    if (!validateForm(formData)) {
      flash("error", "Please correct the form errors.");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        config_key: formData.config_key.trim(),
        label: formData.label.trim(),
        config_type: formData.config_type,
        icon: formData.icon?.trim() || null,
        parent_id: formData.parent_id ? parseInt(formData.parent_id) : null,
        description: formData.description?.trim() || null,
        position: formData.position ? parseFloat(formData.position) : 1.00
      };

      let res;
      if (isEditMode) {
        res = await callApi(`/configs/${encryptValue(String(editConfigId))}`, {
          method: "PUT",
          body: payload
        });
      } else {
        res = await callApi("/configs", {
          method: "POST",
          body: payload
        });
      }

      globalShowFlash("success", res.message || (isEditMode ? "Config updated successfully." : "Config created successfully."));
      setDrawerOpen(false);
      await fetchConfigs();
    } catch (err) {
      flash("error", err.message || "Failed to save config.");
    } finally {
      setSubmitting(false);
    }
  }, [formData, validateForm, isEditMode, editConfigId, globalShowFlash, fetchConfigs]);

  // Dynamic Fields layer state & actions
  const openAddFieldDrawer = useCallback(() => {
    if (!selectedSectionId) return;
    setFieldFormData({
      config_key: "",
      label: "",
      description: "",
      input_type: "TEXT",
      is_required: 0,
      position: "1.0",
      default_value: "",
      options: []
    });
    setIsFieldEditMode(false);
    setEditFieldId(null);
    setFieldFormErrors({});
    setFieldDrawerOpen(true);
  }, [selectedSectionId]);

  // Initialize edit field form drawer
  const openEditFieldDrawer = useCallback(() => {
    if (!activeField) return;
    let parsedDefaultValue = activeField.default_value || "";
    const isTextJsonType = ["TEXTAREA", "EDITOR"].includes(activeField.input_type.toUpperCase());
    if (isTextJsonType && activeField.default_value) {
      try {
        parsedDefaultValue = JSON.parse(activeField.default_value);
      } catch (e) {
        parsedDefaultValue = activeField.default_value;
      }
    }
    setFieldFormData({
      config_key: activeField.config_key,
      label: activeField.label,
      description: activeField.description || "",
      input_type: activeField.input_type.toUpperCase(),
      is_required: activeField.is_required,
      position: String(activeField.position || "1.0"),
      default_value: parsedDefaultValue,
      options: (activeField.options || []).map(opt => ({
        label: opt.label,
        value: opt.value,
        position: String(opt.position || "")
      }))
    });
    setIsFieldEditMode(true);
    setEditFieldId(activeField.config_field_id);
    setFieldFormErrors({});
    setFieldDrawerOpen(true);
  }, [activeField]);

  const closeFieldDrawer = useCallback(() => {
    setFieldDrawerOpen(false);
  }, []);

  const handleFieldInputChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setFieldFormData(prev => ({
      ...prev,
      [name]: type === "checkbox" ? (checked ? 1 : 0) : value
    }));
  }, []);

  // Options management inside add field drawer
  const addFieldOption = useCallback(() => {
    setFieldFormData(prev => ({
      ...prev,
      options: [...prev.options, { label: "", value: "", position: String(prev.options.length + 1) }]
    }));
  }, []);

  const removeFieldOption = useCallback((index) => {
    setFieldFormData(prev => ({
      ...prev,
      options: prev.options.filter((_, idx) => idx !== index)
    }));
  }, []);

  const handleOptionChange = useCallback((index, fieldName, val) => {
    setFieldFormData(prev => {
      const nextOptions = [...prev.options];
      nextOptions[index] = { ...nextOptions[index], [fieldName]: val };
      return { ...prev, options: nextOptions };
    });
  }, []);

  // Reorder options callback
  const reorderFieldOptions = useCallback((nextOptions) => {
    setFieldFormData(prev => ({
      ...prev,
      options: nextOptions
    }));
  }, []);

  // Field validation returning synchronous errors output
  const validateFieldForm = useCallback((data) => {
    const errors = {};
    if (!data.config_key?.trim()) {
      errors.config_key = "Field key is required.";
    } else if (!/^[a-zA-Z0-9_]+$/.test(data.config_key)) {
      errors.config_key = "Only alphanumeric characters and underscores are allowed.";
    }

    if (!data.label?.trim()) {
      errors.label = "Label is required.";
    }

    const type = String(data.input_type).toUpperCase();
    if (["SELECT", "MULTISELECT", "BOOLEAN"].includes(type)) {
      if (!data.options || data.options.length === 0) {
        errors.options = "At least one option is required for this input type.";
      } else {
        const optionErrors = [];
        data.options.forEach((opt, idx) => {
          const optErr = {};
          if (!opt.label?.trim()) optErr.label = "Label is required.";
          if (!opt.value?.trim()) optErr.value = "Value is required.";
          if (Object.keys(optErr).length > 0) {
            optionErrors[idx] = optErr;
          }
        });
        if (optionErrors.length > 0) {
          errors.optionItems = optionErrors;
        }
      }
    }

    setFieldFormErrors(errors);
    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  }, []);

  // Save config field (create or update)
  const saveConfigField = useCallback(async (e, customShowFlash) => {
    const flash = customShowFlash || globalShowFlash;
    if (e) e.preventDefault();
    
    const { isValid, errors } = validateFieldForm(fieldFormData);
    if (!isValid) {
      const errorTabs = [];
      if (errors.label || errors.config_key) {
        errorTabs.push("General");
      }
      if (errors.options || errors.optionItems) {
        errorTabs.push("Options");
      }
      const message = errorTabs.length > 0 
        ? `Please correct the form errors in the ${errorTabs.join(" and ")} tab${errorTabs.length > 1 ? "s" : ""}.`
        : "Please correct the form errors.";
      flash("error", message);
      return;
    }

    try {
      setSubmitting(true);
      const isOptionType = ["SELECT", "MULTISELECT", "BOOLEAN"].includes(fieldFormData.input_type.toUpperCase());
      const isTextJsonType = ["TEXTAREA", "EDITOR"].includes(fieldFormData.input_type.toUpperCase());
      
      const payload = {
        config_id: selectedSectionId || activeField?.config_id || null,
        config_key: fieldFormData.config_key.trim(),
        label: fieldFormData.label.trim(),
        description: fieldFormData.description?.trim() || null,
        input_type: fieldFormData.input_type,
        is_required: fieldFormData.is_required,
        position: parseFloat(fieldFormData.position) || 1.00,
        default_value: isTextJsonType && fieldFormData.default_value
          ? JSON.stringify(fieldFormData.default_value)
          : fieldFormData.default_value || null,
        options: isOptionType
          ? fieldFormData.options.map(opt => ({
              label: opt.label.trim(),
              value: opt.value.trim(),
              position: parseFloat(opt.position) || 1.00
            }))
          : null
      };

      let res;
      if (isFieldEditMode) {
        res = await callApi(`/config-fields/${encryptValue(String(editFieldId))}`, {
          method: "PUT",
          body: payload
        });
      } else {
        res = await callApi("/config-fields", {
          method: "POST",
          body: payload
        });
      }

      globalShowFlash("success", res.message || (isFieldEditMode ? "Field updated successfully." : "Field added successfully."));
      try {
        sessionStorage.removeItem("default_page_limit_config");
        localStorage.removeItem("default_page_limit_config");
      } catch {}
      setFieldDrawerOpen(false);
      await fetchConfigs();
    } catch (err) {
      flash("error", err.message || "Failed to save field.");
    } finally {
      setSubmitting(false);
    }
  }, [fieldFormData, selectedSectionId, isFieldEditMode, editFieldId, validateFieldForm, globalShowFlash, fetchConfigs]);

  // Derived configurations: Flat list of Folders and Links for dropdown selection
  const parentOptions = useMemo(() => {
    const options = [];
    configs.forEach(folder => {
      options.push({
        value: String(folder.config_id),
        label: folder.label,
        type: "FOLDER"
      });
      if (folder.children) {
        folder.children.forEach(link => {
          options.push({
            value: String(link.config_id),
            label: link.label,
            type: "LINK"
          });
        });
      }
    });
    return options;
  }, [configs]);

  // Filtered parent options based on selected config_type
  const filteredParentOptions = useMemo(() => {
    if (formData.config_type === "LINK") {
      return parentOptions.filter(opt => opt.type === "FOLDER");
    }
    if (formData.config_type === "SECTION") {
      return parentOptions.filter(opt => opt.type === "LINK");
    }
    return [];
  }, [parentOptions, formData.config_type]);

  // Sync selected link's fields to fieldValues state
  useEffect(() => {
    if (selectedLinkData && selectedLinkData.children) {
      const vals = {};
      selectedLinkData.children.forEach(section => {
        if (section.fields) {
          section.fields.forEach(field => {
            let loadedVal = (field.value !== null && field.value !== undefined && String(field.value).trim() !== "")
              ? field.value
              : (field.default_value ?? "");
            const isTextJsonType = ["TEXTAREA", "EDITOR"].includes(field.input_type.toUpperCase());
            if (isTextJsonType && loadedVal) {
              try {
                loadedVal = JSON.parse(loadedVal);
              } catch (e) {
                // fallback if not JSON
              }
            }
            vals[field.config_field_id] = loadedVal;
          });
        }
      });
      setFieldValues(vals);
      setFieldErrors({});
    } else {
      setFieldValues({});
      setFieldErrors({});
    }
  }, [selectedLinkData]);

  // Handle value change of dynamic fields
  const handleFieldChange = useCallback((fieldId, value, isRequired, label) => {
    setFieldValues(prev => ({
      ...prev,
      [fieldId]: value
    }));

    setFieldErrors(prev => {
      const next = { ...prev };
      if (isRequired && (value === null || value === undefined || String(value).trim() === "")) {
        next[fieldId] = `${label} is required.`;
      } else {
        delete next[fieldId];
      }
      return next;
    });
  }, []);

  // Save settings values
  const saveSettings = useCallback(async () => {
    if (!selectedLinkData) return;

    let hasErrors = false;
    const nextErrors = {};

    selectedLinkData.children.forEach(section => {
      if (section.fields) {
        section.fields.forEach(field => {
          const val = fieldValues[field.config_field_id];
          if (field.is_required === 1 && (val === null || val === undefined || String(val).trim() === "")) {
            nextErrors[field.config_field_id] = `${field.label} is required.`;
            hasErrors = true;
          }
        });
      }
    });

    if (hasErrors) {
      setFieldErrors(nextErrors);
      globalShowFlash("error", "Please fix required field errors.");
      return;
    }

    try {
      setLoading(true);
      setFieldErrors({});
      const payload = Object.keys(fieldValues).map(id => {
        const fieldId = parseInt(id);
        let rawVal = fieldValues[fieldId];
        
        // Find the field to check its input type
        let fieldInputType = "";
        if (selectedLinkData && selectedLinkData.children) {
          for (const sec of selectedLinkData.children) {
            if (sec.fields) {
              const f = sec.fields.find(field => field.config_field_id === fieldId);
              if (f) {
                fieldInputType = String(f.input_type).toUpperCase();
                break;
              }
            }
          }
        }

        if (["TEXTAREA", "EDITOR"].includes(fieldInputType)) {
          rawVal = JSON.stringify(rawVal);
        } else {
          rawVal = String(rawVal);
        }

        return {
          config_field_id: fieldId,
          value: rawVal
        };
      });

      const res = await callApi("/configs/save-settings", {
        method: "POST",
        body: { fields: payload }
      });

      globalShowFlash("success", res.message || "Settings saved successfully.");
      try {
        sessionStorage.removeItem("default_page_limit_config");
        localStorage.removeItem("default_page_limit_config");
      } catch {}
      await fetchConfigs();
    } catch (err) {
      if (err.errors) {
        setFieldErrors(err.errors);
      }
      globalShowFlash("error", err.message || "Failed to save settings.");
    } finally {
      setLoading(false);
    }
  }, [selectedLinkData, fieldValues, globalShowFlash, fetchConfigs]);

  // Path Calculators for both layer headers
  const activePathLabel = useMemo(() => {
    if (isEditMode) {
      if (!activeConfig) return "";
      if (activeConfig.config_type === "FOLDER") {
        return `${activeConfig.label}`;
      }
      if (activeConfig.config_type === "LINK") {
        const parent = configs.find(c => c.config_id === activeConfig.parent_id);
        return `${parent ? parent.label : "Folder"} > ${activeConfig.label}`;
      }
      if (activeConfig.config_type === "SECTION") {
        let parentLink = null;
        let parentFolder = null;
        for (const f of configs) {
          if (f.children) {
            const l = f.children.find(child => child.config_id === activeConfig.parent_id);
            if (l) {
              parentLink = l;
              parentFolder = f;
              break;
            }
          }
        }
        return `${parentFolder ? parentFolder.label : "Folder"} > ${parentLink ? parentLink.label : "Link"} > ${activeConfig.label}`;
      }
    } else {
      if (selectedLinkId) {
        let parentFolder = null;
        let parentLink = null;
        for (const f of configs) {
          if (f.children) {
            const l = f.children.find(child => child.config_id === selectedLinkId);
            if (l) {
              parentLink = l;
              parentFolder = f;
              break;
            }
          }
        }
        return `${parentFolder ? parentFolder.label : "Folder"} > ${parentLink ? parentLink.label : "Link"} > New Section`;
      } else if (selectedFolderId) {
        const folder = configs.find(c => c.config_id === selectedFolderId);
        return `${folder ? folder.label : "Folder"} > New Link`;
      } else {
        return "New Folder";
      }
    }
    return "";
  }, [isEditMode, activeConfig, configs, selectedFolderId, selectedLinkId]);

  const selectedSectionPathLabel = useMemo(() => {
    if (!selectedSectionId || !selectedLinkId) return "";
    let parentFolder = null;
    let parentLink = null;
    let section = null;
    for (const f of configs) {
      if (f.children) {
        const l = f.children.find(child => child.config_id === selectedLinkId);
        if (l) {
          parentLink = l;
          parentFolder = f;
          if (l.children) {
            section = l.children.find(c => c.config_id === selectedSectionId);
          }
          break;
        }
      }
    }
    return `${parentFolder ? parentFolder.label : "Folder"} > ${parentLink ? parentLink.label : "Link"} > ${section ? section.label : "Section"}`;
  }, [selectedSectionId, selectedLinkId, configs]);

  // Delete config (and its children cascade)
  const deleteConfig = useCallback(async (configId, customShowFlash) => {
    const flash = customShowFlash || globalShowFlash;
    if (!window.confirm("Are you sure you want to delete this configuration and all its child relations?")) {
      return;
    }
    try {
      setSubmitting(true);
      const encryptedId = encryptValue(String(configId));
      const res = await callApi(`/configs/${encryptedId}`, {
        method: "DELETE"
      });
      globalShowFlash("success", res.message || "Configuration deleted successfully.");
      
      // Reset selected states if they match deleted item
      if (selectedFolderId === configId) setSelectedFolderId(null);
      if (selectedLinkId === configId) setSelectedLinkId(null);
      if (selectedSectionId === configId) setSelectedSectionId(null);
      setSelectedFieldId(null);
      setDrawerOpen(false);

      // Re-fetch tree
      await fetchConfigs();
    } catch (err) {
      flash("error", err.message || "Failed to delete configuration.");
    } finally {
      setSubmitting(false);
    }
  }, [selectedFolderId, selectedLinkId, selectedSectionId, globalShowFlash, fetchConfigs]);

  // Delete config field (and its options cascade)
  const deleteConfigField = useCallback(async (fieldId, customShowFlash) => {
    const flash = customShowFlash || globalShowFlash;
    if (!window.confirm("Are you sure you want to delete this field and all its options?")) {
      return;
    }
    try {
      setSubmitting(true);
      const encryptedId = encryptValue(String(fieldId));
      const res = await callApi(`/config-fields/${encryptedId}`, {
        method: "DELETE"
      });
      globalShowFlash("success", res.message || "Field deleted successfully.");
      try {
        sessionStorage.removeItem("default_page_limit_config");
        localStorage.removeItem("default_page_limit_config");
      } catch {}
      
      if (selectedFieldId === fieldId) setSelectedFieldId(null);
      setFieldDrawerOpen(false);

      await fetchConfigs();
    } catch (err) {
      flash("error", err.message || "Failed to delete field.");
    } finally {
      setSubmitting(false);
    }
  }, [selectedFieldId, globalShowFlash, fetchConfigs]);

  const showActionIcons = useMemo(() => {
    for (const folder of configs) {
      if (folder.children) {
        for (const link of folder.children) {
          if (link.children) {
            for (const section of link.children) {
              if (section.fields) {
                const targetField = section.fields.find(f => f.config_key === "show_config_action_icons");
                if (targetField && fieldValues[targetField.config_field_id] !== undefined) {
                  const val = fieldValues[targetField.config_field_id];
                  return String(val) === "1" || String(val).toLowerCase() === "yes";
                }
              }
            }
          }
        }
      }
    }
    return showActionIconsState;
  }, [configs, fieldValues, showActionIconsState]);

  return {
    configs,
    loading,
    submitting,
    showActionIcons,
    selectedFolderId,
    selectedLinkId,
    selectedSectionId,
    selectedFieldId,
    expandedFolders,
    expandedSections,
    drawerOpen,
    isEditMode,
    formData,
    formErrors,
    fieldDrawerOpen,
    isFieldEditMode,
    fieldFormData,
    fieldFormErrors,
    parentOptions,
    filteredParentOptions,
    selectedLinkData,
    fieldValues,
    fieldErrors,
    activeConfig,
    activeField,
    activePathLabel,
    selectedSectionPathLabel,
    fetchConfigs,
    toggleFolder,
    toggleSection,
    selectFolder,
    selectLink,
    selectSection,
    selectField,
    resetSelections,
    openAddConfigDrawer,
    openEditConfigDrawer,
    closeDrawer,
    handleInputChange,
    saveConfig,
    openAddFieldDrawer,
    openEditFieldDrawer,
    closeFieldDrawer,
    handleFieldInputChange,
    addFieldOption,
    removeFieldOption,
    handleOptionChange,
    reorderFieldOptions,
    saveConfigField,
    handleFieldChange,
    saveSettings,
    deleteConfig,
    deleteConfigField
  };
}
