import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Cashflow from './pages/Cashflow';
import Loans from './pages/Loans';
import Stacks from './pages/Stacks';

function App() {
    return (
        <Router>
            <Layout>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/cashflow" element={<Cashflow />} />
                    <Route path="/loans" element={<Loans />} />
                    <Route path="/stacks" element={<Stacks />} />
                </Routes>
            </Layout>
        </Router>
    );
}

export default App;
