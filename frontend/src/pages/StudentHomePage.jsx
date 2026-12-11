import { Navigate, Route, Routes } from "react-router-dom";
import {
  Bell,
  LayoutDashboard,
  PackageSearch,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";
import DashboardLayout from "../components/layout/DashboardLayout";
import StudentDashboardPage from "./StudentDashboardPage";
import StudentMenuPage from "./StudentMenuPage";
import CheckoutPage from "./CheckoutPage";
import PaymentPage from "./PaymentPage";
import OrderConfirmationPage from "./OrderConfirmationPage";
import OrderHistoryPage from "./OrderHistoryPage";
import NotificationsPage from "./NotificationsPage";

const STUDENT_NAV = [
  { to: "/student", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/student/menu", label: "Food Menu", icon: UtensilsCrossed },
  { to: "/student/orders", label: "My Orders", icon: PackageSearch },
  { to: "/student/notifications", label: "Notifications", icon: Bell },
];

export default function StudentHomePage() {
  return (
    <DashboardLayout
      navItems={STUDENT_NAV}
    >
      <Routes>
        <Route index element={<StudentDashboardPage />} />
        <Route path="menu" element={<StudentMenuPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="payment/:orderId" element={<PaymentPage />} />
        <Route path="order-confirmation/:orderId" element={<OrderConfirmationPage />} />
        <Route path="orders" element={<OrderHistoryPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="*" element={<Navigate to="/student" replace />} />
      </Routes>
    </DashboardLayout>
  );
}
