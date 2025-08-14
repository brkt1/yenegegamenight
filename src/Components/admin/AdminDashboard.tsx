import React, { useMemo } from "react";
import {
  FaChartBar,
  FaCog,
  FaCrown,
  FaGamepad,
  FaIdCard,
  FaQrcode,
  FaShieldAlt,
  FaUsers
} from "react-icons/fa";
import { Link, useLocation } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import LoadingSpinner from "../utility/LoadingSpinner";
import AnalyticsPreview from "./AnalyticsPreview";

// Type for mapping routes to React components or render functions
type RouteMap = {
  [route: string]: React.ComponentType<any> | (() => JSX.Element);
};

// Lazy-load admin components using dynamic import syntax
const AdminComponents = {
  CafeOwnerDashboard: React.lazy(() => import("./CafeOwnerDashboard")),
  CafeOwnerManagement: React.lazy(() => import("./CafeOwnerManagement")),
  CertificatesTable: React.lazy(() => import("./CertificatesTable")),
  GameTypesTable: React.lazy(() => import("./GameTypesTable")),
  GameAnalyticsDashboard: React.lazy(() => import("./GameAnalyticsDashboard")),
  RewardWinner: React.lazy(() => import("./RewardWinner")),
  UsersTable: React.lazy(() => import("./UsersTable")),
  UserDetail: React.lazy(() => import("./UserDetail")),
  WinnerList: React.lazy(() => import("./WinnerList")),
  WinnerScanner: React.lazy(() => import("./WinnerScanner")),
  EnhancedCardsManagement: React.lazy(() => import("./EnhancedCardsManagement")),
  EnhancedCardGenerator: React.lazy(
    () => import("./EnhancedCardGenerator")
  ),
  EnhancedQRScanner: React.lazy(() => import("../cards/EnhancedQRScanner")),
  WinnerCardGenerator: React.lazy(() => import("../cards/WinnerCardGenerator")),
};

