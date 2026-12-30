import { createRoot } from 'react-dom/client';
import '@xyflow/react/dist/style.css';
import './kieu-dang.css';
import { App } from './giao-dien/App';
import { batTuLuu, dungKho } from './trang-thai';

batTuLuu();
void dungKho.getState().khoiDong();
void navigator.storage?.persist?.();
createRoot(document.getElementById('goc')!).render(<App />);
