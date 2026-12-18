import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Doctors from "./pages/Doctors";
import DoctorProfile from "./pages/DoctorProfile";
import Footer from "./components/Footer";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Book from "./pages/Book";
import MyAppointments from "./pages/MyAppointments";
import DoctorToday from "./pages/DoctorToday";
import Admin from "./pages/Admin";
import Profile from "./pages/Profile";

export default function App() {
  const { pathname } = useLocation();
  const isDash = pathname === "/admin" || pathname === "/praktik"; // dashboard memakai layar penuh tanpa footer
  return (
    <>
      <Navbar />
      <main key={pathname} className={pathname === "/" || pathname === "/dokter" || pathname.startsWith("/dokter/") || isDash ? "" : "page"}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/dokter" element={<Doctors />} />
          <Route path="/dokter/:id" element={<DoctorProfile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/staf" element={<Login staff />} />
          <Route path="/register" element={<Register />} />
          <Route path="/book/:id" element={<ProtectedRoute roles={["patient"]}><Book /></ProtectedRoute>} />
          <Route path="/profil" element={<ProtectedRoute roles={["patient"]}><Profile /></ProtectedRoute>} />
          <Route path="/appointments" element={<ProtectedRoute roles={["patient"]}><MyAppointments /></ProtectedRoute>} />
          <Route path="/praktik" element={<ProtectedRoute roles={["doctor"]}><DoctorToday /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><Admin /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isDash && <Footer />}
    </>
  );
}
