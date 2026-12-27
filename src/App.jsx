import DayPlanner from "./components/DayPlanner";
import { PlannerProvider } from "./state/PlannerContext";
import { AuthProvider, useAuth } from "./state/AuthContext";
import AuthScreen from "./components/AuthScreen";

// import NavBar from "./components/NavBar";

function AuthGate() {
  const { status, user } = useAuth();

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-fuji-paper text-sm text-fuji-text-medium">
        Loading…
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <AuthScreen />;
  }

  return (
    <PlannerProvider key={user.id}>
      <DayPlanner />
    </PlannerProvider>
  );
}

function App() {
  return (
    <div className="min-h-screen bg-fuji-paper text-fuji-text-dark font-sans">
      <AuthProvider>
        <AuthGate />
      </AuthProvider>
    </div>
    // <Router>
    //   <div className="min-h-screen bg-gray-100 font-sans"> // Note: Original had bg-gray-100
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
