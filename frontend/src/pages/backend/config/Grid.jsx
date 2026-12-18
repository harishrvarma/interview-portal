import { useEffect } from "react";
import * as LucideIcons from "lucide-react";
import { useConfig } from "@/hooks/backend/config/useConfig";
import Spinner from "@/components/backend/core/Spinner";
import Icon from "@/components/backend/core/Icon";
import CommonFormLayer from "@/components/backend/config/CommonFormLayer";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import Button from "@/components/backend/core/Button";

// Import core common form components
import TextInput from "@/components/backend/core/form-elements/TextInput";
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import MultiSelectDropdown from "@/components/backend/core/form-elements/MultiSelectDropdown";
import SwitchToggle from "@/components/backend/core/form-elements/SwitchToggle";
import RichTextEditor from "@/components/backend/core/form-elements/RichTextEditor";

// Common dynamic icon component helper
function RenderConfigIcon({ iconName, isSelected }) {
  if (!iconName) return null;

  // Try direct match first
  let LucideIcon = LucideIcons[iconName];
  if (!LucideIcon) {
    // Try converting to PascalCase (e.g. settings -> Settings, mail-open -> MailOpen)
    const pascalCaseName = iconName
      .split(/[-_\s]+/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join("");
    LucideIcon = LucideIcons[pascalCaseName];
  }

  if (!LucideIcon) return null;
  return (
    <Icon
      icon={LucideIcon}
      size={16}
      className={`shrink-0 ${isSelected ? "text-white" : "text-gray-500"}`}
    />
  );
}

function ConfigGridInner() {
  const { entityName } = useEntityConfig();
  const {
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
  } = useConfig();

  useEffect(() => {
    fetchConfigs();
  }, [fetchConfigs]);

  // Helper to render dynamic field inputs using core common components
  const renderFieldInput = (field) => {
    const inputType = String(field.input_type).toUpperCase();
    const fieldId = field.config_field_id;
    const value = fieldValues[fieldId] ?? "";
    const error = fieldErrors[fieldId];
    const isRequired = field.is_required === 1;

    const selectOptions = (field.options || []).map(opt => ({
      value: opt.value,
      label: opt.label || opt.value || ""
    }));

    switch (inputType) {
      case "TEXTAREA":
        return (
          <TextareaInput
            name={String(fieldId)}
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value, isRequired, field.label)}
            error={error}
            rows={4}
          />
        );

      case "BOOLEAN":
        return (
          <SelectInput
            name={String(fieldId)}
            value={value}
            options={[
              { value: "0", label: "No" },
              { value: "1", label: "Yes" }
            ]}
            showAll={false}
            onChange={(e) => handleFieldChange(fieldId, e.target.value, isRequired, field.label)}
            error={error}
          />
        );

      case "SELECT":
        return (
          <SelectInput
            name={String(fieldId)}
            value={value}
            options={selectOptions}
            showAll={false}
            onChange={(e) => handleFieldChange(fieldId, e.target.value, isRequired, field.label)}
            error={error}
          />
        );

      case "MULTISELECT":
        return (
          <MultiSelectDropdown
            name={String(fieldId)}
            value={value ? String(value).split(",") : []}
            options={selectOptions}
            onChange={(val) => handleFieldChange(fieldId, val.join(","), isRequired, field.label)}
            error={error}
          />
        );

      case "EDITOR":
        return (
          <RichTextEditor
            name={String(fieldId)}
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value, isRequired, field.label)}
            error={error}
            minHeightClass="min-h-[120px]"
            maxHeightClass=""
          />
        );

      case "TEXT":
      default:
        return (
          <TextInput
            name={String(fieldId)}
            value={value}
            onChange={(e) => handleFieldChange(fieldId, e.target.value, isRequired, field.label)}
            error={error}
          />
        );
    }
  };

  return (
    <div className="flex flex-col gap-6 p-6 bg-white border border-gray-200 rounded-lg shadow-sm pb-8 relative">
      {/* Full-screen Spinner overlay */}
      {(loading || submitting) && <Spinner fullScreen />}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-gray-100">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">{entityName || "Configuration Settings"}</h1>
        </div>
      </div>

      {/* Main Workspace Layout */}
      <div className="flex gap-6 items-start">
        {/* Left: Folders & Links Hierarchy */}
        <div className="w-80 bg-white border border-gray-200 rounded-lg p-4 flex-shrink-0">
          <div className="flex items-center justify-between mb-4 px-2">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Navigation Tree</h2>
            <div className="flex items-center gap-2">
              {showActionIcons && (
                <button
                  type="button"
                  onClick={() => openAddConfigDrawer("FOLDER", "")}
                  className="text-gray-400 hover:text-orange-600 transition"
                  title="Add Folder"
                >
                  <Icon icon={LucideIcons.Plus} size={14} className="shrink-0" />
                </button>
              )}
              <button
                type="button"
                onClick={resetSelections}
                className="text-gray-400 hover:text-orange-600 transition"
                title="Reset Selections"
              >
                <Icon icon={LucideIcons.RefreshCw} size={14} className="shrink-0" />
              </button>
            </div>
          </div>
          <div className="space-y-4">
            {configs.map((folder) => (
              <div key={folder.config_id} className="space-y-1">
                {/* Folder Group Header */}
                <div className="group flex items-center justify-between px-3 py-1.5 text-xs font-bold text-gray-400 uppercase tracking-wider mt-4 first:mt-0">
                  <div className="flex items-center gap-2">
                    <RenderConfigIcon iconName={folder.icon} isSelected={false} />
                    <span>{folder.label}</span>
                  </div>
                  {/* Folder Inline Actions */}
                  {showActionIcons && (
                    <div className="hidden group-hover:flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => openAddConfigDrawer("LINK", folder.config_id)}
                        className="p-0.5 hover:bg-gray-100 text-gray-400 hover:text-orange-600 rounded transition"
                        title="Add Link"
                      >
                        <Icon icon={LucideIcons.Plus} size={12} />
                      </button>
                      <button
                        onClick={() => { selectFolder(folder.config_id); openEditConfigDrawer(folder); }}
                        className="p-0.5 hover:bg-gray-100 text-gray-400 hover:text-orange-600 rounded transition"
                        title="Edit Folder"
                      >
                        <Icon icon={LucideIcons.Edit2} size={12} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Flat List of Links */}
                {folder.children && folder.children.length > 0 && (
                  <div className="space-y-0.5">
                    {folder.children.map((link) => {
                      const isLinkSelected = selectedLinkId === link.config_id;
                      return (
                        <div
                          key={link.config_id}
                          onClick={() => selectLink(link.config_id, folder.config_id)}
                          className={`group flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition text-sm ${isLinkSelected
                              ? "bg-orange-50 text-orange-600 font-semibold"
                              : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                            }`}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-grow">
                            <RenderConfigIcon iconName={link.icon} isSelected={isLinkSelected} />
                            <span className="truncate">{link.label}</span>
                          </div>

                          {/* Link Inline Hover Actions */}
                          {showActionIcons && (
                            <div className="hidden group-hover:flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={() => { openAddConfigDrawer("SECTION", link.config_id); }}
                                className={`p-0.5 rounded transition ${isLinkSelected ? "hover:bg-orange-100 text-orange-600" : "hover:bg-orange-100 text-gray-400 hover:text-orange-600"}`}
                                title="Add Section"
                              >
                                <Icon icon={LucideIcons.Plus} size={12} className="shrink-0" />
                              </button>
                              <button
                                onClick={() => { selectLink(link.config_id, folder.config_id); openEditConfigDrawer(link); }}
                                className={`p-0.5 rounded transition ${isLinkSelected ? "hover:bg-orange-100 text-orange-600" : "hover:bg-orange-100 text-gray-400 hover:text-orange-600"}`}
                                title="Edit Link"
                              >
                                <Icon icon={LucideIcons.Edit2} size={12} className="shrink-0" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Selected Link Sections & Fields */}
        <div className="flex-grow bg-white border border-gray-200 rounded-lg p-6">
          {!selectedLinkId ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <h3 className="mt-4 text-sm font-semibold text-gray-900">No Link Selected</h3>
              <p className="mt-1 text-sm text-gray-500">Please select a link from the navigation tree to display settings sections.</p>
            </div>
          ) : !selectedLinkData?.children || selectedLinkData.children.length === 0 ? (
            <div className="flex-grow flex flex-col items-center justify-center py-12 border-2 border-dashed border-gray-200 rounded-xl">
              <p className="text-gray-400 text-sm">No configuration sections added under this link.</p>
              {showActionIcons && (
                <Button
                  onClick={openAddConfigDrawer}
                  variant="primary"
                  size="sm"
                  className="mt-3 gap-1"
                >
                  + Add Section
                </Button>
              )}
            </div>
          ) : (
            <>
              {/* Sections list (natural flow) */}
              <div className="space-y-4">
                {selectedLinkData.children.map((section) => {
                  const isSectionExpanded = expandedSections.has(section.config_id);
                  const isSectionSelected = selectedSectionId === section.config_id;
                  return (
                    <div
                      key={section.config_id}
                      onClick={() => selectSection(section.config_id)}
                      className="border border-gray-200 rounded-xl shadow-sm bg-white transition"
                    >
                      {/* Section Header */}
                      <div
                        onClick={() => toggleSection(section.config_id)}
                        className={`flex items-center justify-between px-5 py-3.5 bg-gray-50 cursor-pointer transition select-none ${isSectionExpanded ? "rounded-t-xl" : "rounded-xl"}`}
                      >
                        <div className="min-w-0 pr-4 flex items-center gap-2 flex-grow">
                          <RenderConfigIcon iconName={section.icon} isSelected={false} />
                          <div>
                            <h3 className="font-bold text-gray-800 text-sm">
                              {section.label}
                            </h3>
                            {section.description && (
                              <p className="text-xs text-gray-500 mt-0.5 truncate">{section.description}</p>
                            )}
                          </div>
                        </div>

                        {showActionIcons && (
                          <div className="flex items-center gap-2 mr-2" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => { selectSection(section.config_id); openAddFieldDrawer(); }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-lg transition"
                            >
                              <Icon icon={LucideIcons.Plus} size={13} /> Add Field
                            </button>
                            <button
                              onClick={() => { selectSection(section.config_id); openEditConfigDrawer(section); }}
                              className="p-1 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-150 transition"
                              title="Edit Section"
                            >
                              <Icon icon={LucideIcons.Edit2} size={13} />
                            </button>
                          </div>
                        )}

                        <svg
                          className={`h-5 w-5 text-gray-400 transition-transform ${isSectionExpanded ? "rotate-180" : ""}`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>

                      {/* Section Body */}
                      {isSectionExpanded && (
                        <div className="p-5 bg-white border-t border-gray-150 space-y-4 rounded-b-xl">
                          {!section.fields || section.fields.length === 0 ? (
                            <p className="text-center text-gray-400 text-sm py-4">No fields registered inside this section.</p>
                          ) : (
                            <div className="space-y-3">
                              {section.fields.map((field) => {
                                return (
                                  <div
                                    key={field.config_field_id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      selectField(field.config_field_id);
                                    }}
                                    className="group relative grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 sm:items-center p-4 rounded-lg border border-transparent transition"
                                  >
                                    {/* Left: Label and Description */}
                                    <div>
                                      <label className="block text-sm font-semibold text-gray-700">
                                        {field.label}
                                        {field.is_required === 1 && <span className="text-red-500 ml-0.5">*</span>}
                                      </label>
                                      {field.description && (
                                        <p className="text-xs text-gray-400 mt-0.5">{field.description}</p>
                                      )}
                                    </div>

                                    {/* Right: Dynamic Input */}
                                    <div className={`${["TEXTAREA", "EDITOR"].includes(field.input_type.toUpperCase()) ? "w-full" : "max-w-md w-full"}`} onClick={(e) => e.stopPropagation()}>
                                      {renderFieldInput(field)}
                                    </div>

                                    {/* Far Right: Hover Edit Action (Absolute Positioned to prevent layout shifts) */}
                                    {showActionIcons && (
                                      <div className="hidden group-hover:flex items-center absolute right-4 top-1/2 -translate-y-1/2 bg-white pl-2" onClick={(e) => e.stopPropagation()}>
                                        <button
                                          onClick={() => { selectField(field.config_field_id); openEditFieldDrawer(); }}
                                          className="p-1.5 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100 transition"
                                          title="Edit Field"
                                        >
                                          <Icon icon={LucideIcons.Edit2} size={13} />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Workspace Action Bottom Footer */}
              {selectedLinkData?.children && selectedLinkData.children.length > 0 && (
                <div className="mt-6 px-6 py-4 bg-gray-50 border-t border-gray-150 -mx-6 -mb-6 rounded-b-lg flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => selectLink(null)}
                    disabled={loading}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={saveSettings}
                    disabled={loading}
                    variant="primary"
                    className="font-bold"
                  >
                    Save Settings
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Slide-over Layer Container for Adding/Editing Configuration */}
      <CommonFormLayer
        open={drawerOpen}
        onClose={closeDrawer}
        title={isEditMode ? `Edit Configuration : ${activePathLabel}` : `Add New Configuration : ${activePathLabel}`}
        entityCode="config"
        viewCode="config_form"
        formData={formData}
        formErrors={formErrors}
        submitting={submitting}
        onChange={handleInputChange}
        onSubmit={saveConfig}
        tabProps={{
          config_info: { activePathLabel, isEditMode, editConfigId: isEditMode ? activeConfig?.config_id : null }
        }}
        isEdit={isEditMode}
        onDelete={(flash) => deleteConfig(activeConfig?.config_id, flash)}
      />

      {/* Slide-over Layer Container for Adding/Editing Fields inside Sections */}
      <CommonFormLayer
        open={fieldDrawerOpen}
        onClose={closeFieldDrawer}
        title={isFieldEditMode ? `Edit Section Config Field : ${selectedSectionPathLabel}` : `Add Section Config Field : ${selectedSectionPathLabel}`}
        entityCode="config"
        viewCode="config_field_form"
        formData={fieldFormData}
        formErrors={fieldFormErrors}
        submitting={submitting}
        onChange={handleFieldInputChange}
        onSubmit={saveConfigField}
        tabProps={{
          config_field_info: { selectedSectionPathLabel },
          config_field_options: { addFieldOption, removeFieldOption, handleOptionChange, reorderFieldOptions }
        }}
        modifyTabs={(fetchedTabs) => {
          const isOptionType = ["SELECT", "MULTISELECT", "BOOLEAN"].includes(fieldFormData.input_type.toUpperCase());
          if (isOptionType) {
            return fetchedTabs;
          } else {
            return fetchedTabs.filter(t => t.tab_code !== "config_field_options");
          }
        }}
        isEdit={isFieldEditMode}
        onDelete={(flash) => deleteConfigField(activeField?.config_field_id, flash)}
      />
    </div>
  );
}

export default function ConfigGrid() {
  return (
    <EntityConfigProvider entityCode="config">
      <ConfigGridInner />
    </EntityConfigProvider>
  );
}
