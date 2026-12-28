import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import PracticePage from '@/pages/PracticePage';

const CloudDesignerRoutes = lazy(() => import('./CloudDesignerRoutes'));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p className="p-5" role="status">Loading designer…</p>}>
        <Routes>
          <Route path="/practice" element={<PracticePage />} />
          <Route path="*" element={<CloudDesignerRoutes />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
