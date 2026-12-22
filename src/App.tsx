import Appointment from './features/appointment/Appointment.tsx';
import Chat from './features/chat/Chat.tsx';
import Footer from './features/footer/Footer.tsx';
import Header from './features/header/Header.tsx';
import Services from './features/services/Services.tsx';
import Welcome from './features/welcome/Welcome.tsx';

function App() {
  return (
    <>
      <Header />
      <main>
        <Welcome />
        <Services />
        <Appointment />
      </main>
      <Footer />
      <Chat />
    </>
  );
}

export default App;
