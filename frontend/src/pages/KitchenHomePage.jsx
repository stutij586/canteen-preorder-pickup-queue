import { Navigate, Route, Routes } from "react-router-dom";
import { ChefHat } from "lucide-react";
import DashboardLayout from "../components/layout/DashboardLayout";
import KitchenDashboardPage from "./KitchenDashboardPage";

const KITCHEN_NAV = [
  { to: "/kitchen", label: "Kitchen Dashboard", icon: ChefHat, end: true },
];

export default function KitchenHomePage() {
  return (
    <DashboardLayout navItems={KITCHEN_NAV}>
      <Routes>
        <Route index element={<KitchenDashboardPage />} />
        <Route path="*" element={<Navigate to="/kitchen" replace />} />
      </Routes>
    </DashboardLayout>
  );
}
