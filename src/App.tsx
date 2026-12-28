import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { ProgressProvider } from './context/ProgressContext'
import { DashboardPage } from './pages/DashboardPage'
import { FpaExamPage } from './pages/FpaExamPage'
import { FpaHubPage } from './pages/FpaHubPage'
import { FpaReferencePage } from './pages/FpaReferencePage'
import { FpaStudyPage } from './pages/FpaStudyPage'
import { OralQuizPage } from './pages/OralQuizPage'
import { StatsPage } from './pages/StatsPage'
import { TicketQuestionPage } from './pages/TicketQuestionPage'
import { TicketsCatalogPage } from './pages/TicketsCatalogPage'

export default function App() {
  return (
    <ProgressProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/fpa" element={<FpaHubPage />} />
            <Route path="/fpa/exam" element={<FpaExamPage />} />
            <Route path="/fpa/study" element={<FpaStudyPage />} />
            <Route path="/fpa/reference" element={<FpaReferencePage />} />
            <Route path="/tickets" element={<TicketsCatalogPage />} />
            <Route path="/tickets/:id" element={<TicketQuestionPage />} />
            <Route path="/oral-quiz" element={<OralQuizPage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </ProgressProvider>
  )
}
