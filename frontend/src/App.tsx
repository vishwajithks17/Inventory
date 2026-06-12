import { HomePage } from './Components/Container/HomePage'
import { AuthFlow } from './Components/Auth/AuthFlow'
import { useAuth } from './context/AuthContext'
import './App.module.scss'

function App() {
  const { isAuthenticated } = useAuth();

  return isAuthenticated ? <HomePage /> : <AuthFlow />;
}

export default App
