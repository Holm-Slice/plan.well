import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import DayPlanner from "./components/DayPlanner";

// import NavBar from "./components/NavBar";

function App() {
  return (
    <DayPlanner />
    // <Router>
    //   <div className="min-h-screen bg-gray-100 font-sans">
    //     {/* <NavBar /> */}
    //     <Routes>
    //       <Route path="/" element={<Navigate to="/day" replace />} />
    //       <Route path="/day" element={<DayPlanner />} />
    //     </Routes>
    //   </div>
    // </Router>
  );
}

export default App;

// This code is a simple React application that uses React Router for navigation.
// It defines three main components: DayPlanner, WeekPlanner, and MonthPlanner.
// The App component sets up the router and defines the routes for each planner.
