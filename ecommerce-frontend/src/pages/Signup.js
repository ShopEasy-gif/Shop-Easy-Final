import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";

import { api } from "../api";
import GoogleAuthButton from "../components/GoogleAuthButton";

function Signup({ setUser }) {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = location.state?.from || "/";

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [show, setShow] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const parseApiErrors = (payload) => {
    const details = payload?.details ?? payload ?? {};

    if (typeof details === "string" && details.trim()) {
      return {
        formError: details,
        fieldErrorMap: {},
      };
    }

    if (!details || typeof details !== "object") {
      return {
        formError: "Unable to create account.",
        fieldErrorMap: {},
      };
    }

    const fieldErrorMap = {};

    Object.entries(details).forEach(([field, value]) => {
      if (Array.isArray(value) && value.length > 0) {
        fieldErrorMap[field] = String(value[0]);
      } else if (typeof value === "string" && value.trim()) {
        fieldErrorMap[field] = value;
      }
    });

    if (fieldErrorMap.email === "A user with this email already exists.") {
      fieldErrorMap.email = "User already exists.";
    }

    if (fieldErrorMap.username === "This username is already taken.") {
      fieldErrorMap.username = "User already exists.";
    }

    const formError =
      fieldErrorMap.email ||
      fieldErrorMap.password ||
      fieldErrorMap.username ||
      fieldErrorMap.non_field_errors ||
      "Please review the highlighted fields.";

    return { formError, fieldErrorMap };
  };

  const handleChange = (field, value) => {
    setForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));

    setFieldErrors((currentErrors) => ({
      ...currentErrors,
      [field]: "",
    }));
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    const nextFieldErrors = {};
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim().toLowerCase();

    if (!trimmedName) {
      nextFieldErrors.name = "Full name is required.";
    }

    if (!trimmedEmail) {
      nextFieldErrors.email = "Email is required.";
    }

    if (!form.password) {
      nextFieldErrors.password = "Password is required.";
    }

    if (!form.confirmPassword) {
      nextFieldErrors.confirmPassword = "Please confirm your password.";
    } else if (form.password !== form.confirmPassword) {
      nextFieldErrors.confirmPassword = "Please enter the same password in both fields.";
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError("Please review the highlighted fields.");
      return;
    }

    try {
      setSubmitting(true);

      await api.post("/register/", {
        username: trimmedEmail,
        email: trimmedEmail,
        password: form.password,
        full_name: trimmedName,
      });

      const loginResponse = await api.post("/login/", {
        email: trimmedEmail,
        password: form.password,
      });

      localStorage.setItem("token", loginResponse.data.access);
      localStorage.setItem("refreshToken", loginResponse.data.refresh);
      localStorage.setItem("user", JSON.stringify(loginResponse.data.user));

      if (setUser) {
        setUser(loginResponse.data.user);
      }

      navigate(redirectPath);
    } catch (err) {
      const { formError, fieldErrorMap } = parseApiErrors(err.response?.data);
      setFieldErrors((currentErrors) => ({
        ...currentErrors,
        ...fieldErrorMap,
      }));
      setError(formError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(135deg, #667eea, #764ba2)"
      }}
    >
      <div
        style={{
          width: "380px",
          padding: "40px",
          background: "#fff",
          borderRadius: "12px",
          boxShadow: "0 10px 30px rgba(0,0,0,0.2)"
        }}
      >

        <h3 className="text-center mb-4 fw-bold">Create Account</h3>

        <form onSubmit={handleSignup}>
          {error && <div className="alert alert-danger py-2">{error}</div>}

          <div className="form-floating mb-3">
            <input
              type="text"
              className={`form-control ${fieldErrors.name ? "is-invalid" : ""}`}
              placeholder="Full Name"
              value={form.name}
              onChange={(e) => handleChange("name", e.target.value)}
            />
            <label>Full Name</label>
            {fieldErrors.name && (
              <div className="invalid-feedback">{fieldErrors.name}</div>
            )}
          </div>

          <div className="form-floating mb-3">
            <input
              type="email"
              className={`form-control ${fieldErrors.email ? "is-invalid" : ""}`}
              placeholder="Email"
              value={form.email}
              onChange={(e) => handleChange("email", e.target.value)}
            />
            <label>Email address</label>
            {fieldErrors.email && (
              <div className="invalid-feedback">{fieldErrors.email}</div>
            )}
          </div>

          <div className="form-floating mb-3 position-relative">
            <input
              type={show ? "text" : "password"}
              className={`form-control ${fieldErrors.password ? "is-invalid" : ""}`}
              placeholder="Password"
              value={form.password}
              onChange={(e) => handleChange("password", e.target.value)}
            />

            <label>Password</label>

            <span
              onClick={() => setShow(!show)}
              style={{
                position: "absolute",
                right: "15px",
                top: "50%",
                transform: "translateY(-50%)",
                cursor: "pointer",
                fontSize: "14px",
                color: "#666"
              }}
            >
              {show ? "Hide" : "Show"}
            </span>
            {fieldErrors.password && (
              <div className="invalid-feedback d-block">{fieldErrors.password}</div>
            )}
          </div>

          <div className="form-floating mb-3 position-relative">
            <input
              type={showConfirm ? "text" : "password"}
              className={`form-control ${fieldErrors.confirmPassword ? "is-invalid" : ""}`}
              placeholder="Confirm Password"
              value={form.confirmPassword}
              onChange={(e) => handleChange("confirmPassword", e.target.value)}
            />

            <label>Confirm Password</label>

            <span
              onClick={() => setShowConfirm(!showConfirm)}
              style={{
                position: "absolute",
                right: "15px",
                top: "50%",
                transform: "translateY(-50%)",
                cursor: "pointer",
                fontSize: "14px",
                color: "#666"
              }}
            >
              {showConfirm ? "Hide" : "Show"}
            </span>
            {fieldErrors.confirmPassword && (
              <div className="invalid-feedback d-block">{fieldErrors.confirmPassword}</div>
            )}
          </div>

          <button className="btn btn-success w-100 py-2 fw-semibold" disabled={submitting}>
            {submitting ? "Creating Account..." : "Sign Up"}
          </button>

        </form>

        <GoogleAuthButton setUser={setUser} redirectPath={redirectPath} />

        <p className="text-center mt-3 small">
          Already have an account?{" "}
          <Link to="/login" style={{ textDecoration: "none" }}>
            Sign in
          </Link>
        </p>

      </div>
    </div>
  );
}

export default Signup;
