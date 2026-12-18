import { createContext, useContext, useEffect, useState } from "react";
import { callApi } from "@/lib/api";

const EntityConfigContext = createContext(null);

export function EntityConfigProvider({ entityCode, children }) {
  const [config, setConfig] = useState(null);
  const [defaultColumns, setDefaultColumns] = useState([]);
  const [visibleColumns, setVisibleColumns] = useState([]);
  const [defaultSort, setDefaultSort] = useState({ field: '', direction: 'DESC' });
  const [massactions, setMassactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [entityName, setEntityName] = useState("");

  useEffect(() => {
    callApi(`/entity-config?entity_code=${entityCode}`)
      .then((res) => {
        setConfig(res.data);
        const defaults = res.data.columns
          .filter((c) => c.is_enabled && c.is_default_checked)
          .map((c) => c.column_code);
        setDefaultColumns(defaults);
        setVisibleColumns(defaults);
        setDefaultSort({
          field: res.data.entity.default_sort_field || '',
          direction: res.data.entity.default_sort_direction || 'DESC',
        });
        setMassactions(res.data.massactions || []);
        setEntityName(res.data.entity.entity_name || '');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [entityCode]);

  return (
    <EntityConfigContext.Provider value={{ config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName, loading, error }}>
      {children}
    </EntityConfigContext.Provider>
  );
}

export const useEntityConfig = () => useContext(EntityConfigContext);
