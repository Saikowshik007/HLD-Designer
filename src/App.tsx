import { BrowserRouter } from 'react-router-dom';
import CloudDesignerRoutes from './CloudDesignerRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <CloudDesignerRoutes />
    </BrowserRouter>
  );
}
