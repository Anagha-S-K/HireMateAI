import { Link } from "react-router-dom";

function Home() {
  return (
    <div className="flex flex-col items-center justify-center h-screen">
      <h1 className="text-4xl mb-8">HireMateAI</h1>
      <div className="grid grid-cols-2 gap-4">
        <Link to="/create-resume" className="p-4 bg-blue-500 text-white">
          Create a Resume
        </Link>
        <Link to="/jd-matching" className="p-4 bg-green-500 text-white">
          Job description Matching
        </Link>
        <Link to="/mock-aptitude" className="p-4 bg-yellow-500 text-white">
          Mock Aptitude
        </Link>
        <Link to="/mock-interview" className="p-4 bg-red-500 text-white">
          Mock Interview
        </Link>
      </div>
    </div>
  );
}

export default Home;