const AdminDashboard: React.FC = () => {
  const { pathname } = useLocation();

  // Get user permissions from auth store
  const { permissions, loading } = useAuthStore();

  // Helper to check permission
  const hasEnhancedCardPermission = permissions?.includes(
    "CAN_USE_ENHANCED_CARD"
  );

  // Type-safe route-component mapping with permission checks
  const routeMap: RouteMap = useMemo(
    () => ({
      "/admin/dashboard": () => (
        <div className="min-h-screen bg-black-primary text-cream p-6">
          {/* Header Section */}
          <div className="mb-8">
            <div className="flex items-center mb-6">
              <div className="p-3 rounded-xl bg-gold-primary/20 mr-4">
                <FaCrown className="text-2xl text-gold-primary" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-white mb-2">
                  Admin Dashboard
                </h1>
                <p className="text-lg text-gray-light">
                  Manage your game system and monitor performance
                </p>
              </div>
            </div>
          </div>
          
          {/* Quick Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 hover:border-gold-primary/50 transition-all duration-300 group">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-blue-500/20">
                  <FaGamepad className="text-xl text-blue-400" />
                </div>
                <div className="text-2xl font-bold text-blue-400">Manage</div>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Game Types</h3>
              <p className="text-gray-light text-sm mb-4">Configure game settings</p>
              <Link 
                to="/admin/game-types" 
                className="inline-flex items-center text-blue-400 hover:text-blue-300 text-sm font-medium group-hover:translate-x-1 transition-transform"
              >
                View Details
                <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
            
            <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 hover:border-gold-primary/50 transition-all duration-300 group">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-green-500/20">
                  <FaChartBar className="text-xl text-green-400" />
                </div>
                <div className="text-2xl font-bold text-green-400">Monitor</div>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Analytics</h3>
              <p className="text-gray-light text-sm mb-4">Track performance</p>
              <Link 
                to="/admin/analytics" 
                className="inline-flex items-center text-green-400 hover:text-green-300 text-sm font-medium group-hover:translate-x-1 transition-transform"
              >
                View Dashboard
                <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
            
            <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 hover:border-gold-primary/50 transition-all duration-300 group">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-purple-500/20">
                  <FaUsers className="text-xl text-purple-400" />
                </div>
                <div className="text-2xl font-bold text-purple-400">Admin</div>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Users</h3>
              <p className="text-gray-light text-sm mb-4">Manage accounts</p>
              <Link 
                to="/admin/users" 
                className="inline-flex items-center text-purple-400 hover:text-purple-300 text-sm font-medium group-hover:translate-x-1 transition-transform"
              >
                Manage Users
                <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
            
            <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 hover:border-gold-primary/50 transition-all duration-300 group">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-yellow-500/20">
                  <FaIdCard className="text-xl text-yellow-400" />
                </div>
                <div className="text-2xl font-bold text-yellow-400">Generate</div>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Cards</h3>
              <p className="text-gray-light text-sm mb-4">Create game cards</p>
              <Link 
                to="/admin/enhanced-card-generator" 
                className="inline-flex items-center text-yellow-400 hover:text-yellow-300 text-sm font-medium group-hover:translate-x-1 transition-transform"
              >
                Create Cards
                <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>
          
          {/* Quick Actions */}
          <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 mb-8">
            <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
              <FaCog className="mr-3 text-gold-primary" />
              Quick Actions
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link 
                to="/admin/analytics"
                className="flex items-center p-4 bg-blue-500/10 rounded-lg hover:bg-blue-500/20 transition-all duration-300 border border-blue-500/20 hover:border-blue-500/40 group"
              >
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mr-4 group-hover:scale-110 transition-transform">
                  <FaChartBar className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h3 className="font-medium text-white mb-1">View Analytics</h3>
                  <p className="text-sm text-gray-light">Monitor game performance</p>
                </div>
              </Link>
              
              <Link 
                to="/admin/game-types"
                className="flex items-center p-4 bg-green-500/10 rounded-lg hover:bg-green-500/20 transition-all duration-300 border border-green-500/20 hover:border-green-500/40 group"
              >
                <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center mr-4 group-hover:scale-110 transition-transform">
                  <FaGamepad className="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <h3 className="font-medium text-white mb-1">Game Types</h3>
                  <p className="text-sm text-gray-light">Manage configurations</p>
                </div>
              </Link>
              
              <Link 
                to="/admin/users"
                className="flex items-center p-4 bg-purple-500/10 rounded-lg hover:bg-purple-500/20 transition-all duration-300 border border-purple-500/20 hover:border-purple-500/40 group"
              >
                <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center mr-4 group-hover:scale-110 transition-transform">
                  <FaUsers className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <h3 className="font-medium text-white mb-1">User Management</h3>
                  <p className="text-sm text-gray-light">Administer accounts</p>
                </div>
              </Link>
              
              <Link 
                to="/admin/cards"
                className="flex items-center p-4 bg-yellow-500/10 rounded-lg hover:bg-yellow-500/20 transition-all duration-300 border border-yellow-500/20 hover:border-yellow-500/40 group"
              >
                <div className="w-12 h-12 bg-yellow-500/20 rounded-xl flex items-center justify-center mr-4 group-hover:scale-110 transition-transform">
                  <FaIdCard className="w-6 h-6 text-yellow-400" />
                </div>
                <div>
                  <h3 className="font-medium text-white mb-1">Card Management</h3>
                  <p className="text-sm text-gray-light">Manage game cards & revenue</p>
                </div>
              </Link>
              
              <Link 
                to="/admin/enhanced-card-generator"
                className="flex items-center p-4 bg-green-500/10 rounded-lg hover:bg-green-500/20 transition-all duration-300 border border-green-500/20 hover:border-green-500/40 group"
              >
                <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center mr-4 group-hover:scale-110 transition-transform">
                  <FaQrcode className="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <h3 className="font-medium text-white mb-1">Generate Cards</h3>
                  <p className="text-sm text-gray-light">Create printable game cards</p>
                </div>
              </Link>
            </div>
          </div>
          
          {/* Analytics Preview */}
          <AnalyticsPreview />
        </div>
      ),
      "/admin/users": AdminComponents.UsersTable,
      "/admin/users/:userId": AdminComponents.UserDetail,
      "/admin/game-types": AdminComponents.GameTypesTable,
      "/admin/analytics": AdminComponents.GameAnalyticsDashboard,
      "/admin/cards": AdminComponents.EnhancedCardsManagement,
      "/admin/cafe-owner-dashboard": AdminComponents.CafeOwnerDashboard,
      "/admin/cafe-owner-management": AdminComponents.CafeOwnerManagement,
      "/admin/certificates": AdminComponents.CertificatesTable,
      "/admin/reward-winner": AdminComponents.RewardWinner,
      "/admin/winner-list": AdminComponents.WinnerList,
      "/admin/winner-scanner": AdminComponents.WinnerScanner,
      "/admin/enhanced-card-generator": () =>
        loading ? (
          <div className="flex items-center justify-center h-80 bg-black-primary">
            <LoadingSpinner size="lg" />
          </div>
        ) : hasEnhancedCardPermission ? (
          <AdminComponents.EnhancedCardGenerator />
        ) : (
          <div className="min-h-screen bg-black-primary text-cream p-6 flex items-center justify-center">
            <div className="text-center max-w-md">
              <div className="p-4 rounded-full bg-red-500/20 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
                <FaShieldAlt className="text-2xl text-red-400" />
              </div>
              <h2 className="text-2xl font-bold text-red-400 mb-2">
                Access Denied
              </h2>
              <p className="text-gray-light">
                You do not have permission to use this page. Please contact the superadmin.
              </p>
            </div>
          </div>
        ),
      "/admin/enhanced-qr-scanner": () =>
        loading ? (
          <div className="flex items-center justify-center h-80 bg-black-primary">
            <LoadingSpinner size="lg" />
          </div>
        ) : hasEnhancedCardPermission ? (
          <AdminComponents.EnhancedQRScanner />
        ) : (
          <div className="min-h-screen bg-black-primary text-cream p-6 flex items-center justify-center">
            <div className="text-center max-w-md">
              <div className="p-4 rounded-full bg-red-500/20 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
                <FaShieldAlt className="text-2xl text-red-400" />
              </div>
              <h2 className="text-2xl font-bold text-red-400 mb-2">
                Access Denied
              </h2>
              <p className="text-gray-light">
                You do not have permission to use this page. Please contact the superadmin.
              </p>
            </div>
          </div>
        ),
      "/admin/winner-card-generator": AdminComponents.WinnerCardGenerator,
    }),
    [permissions, loading, hasEnhancedCardPermission]
  );

  // Default content for unknown routes
  const defaultContent = useMemo(
    () => (
      <div className="min-h-screen bg-black-primary text-cream p-6 flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="p-4 rounded-full bg-gold-primary/20 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
            <FaCrown className="text-2xl text-gold-primary" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-4">
            Admin Dashboard
          </h1>
          <p className="text-lg text-gray-light">
            Welcome to the admin dashboard. Select a section from the navigation.
          </p>
        </div>
      </div>
    ),
    []
  );

  // Get the matched component or use default
  const CurrentComponent = routeMap[pathname] || (() => defaultContent);

  return (
    <React.Suspense
      fallback={
        <div className="flex items-center justify-center h-80 bg-black-primary">
          <LoadingSpinner size="lg" />
        </div>
      }
    >
      <CurrentComponent />
    </React.Suspense>
  );
};

export default AdminDashboard;
