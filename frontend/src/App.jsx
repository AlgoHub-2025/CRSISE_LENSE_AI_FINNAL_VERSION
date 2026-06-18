import { useState } from 'react';
import Navbar from './Navbar';
import HomePage from './HomePage';
import Dashboard from './Dashboard';
import AIAssistantPage from './AIAssistantPage';
import VideoAnalyzerPage from './VideoAnalyzerPage';
import NLPTriagePage from './NLPTriagePage';
import VisualAssessmentPage from './VisualAssessmentPage';
import LiveMapPage from './LiveMapPage';
import GovPortalPage from './GovPortalPage';
import './App.css';

export default function App() {
  const [currentPage, setCurrentPage] = useState('home');

  const renderPage = () => {
    switch (currentPage) {
      case 'analytics':
        return <Dashboard defaultRole="Government / 1122 Officer" />;
      case 'ml_text':
        return <NLPTriagePage />;
      case 'ml_image':
        return <VisualAssessmentPage />;
      case 'gov_portal':
        return <GovPortalPage />;
      case 'agent_ai':
        return <AIAssistantPage />;
      case 'agent_live':
        return <VideoAnalyzerPage />;
      case 'map':
        return <LiveMapPage />;
      case 'home':
      default:
        return <HomePage onLaunch={() => setCurrentPage('analytics')} />;
    }
  };

  return (
    <>
      <Navbar currentPage={currentPage} navigateTo={setCurrentPage} />
      {renderPage()}
    </>
  );
}



