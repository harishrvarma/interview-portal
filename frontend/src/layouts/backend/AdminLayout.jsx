import { Outlet } from "react-router-dom";
import Navbar from "@/components/backend/core/Navbar";
import Spinner from "@/components/backend/core/Spinner";
import Alert from "@/components/backend/core/Alert";
import { useAuth } from "@/context/AuthContext";
import { FlashProvider, useFlash } from "@/context/FlashContext";

function LayoutInner() {
  const { loading } = useAuth();
  const { flash, clearFlash } = useFlash();

  if (loading) return <Spinner fullScreen />;

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <main className="w-full p-4">
        {flash && (
          <div className="mb-4">
            <Alert
              key={flash.timestamp}
              type={flash.type}
              message={flash.message}
              onClose={clearFlash}
            />
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}

export default function AdminLayout() {
  return (
    <FlashProvider>
      <LayoutInner />
    </FlashProvider>
  );
}
