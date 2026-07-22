import { Routes, Route, Link } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginForm } from "./components/auth/LoginForm";
import { SignupForm } from "./components/auth/SignupForm";
import { ForgotPasswordForm } from "./components/auth/ForgotPasswordForm";
import { VerifyEmailBanner } from "./components/auth/VerifyEmailBanner";
import { ProfileEditForm } from "./components/profile/ProfileEditForm";
import { OwnerVerificationForm } from "./components/profile/OwnerVerificationForm";
import { VerificationQueue } from "./components/admin/VerificationQueue";

function Home() {
  const { firebaseUser, profile, logout } = useAuth();
  return (
    <div style={{ padding: 40 }}>
      <h1>DirectRent Kenya</h1>
      {firebaseUser ? (
        <>
          <VerifyEmailBanner />
          <p>Signed in as {profile?.fullName || firebaseUser.email} ({profile?.role})</p>
          <nav style={{ display: "flex", gap: 12, marginBottom: 16 }}>
            <Link to="/profile">Profile</Link>
            {profile?.role === "property_owner" && <Link to="/verify">Get verified</Link>}
            {profile?.role === "super_admin" && <Link to="/admin/verifications">Admin queue</Link>}
            <button onClick={logout}>Log out</button>
          </nav>
        </>
      ) : (
        <nav style={{ display: "flex", gap: 12 }}>
          <Link to="/login">Log in</Link>
          <Link to="/signup">Sign up</Link>
        </nav>
      )}
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<LoginForm />} />
      <Route path="/signup" element={<SignupForm />} />
      <Route path="/forgot-password" element={<ForgotPasswordForm />} />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfileEditForm />
          </ProtectedRoute>
        }
      />
      <Route
        path="/verify"
        element={
          <ProtectedRoute roles={["property_owner"]}>
            <OwnerVerificationForm />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/verifications"
        element={
          <ProtectedRoute roles={["super_admin"]}>
            <VerificationQueue />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
