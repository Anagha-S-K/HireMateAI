// src/App.jxs
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import CreateResume from './pages/CreateResume';
import JDMatching from './pages/JDMatching';
import MockAptitude from './pages/MockAptitude';
import MockInterview from './pages/MockInterview';
import SelectOption from './pages/SelectOption';
{/*import GroupDiscussion from './pages/GroupDiscussion';*/}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/select-option" element={<SelectOption />} />
        <Route path="/create-resume" element={<CreateResume />} />
        <Route path="/jd-matching" element={<JDMatching />} />
        <Route path="/mock-aptitude" element={<MockAptitude />} />
        <Route path="/mock-interview" element={<MockInterview />} />
        {/* <Route path="/group-discussion" element={<GroupDiscussion />} /> */}
      </Routes>
    </Router>
  );
}
export default App;
