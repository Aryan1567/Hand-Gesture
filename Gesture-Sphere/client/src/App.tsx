import { ParticlePlayground } from "./components/ParticlePlayground";
import "@fontsource/inter";

function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      <ParticlePlayground />
    </div>
  );
}

export default App;
