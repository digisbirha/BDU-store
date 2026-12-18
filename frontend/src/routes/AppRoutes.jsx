import { Routes, Route, useLocation } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import Footer from '../components/footer';
import NotFound from '../pages/NotFound';

// Pages
import LandingPage from '../pages/LandingPage';
import AboutPage from '../pages/AboutPage';
import FeaturesPage from '../pages/FeaturesPage';
import HowItWorksPage from '../pages/HowItWorks';
import ContactPage from '../pages/contact';
import LoginPage from '../pages/auth/LoginPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import DashboardPage from '../pages/DashboardPage';
import CreateRequestPage from '../pages/requester/CreateRequest';
import ViewMyRequestsPage from '../pages/requester/ViewMyRequests';
import ProfilePage from '../pages/requester/Profile';
import ProfileSetupPage from '../pages/ProfileSetupPage';
import NotificationsPage from '../pages/requester/Notifications';
import MyApprovalsPage from '../pages/requester/MyApprovals';
import ItemsCatalogPage from '../pages/requester/ItemsCatalog';
import AssetsPage from '../pages/Assets';
import AssetReturnsPage from '../pages/AssetReturnsPage';
import RequesterGlobalTools from '../components/layout/RequesterGlobalTools';
import InventoryAdjustmentWorkflow from '../pages/InventoryAdjustmentWorkflow';
import MaterialReturnsPage from '../pages/MaterialReturnsPage';
import MaterialLossReportsPage from '../pages/MaterialLossReportsPage';

// Constants
import { ROLES } from '../utils/constants';

export const AppRoutes = () => {
  const { pathname } = useLocation();
  const publicSitePaths = ['/', '/about', '/features', '/how-it-works', '/contact'];
  const showPublicFooter = publicSitePaths.includes(pathname);

  return (
    <div className={showPublicFooter ? 'public-site-shell' : undefined}>
      <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/features" element={<FeaturesPage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Protected Routes */}
      <Route
        path="/profile/setup"
        element={
          <ProtectedRoute>
            <ProfileSetupPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <>
              <DashboardPage />
              <RequesterGlobalTools />
            </>
          </ProtectedRoute>
        }
      />

      {/* Requester Routes */}
      <Route
        path="/requests/create"
        element={
          <ProtectedRoute requiredRoles={[ROLES.REQUESTER]}>
            <>
              <CreateRequestPage />
              <RequesterGlobalTools />
            </>
          </ProtectedRoute>
        }
      />

      <Route
        path="/requests/my-requests"
        element={
          <ProtectedRoute requiredRoles={[ROLES.REQUESTER]}>
            <>
              <ViewMyRequestsPage />
              <RequesterGlobalTools />
            </>
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <>
              <ProfilePage />
              <RequesterGlobalTools />
            </>
          </ProtectedRoute>
        }
      />

      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <>
              <NotificationsPage />
              <RequesterGlobalTools />
            </>
          </ProtectedRoute>
        }
      />

      <Route
        path="/requests/my-approvals"
        element={
          <ProtectedRoute requiredRoles={[ROLES.REQUESTER]}>
            <>
              <MyApprovalsPage />
              <RequesterGlobalTools />
            </>
          </ProtectedRoute>
        }
      />

      <Route
        path="/items/catalog"
        element={
          <ProtectedRoute>
            <>
              <ItemsCatalogPage />
              <RequesterGlobalTools />
            </>
          </ProtectedRoute>
        }
      />

      <Route
        path="/assets"
        element={
          <ProtectedRoute requiredRoles={[ROLES.ADMIN, ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER, ROLES.REQUESTER]}>
            <AssetsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/asset-returns"
        element={
          <ProtectedRoute requiredRoles={[ROLES.REQUESTER, ROLES.STOREKEEPER, ROLES.CLERK]}>
            <AssetReturnsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/stock-adjustments"
        element={
          <ProtectedRoute requiredRoles={[ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER, ROLES.CLERK]}>
            <InventoryAdjustmentWorkflow />
          </ProtectedRoute>
        }
      />

      <Route
        path="/material-returns"
        element={
          <ProtectedRoute requiredRoles={[ROLES.REQUESTER, ROLES.STOREKEEPER, ROLES.CLERK]}>
            <MaterialReturnsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/loss-reports"
        element={
          <ProtectedRoute requiredRoles={[ROLES.REQUESTER, ROLES.STOREKEEPER, ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.ADMIN]}>
            <MaterialLossReportsPage />
          </ProtectedRoute>
        }
      />

      {/* Default Route */}
      <Route path="*" element={<NotFound />} />
      </Routes>
      {showPublicFooter && <Footer />}
    </div>
  );
};

export default AppRoutes;
