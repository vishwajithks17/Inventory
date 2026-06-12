import { createContext, useCallback, useContext, useMemo, useState } from "react"
import { Topbar } from "../Topbar/Topbar"
import { Content } from "../Content/Content"
import { useAuth } from "../../context/AuthContext"

type ViewContextType = {
  selectedView: string,
  onSelectedViewChange: (selectedView: string)=>void
}

export const ViewContext = createContext<ViewContextType | undefined>(undefined);

export function useView(): ViewContextType {
  const context = useContext(ViewContext);
  if (context === undefined) {
    throw new Error("useView must be used within a ViewContext.Provider");
  }
  return context;
}

export const HomePage = () => {
  const { isAdmin } = useAuth();
  const [selectedView, setSelectedView] = useState("Shop")

  const onSelectedViewChange = useCallback((view: string) => {
    if (isAdmin || view === "Orders" || view === "Shop") {
      setSelectedView(view);
    }
  }, [isAdmin]);

  const value = useMemo(
    () => ({
      selectedView,
      onSelectedViewChange,
    }),
    [selectedView, onSelectedViewChange],
  );

  return(
    <div>
      <ViewContext.Provider value={value}>
        <Topbar />
        <Content />
      </ViewContext.Provider>
    </div>
  )
}