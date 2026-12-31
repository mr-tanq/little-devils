import './old'; import '@fontsource/grenze-gotisch/latin-700.css'; import '@fontsource/grenze-gotisch/latin-800.css'; import '@fontsource/alegreya-sans/latin-500.css'; import '@fontsource/alegreya-sans/latin-700.css'; import '@fontsource/alegreya-sans/latin-800.css'; import '@fontsource/alegreya-sans/latin-ext-700.css'; import '@fontsource/alegreya-sans/latin-ext-500.css'; import '@fontsource/alegreya-sans/greek-500.css'; import '@fontsource/alegreya-sans/greek-700.css';
import { Component, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './base.css'; import './phone.css'; import './tv.css'; import './mini/mini.css'; import './mini/newer.css'; import './mini/newest.css'; import './crowd.css';
import { Home } from './home'; import { HostRemote } from './host'; import { Play } from './phone'; import { Tv } from './tv';
/** One broken scene must not cost the evening: nobody has a finger on the television, so it tries again by itself, and at the latest the next scene is there. */
class Guard extends Component<{ children: ReactNode }, { bad: boolean }> { state = { bad: false }; again = 0; static getDerivedStateFromError() { return { bad: true }; } componentDidCatch() { clearTimeout(this.again); this.again = window.setTimeout(() => this.setState({ bad: false }), 1500); } componentWillUnmount() { clearTimeout(this.again); } render() { return this.state.bad ? <main className="phone centre"><h2>Something tripped over a candle.</h2><p>Your place in the game is safe.</p><button className="btn main" onClick={() => location.reload()}>Reload</button></main> : this.props.children; } }
function App() {
  const [path, set] = useState(location.pathname); useEffect(() => { const f = () => set(location.pathname); addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  const [, page, code] = path.split('/'); const c = (code ?? '').toUpperCase(); useEffect(() => { const c = document.documentElement.classList; c.toggle('is-tv', page === 'tv'); c.toggle('is-phone', page !== 'tv'); }, [page]);
  if (page === 'tv' && c) return <Tv key={c} code={c} />; if (page === 'play') return <Play key={c} code={c} />; if (page === 'host' && c) return <HostRemote key={c} code={c} />; return <Home />;
}
createRoot(document.getElementById('root')!).render(<Guard><App /></Guard>);
