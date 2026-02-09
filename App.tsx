import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AboutPage from './components/AboutPage';
import AuthPage from './components/AuthPage';
import ConsentFlowPage from './components/ConsentFlowPage';
import CookiePolicyPage from './components/CookiePolicyPage';
import DocsPage from './components/DocsPage';
import Editor from './components/Editor';
import FlowBuilderPage from './components/FlowBuilderPage';
import FlowPage from './components/FlowPage';
import FlowProcessingPage from './components/FlowProcessingPage';
import FlowsPage from './components/FlowsPage';
import HomePage from './components/HomePage';
import InsightsListPage from './components/InsightsListPage';
import InsightsProcessingPage from './components/InsightsProcessingPage';
import InsightsResultsPage from './components/InsightsResultsPage';
import InsightsSettingsPage from './components/InsightsSettingsPage';
import LandingPage from './components/LandingPage';
import SidebarLayout from './components/layouts/SidebarLayout';
import PricingPage from './components/PricingPage';
import PrivacyPolicyPage from './components/PrivacyPolicyPage';
import ProcessingPage from './components/ProcessingPage';
import RequireAuth from './components/RequireAuth';
import RequireLegalConsent from './components/RequireLegalConsent';
import ResumeList from './components/ResumeList';
import SettingsPage from './components/SettingsPage';
import SubscribePage from './components/SubscribePage';
import TermsPage from './components/TermsPage';
import UploadPage from './components/UploadPage';
import { AuthProvider } from './context/AuthContext';
import { SubscriptionProvider } from './context/SubscriptionContext';
import { ThemeProvider } from './context/ThemeContext';

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SubscriptionProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes - no layout */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/cookies" element={<CookiePolicyPage />} />
              <Route path="/auth" element={<AuthPage />} />

              {/* Consent flow - requires auth but NOT consent */}
              <Route
                path="/consent"
                element={
                  <RequireAuth>
                    <ConsentFlowPage />
                  </RequireAuth>
                }
              />

              {/* Protected Routes - Subscribe (with sidebar) */}
              <Route
                path="/subscribe"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <SubscribePage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />

              {/* Protected Routes - Sidebar Layout */}
              <Route
                path="/home"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <HomePage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />
              <Route
                path="/resumes"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <ResumeList />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />
              <Route
                path="/flows"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <FlowsPage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />
              <Route
                path="/docs"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <DocsPage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />
              <Route
                path="/resumes/uploader"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <UploadPage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />
              <Route
                path="/resumes/processing"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <ProcessingPage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />
              <Route
                path="/resumes/:id"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <Editor />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />

              {/* Insights flow: List → Options → Processing → Details */}
              <Route
                path="/resumes/:id/insights"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <InsightsListPage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />
              <Route
                path="/resumes/:id/insights/options"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <InsightsSettingsPage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />
              <Route
                path="/resumes/:id/insights/processing"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <InsightsProcessingPage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />
              <Route
                path="/resumes/:id/insights/details"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <InsightsResultsPage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />

              {/* Flow creation: Builder → Processing → Detail */}
              <Route
                path="/flows/new"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <FlowBuilderPage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />
              <Route
                path="/flows/processing"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <FlowProcessingPage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />
              <Route
                path="/resumes/flow/:flowId"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <FlowPage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />

              <Route
                path="/settings"
                element={
                  <RequireAuth>
                    <RequireLegalConsent>
                      <SidebarLayout>
                        <SettingsPage />
                      </SidebarLayout>
                    </RequireLegalConsent>
                  </RequireAuth>
                }
              />

              {/* Legacy redirects */}
              <Route path="/dashboard" element={<Navigate to="/home" replace />} />
              <Route path="/import" element={<Navigate to="/resumes/uploader" replace />} />
              <Route path="/editor/:id" element={<Navigate to="/resumes/:id" replace />} />
              <Route path="/rubric/:id" element={<Navigate to="/resumes/:id/insights" replace />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SubscriptionProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;