import { useState, useEffect, useCallback, useRef } from "react";
import tabRegistry from "@/config/backend/core/tabRegistry";
import Spinner from "@/components/backend/core/Spinner";
import { callApi } from "@/lib/api";

export default function EntityFormTabs({
  entityCode,
  viewCode,
  formData,
  formErrors,
  isCreate,
  onChange,
  tabProps = {},
  recordId,
  onTabData,
  onTabChange,
  disabledTabs = [],
  isLayer = false,
  dirtyTabs = {},
  modifyTabs,
  activeTab: propActiveTab,
  setActiveTab: propSetActiveTab,
}) {
  const [rawTabs, setRawTabs]     = useState([]);
  const tabs = modifyTabs ? modifyTabs(rawTabs) : rawTabs;
  const [localActiveTab, setLocalActiveTab] = useState(null);
  const activeTab = propActiveTab !== undefined ? propActiveTab : localActiveTab;
  const setActiveTab = propSetActiveTab !== undefined ? propSetActiveTab : setLocalActiveTab;
  const [loading, setLoading]     = useState(true);
  const [tabLoading, setTabLoading] = useState(false);
  const [error, setError]         = useState("");
  const [renderedTabs, setRenderedTabs] = useState(new Set());

  // Stable ref so fetchTabData callback never changes identity
  const onTabDataRef = useRef(onTabData);
  onTabDataRef.current = onTabData;
  const recordIdRef = useRef(recordId);
  recordIdRef.current = recordId;

  // Stable fetchTabData — identity never changes, safe to use in useEffect deps
  const fetchTabData = useCallback((tabCode) => {
    if (!recordIdRef.current) return;
    setTabLoading(true);
    callApi(`/entity-views/${recordIdRef.current}?tab=${tabCode}`)
      .then(res => onTabDataRef.current?.(tabCode, res.data))
      .catch(() => {})
      .finally(() => setTabLoading(false));
  }, []);

  useEffect(() => {
    setLoading(true);
    callApi(`/entity-view?entity_code=${entityCode}&view_code=${viewCode}`)
      .then((res) => {
        const fetchedTabs = res.data?.tabs || [];
        setRawTabs(fetchedTabs);
        const currentTabs = modifyTabs ? modifyTabs(fetchedTabs) : fetchedTabs;
        const defaultTab = currentTabs.find((t) => t.is_default) || currentTabs[0];
        const defaultTabCode = defaultTab?.tab_code ?? null;
        setActiveTab((prev) => (prev ? prev : defaultTabCode));
        if (defaultTabCode) setRenderedTabs((prev) => new Set([...prev, defaultTabCode]));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [entityCode, viewCode]);

  useEffect(() => {
    if (activeTab) {
      setRenderedTabs(prev => new Set([...prev, activeTab]));
      onTabChange?.(activeTab);
    }
  }, [activeTab]);

  if (loading) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <Spinner />
      </div>
    );
  }
  if (error)   return <p className="text-sm text-red-500">{error}</p>;
  if (!tabs.length) return null;

  return (
    <div className={`relative ${isLayer ? "flex-grow flex flex-col min-h-0" : ""}`}>
      <div className="flex border-b border-gray-200 flex-shrink-0">
        {tabs.map((tab) => {
          const isDisabled = disabledTabs.includes(tab.tab_code);
          return (
            <button
              key={tab.tab_code}
              type="button"
              disabled={isDisabled}
              onClick={() => setActiveTab(tab.tab_code)}
              className={`px-6 py-3 text-sm font-medium transition-colors focus:outline-none ${
                isDisabled
                  ? "opacity-50 cursor-not-allowed text-gray-400 border-b-2 border-transparent"
                  : activeTab === tab.tab_code
                  ? "border-b-2 border-orange-500 text-orange-500"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <span className="flex items-center gap-1.5 justify-center">
                {tab.label}
                {dirtyTabs[tab.tab_code] && (
                  <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-pulse" title="Unsaved changes" />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {tabs.map((tab) => {
        if (!renderedTabs.has(tab.tab_code)) return null;

        const Component = tabRegistry[tab.component_name];
        if (!Component) {
          console.error(`[EntityFormTabs] No component registered for: "${tab.component_name}"`);
          return tab.tab_code === activeTab ? (
            <p key={tab.tab_code} className="p-6 text-sm text-red-500">
              Component "{tab.component_name}" is not registered in tabRegistry.
            </p>
          ) : null;
        }

        return (
          <div
            key={tab.tab_code}
            className={isLayer ? "flex-grow flex flex-col min-h-0 mt-6" : "mt-6"}
            style={{ display: tab.tab_code === activeTab ? undefined : 'none' }}
          >
            <Component
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={onChange}
              fetchTabData={recordId ? fetchTabData : undefined}
              {...(tabProps[tab.tab_code] || {})}
            />
          </div>
        );
      })}

      {tabLoading && (
        <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-white/70" style={{ zIndex: 10 }}>
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
        </div>
      )}
    </div>
  );
}
