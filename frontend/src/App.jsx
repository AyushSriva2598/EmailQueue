import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom';
import Layout from './components/Layout';
import { DashboardProvider } from './contexts/DashboardContext';
import { WorkflowProvider } from './contexts/WorkflowContext';
import OverviewPage from './pages/OverviewPage';
import WorkflowDetailPage from './pages/WorkflowDetailPage';
import SubmitWorkflowPage from './pages/SubmitWorkflowPage';

function OverviewRoute() {
  return (
    <DashboardProvider>
      <OverviewPage />
    </DashboardProvider>
  );
}

function WorkflowDetailRoute() {
  const { workflowId } = useParams();
  return (
    <WorkflowProvider workflowId={workflowId}>
      <WorkflowDetailPage />
    </WorkflowProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<OverviewRoute />} />
          <Route path="/submit" element={<SubmitWorkflowPage />} />
          <Route path="/workflow/:workflowId" element={<WorkflowDetailRoute />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
