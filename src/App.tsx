import Footer from './features/footer/Footer.tsx';
import Header from './features/header/Header.tsx';
import Welcome from './features/welcome/Welcome.tsx';

function App() {
  return (
    <>
      <Header />
      <main>
        <Welcome />
      </main>
      <Footer />
    </>
  );
}

export default App;
